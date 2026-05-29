import { useEffect, useRef, useState } from "react";

type CameraStatus = "idle" | "requesting" | "active" | "denied" | "demo";

export function WebcamPanel() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function enableWebcam() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("demo");
      setErrorMessage(
        "This browser does not expose webcam access. Demo mode is active, so you can still test the coach with mock states.",
      );
      return;
    }

    try {
      setStatus("requesting");
      setErrorMessage(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 540 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStatus("active");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Webcam permission was denied.";
      setStatus("demo");
      setErrorMessage(
        `Camera access was denied by the browser or system (${message}). Demo mode is active. To use webcam preview, allow camera access for this browser or Codex in system settings, then try again.`,
      );
    }
  }

  function useDemoMode() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStatus("demo");
    setErrorMessage(null);
  }

  const showVideo = status === "active";

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-500">Webcam layer</p>
          <h2 className="text-xl font-semibold text-zinc-950">Local preview</h2>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            status === "active"
              ? "bg-emerald-100 text-emerald-700"
              : status === "demo"
                ? "bg-sky-100 text-sky-700"
                : "bg-zinc-100 text-zinc-600"
          }`}
        >
          {status === "active" ? "Camera on" : status === "demo" ? "Demo mode" : "Camera off"}
        </span>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg bg-zinc-950">
        <div className="relative aspect-video">
          <video
            ref={videoRef}
            className={`h-full w-full object-cover transition-opacity ${showVideo ? "opacity-100" : "opacity-0"}`}
            autoPlay
            muted
            playsInline
          />

          {!showVideo && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[radial-gradient(circle_at_center,_rgba(16,185,129,0.2),_rgba(9,9,11,1)_62%)] p-6 text-center text-white">
              <div className="h-20 w-20 rounded-full border border-white/25 bg-white/10 p-2">
                <div className="h-full w-full rounded-full border-4 border-white/30" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {status === "demo" ? "Demo mode is active" : "Camera preview is waiting"}
                </p>
                <p className="mt-1 max-w-sm text-sm text-zinc-300">
                  {status === "demo"
                    ? "Use the simulator controls below to test every study state."
                    : "Enable the webcam or continue with mock states."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm leading-5 text-emerald-800">
        Webcam video is processed locally in your browser. This MVP does not upload or store video.
      </p>

      {errorMessage && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
          {errorMessage}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={enableWebcam}
          disabled={status === "requesting"}
          className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          {status === "requesting"
            ? "Requesting..."
            : status === "demo" && errorMessage
              ? "Try Webcam Again"
              : "Enable Webcam"}
        </button>
        <button
          type="button"
          onClick={useDemoMode}
          className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
        >
          Use Demo Mode
        </button>
      </div>
    </section>
  );
}
