import type {
  AgentRuntimeStatus,
  AttentionState,
  CVRuntimeStatus,
  CVSignals,
} from "../../types";

interface CVDiagnosticsProps {
  agentError: string | null;
  agentModel: string;
  agentRuntimeStatus: AgentRuntimeStatus;
  attentionState: AttentionState;
  cvError: string | null;
  cvSignals: CVSignals;
  cvStatus: CVRuntimeStatus;
  isListening: boolean;
  lockInScore: number;
  speechError: string | null;
  speechLastTranscript: string;
  speechInterim: string;
  speechRecognitionSupported: boolean;
}

const agentStatusLabels: Record<AgentRuntimeStatus, string> = {
  local_rules: "local rules",
  qwen_error: "Qwen fallback",
  qwen_ready: "Qwen ready",
  qwen_used: "Qwen used",
  thinking: "thinking",
};

function formatNumber(value: number | null): string {
  return value === null ? "n/a" : value.toString();
}

export function CVDiagnostics({
  agentError,
  agentModel,
  agentRuntimeStatus,
  attentionState,
  cvError,
  cvSignals,
  cvStatus,
  isListening,
  lockInScore,
  speechError,
  speechLastTranscript,
  speechInterim,
  speechRecognitionSupported,
}: CVDiagnosticsProps) {
  const speechStatus = speechRecognitionSupported
    ? isListening
      ? "listening"
      : "ready"
    : "unsupported";

  return (
    <aside className="pointer-events-none absolute right-4 top-4 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-white/15 bg-black/45 p-4 text-xs leading-5 text-white/75 shadow-2xl backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="font-bold uppercase text-white">CV output</p>
        <span className="rounded-full bg-white/10 px-2 py-1 font-semibold text-white/80">
          {cvStatus}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        <span>Attention</span>
        <span className="text-right font-semibold text-white">{attentionState}</span>
        <span>Lock-in</span>
        <span className="text-right font-semibold text-white">{Math.round(lockInScore)}</span>
        <span>Face</span>
        <span className="text-right">{cvSignals.faceVisible ? "visible" : "missing"}</span>
        <span>Pose</span>
        <span className="text-right">{cvSignals.poseVisible ? "visible" : "missing"}</span>
        <span>Yaw / pitch</span>
        <span className="text-right">
          {formatNumber(cvSignals.headYaw)} / {formatNumber(cvSignals.headPitch)}
        </span>
        <span>Face missing</span>
        <span className="text-right">{cvSignals.secondsFaceMissing}s</span>
        <span>Looking away</span>
        <span className="text-right">{cvSignals.secondsLookingAway}s</span>
        <span>Head down</span>
        <span className="text-right">{cvSignals.secondsHeadDown}s</span>
        <span>Stability</span>
        <span className="text-right">
          {cvSignals.headStability} / {cvSignals.postureStability}
        </span>
        <span>Confidence</span>
        <span className="text-right">{cvSignals.confidence}</span>
        <span>Speech</span>
        <span className="text-right">{speechStatus}</span>
        <span>Agent</span>
        <span className="text-right">{agentStatusLabels[agentRuntimeStatus]}</span>
        <span>Model</span>
        <span className="truncate text-right" title={agentModel}>
          {agentModel}
        </span>
      </div>

      {(agentError || cvError || speechError || speechInterim || speechLastTranscript) && (
        <div className="mt-3 border-t border-white/10 pt-3">
          {agentError && <p className="text-amber-200">Agent: {agentError}</p>}
          {cvError && <p className="text-amber-200">CV: {cvError}</p>}
          {speechError && <p className="text-amber-200">Speech: {speechError}</p>}
          {speechInterim && <p>Hearing: {speechInterim}</p>}
          {!speechInterim && speechLastTranscript && <p>Last heard: {speechLastTranscript}</p>}
        </div>
      )}
    </aside>
  );
}
