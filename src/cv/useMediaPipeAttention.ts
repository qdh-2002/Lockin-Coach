import { useEffect, useRef, useState } from "react";
import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
  type FaceLandmarkerResult,
  type NormalizedLandmark,
  type PoseLandmarkerResult,
} from "@mediapipe/tasks-vision";
import { classifyAttention, initialCVSignals } from "./attentionClassifier";
import {
  createAttentionSmoothingState,
  smoothAttentionState,
  type AttentionSmoothingState,
} from "./smoothing";
import type { AttentionState, CVRuntimeStatus, CVSignals } from "../types";

interface UseMediaPipeAttentionOptions {
  enabled: boolean;
}

interface UseMediaPipeAttentionResult {
  attentionState: AttentionState;
  error: string | null;
  signals: CVSignals;
  status: CVRuntimeStatus;
}

interface PreviousTrackingPoint {
  x: number;
  y: number;
}

interface TrackingMemory {
  lastFrameAt: number;
  lastHeadPoint: PreviousTrackingPoint | null;
  lastPosturePoint: PreviousTrackingPoint | null;
  secondsFaceMissing: number;
  secondsHeadDown: number;
  secondsLookingAway: number;
  stableFocusedSeconds: number;
  smoother: AttentionSmoothingState;
}

const WASM_PATH = "/assets/mediapipe/wasm";
const FACE_MODEL_PATH = "/assets/mediapipe/models/face_landmarker.task";
const POSE_MODEL_PATH = "/assets/mediapipe/models/pose_landmarker_lite.task";
const FRAME_INTERVAL_MS = 450;

function getLandmark(
  landmarks: NormalizedLandmark[],
  index: number,
): NormalizedLandmark | null {
  return landmarks[index] ?? null;
}

function distance(a: PreviousTrackingPoint, b: PreviousTrackingPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function computeStability(
  current: PreviousTrackingPoint | null,
  previous: PreviousTrackingPoint | null,
  multiplier: number,
): number {
  if (!current || !previous) {
    return 0.75;
  }

  return Math.max(0, Math.min(1, 1 - distance(current, previous) * multiplier));
}

function deriveHeadAngles(faceResult: FaceLandmarkerResult): {
  headPoint: PreviousTrackingPoint | null;
  pitch: number | null;
  yaw: number | null;
} {
  const faceLandmarks = faceResult.faceLandmarks[0];

  if (!faceLandmarks) {
    return {
      headPoint: null,
      pitch: null,
      yaw: null,
    };
  }

  const nose = getLandmark(faceLandmarks, 1);
  const leftEye = getLandmark(faceLandmarks, 33);
  const rightEye = getLandmark(faceLandmarks, 263);
  const chin = getLandmark(faceLandmarks, 152);
  const forehead = getLandmark(faceLandmarks, 10);

  if (!nose || !leftEye || !rightEye) {
    return {
      headPoint: nose ? { x: nose.x, y: nose.y } : null,
      pitch: null,
      yaw: null,
    };
  }

  const eyeCenter = {
    x: (leftEye.x + rightEye.x) / 2,
    y: (leftEye.y + rightEye.y) / 2,
  };
  const eyeDistance = Math.max(Math.abs(rightEye.x - leftEye.x), 0.001);
  const yaw = ((nose.x - eyeCenter.x) / eyeDistance) * 70;
  const faceHeight = chin && forehead ? Math.max(Math.abs(chin.y - forehead.y), 0.001) : eyeDistance * 2.4;
  const pitch = (((nose.y - eyeCenter.y) / faceHeight) - 0.33) * 85;

  return {
    headPoint: { x: nose.x, y: nose.y },
    pitch,
    yaw,
  };
}

function derivePosturePoint(
  poseResult: PoseLandmarkerResult,
): PreviousTrackingPoint | null {
  const poseLandmarks = poseResult.landmarks[0];

  if (!poseLandmarks) {
    return null;
  }

  const leftShoulder = getLandmark(poseLandmarks, 11);
  const rightShoulder = getLandmark(poseLandmarks, 12);
  const nose = getLandmark(poseLandmarks, 0);

  if (leftShoulder && rightShoulder) {
    return {
      x: (leftShoulder.x + rightShoulder.x) / 2,
      y: (leftShoulder.y + rightShoulder.y) / 2,
    };
  }

  return nose ? { x: nose.x, y: nose.y } : null;
}

function createInitialMemory(): TrackingMemory {
  const timestamp = performance.now();

  return {
    lastFrameAt: timestamp,
    lastHeadPoint: null,
    lastPosturePoint: null,
    secondsFaceMissing: 0,
    secondsHeadDown: 0,
    secondsLookingAway: 0,
    stableFocusedSeconds: 0,
    smoother: createAttentionSmoothingState(timestamp),
  };
}

function buildSignals(
  faceResult: FaceLandmarkerResult,
  poseResult: PoseLandmarkerResult,
  memory: TrackingMemory,
  timestamp: number,
): { attentionState: AttentionState; signals: CVSignals } {
  const deltaSeconds = Math.max(0.001, (timestamp - memory.lastFrameAt) / 1000);
  const faceVisible = faceResult.faceLandmarks.length > 0;
  const poseVisible = poseResult.landmarks.length > 0;
  const { headPoint, pitch, yaw } = deriveHeadAngles(faceResult);
  const posturePoint = derivePosturePoint(poseResult);
  const headStability = computeStability(headPoint, memory.lastHeadPoint, 26);
  const postureStability = computeStability(posturePoint, memory.lastPosturePoint, 20);
  const lookingAway = typeof yaw === "number" && Math.abs(yaw) > 19;
  const headDown = typeof pitch === "number" && pitch > 18;

  memory.secondsFaceMissing = faceVisible
    ? 0
    : memory.secondsFaceMissing + deltaSeconds;
  memory.secondsLookingAway = lookingAway
    ? memory.secondsLookingAway + deltaSeconds
    : 0;
  memory.secondsHeadDown = headDown ? memory.secondsHeadDown + deltaSeconds : 0;

  const suspicious =
    !faceVisible ||
    lookingAway ||
    headDown ||
    headStability < 0.42 ||
    postureStability < 0.38;

  memory.stableFocusedSeconds =
    faceVisible && poseVisible && !suspicious
      ? memory.stableFocusedSeconds + deltaSeconds
      : 0;

  const confidence = Number(
    Math.max(
      0,
      Math.min(
        1,
        (faceVisible ? 0.42 : 0) +
          (poseVisible ? 0.22 : 0) +
          headStability * 0.2 +
          postureStability * 0.16,
      ),
    ).toFixed(2),
  );

  const signals: CVSignals = {
    faceVisible,
    poseVisible,
    headPitch: pitch === null ? null : Number(pitch.toFixed(1)),
    headYaw: yaw === null ? null : Number(yaw.toFixed(1)),
    headStability: Number(headStability.toFixed(2)),
    postureStability: Number(postureStability.toFixed(2)),
    secondsFaceMissing: Number(memory.secondsFaceMissing.toFixed(1)),
    secondsLookingAway: Number(memory.secondsLookingAway.toFixed(1)),
    secondsHeadDown: Number(memory.secondsHeadDown.toFixed(1)),
    confidence,
  };

  const candidateState = classifyAttention(signals, memory.stableFocusedSeconds);
  memory.smoother = smoothAttentionState(
    memory.smoother,
    candidateState,
    timestamp,
  );
  memory.lastFrameAt = timestamp;
  memory.lastHeadPoint = headPoint;
  memory.lastPosturePoint = posturePoint;

  return {
    attentionState: memory.smoother.current,
    signals,
  };
}

async function createMediaPipeTasks() {
  const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
  const [faceLandmarker, poseLandmarker] = await Promise.all([
    FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: FACE_MODEL_PATH,
      },
      numFaces: 1,
      outputFacialTransformationMatrixes: false,
      runningMode: "VIDEO",
    }),
    PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: POSE_MODEL_PATH,
      },
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
      numPoses: 1,
      runningMode: "VIDEO",
    }),
  ]);

  return { faceLandmarker, poseLandmarker };
}

export function useMediaPipeAttention({
  enabled,
}: UseMediaPipeAttentionOptions): UseMediaPipeAttentionResult {
  const [attentionState, setAttentionState] =
    useState<AttentionState>("probably_focused");
  const [error, setError] = useState<string | null>(null);
  const [signals, setSignals] = useState<CVSignals>(initialCVSignals);
  const [status, setStatus] = useState<CVRuntimeStatus>("idle");
  const tasksRef = useRef<Awaited<ReturnType<typeof createMediaPipeTasks>> | null>(null);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setAttentionState("probably_focused");
      setSignals(initialCVSignals);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      setError("This browser does not expose webcam access.");
      return;
    }

    let animationFrameId = 0;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let lastProcessedAt = 0;
    const memory = createInitialMemory();
    const video = document.createElement("video");
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;

    async function start() {
      try {
        setError(null);
        setStatus("loading");

        const [tasks, cameraStream] = await Promise.all([
          tasksRef.current ?? createMediaPipeTasks(),
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: "user",
              height: { ideal: 480 },
              width: { ideal: 640 },
            },
          }),
        ]);

        if (cancelled) {
          cameraStream.getTracks().forEach((track) => track.stop());
          return;
        }

        tasksRef.current = tasks;
        stream = cameraStream;
        video.srcObject = cameraStream;
        await video.play();
        setStatus("running");

        function detectFrame(timestamp: number) {
          if (cancelled) {
            return;
          }

          if (
            video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            timestamp - lastProcessedAt >= FRAME_INTERVAL_MS
          ) {
            lastProcessedAt = timestamp;
            const faceResult = tasks.faceLandmarker.detectForVideo(video, timestamp);
            const poseResult = tasks.poseLandmarker.detectForVideo(video, timestamp);
            const next = buildSignals(faceResult, poseResult, memory, timestamp);
            setSignals(next.signals);
            setAttentionState(next.attentionState);
          }

          animationFrameId = window.requestAnimationFrame(detectFrame);
        }

        animationFrameId = window.requestAnimationFrame(detectFrame);
      } catch (caughtError) {
        if (cancelled) {
          return;
        }

        const message =
          caughtError instanceof Error ? caughtError.message : "Camera or CV model failed.";
        const denied =
          caughtError instanceof DOMException &&
          (caughtError.name === "NotAllowedError" || caughtError.name === "PermissionDeniedError");

        setError(message);
        setStatus(denied ? "denied" : "error");
      }
    }

    void start();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationFrameId);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    };
  }, [enabled]);

  return {
    attentionState,
    error,
    signals,
    status,
  };
}
