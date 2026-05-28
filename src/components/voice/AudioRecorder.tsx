import { useEffect, useRef, useState } from "react";
import { Mic, Square, Pause, Play, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface RecordedAudio {
  blob: Blob;
  url: string;
  duration: number; // seconds
}

interface Props {
  onComplete?: (audio: RecordedAudio) => void;
  maxSeconds?: number;
  maxSizeMB?: number;
}

/** Mic recorder using MediaRecorder. Returns a Blob the caller can upload. */
export function AudioRecorder({ onComplete, maxSeconds = 300, maxSizeMB = 25 }: Props) {
  const { t } = useTranslation();
  const [state, setState] = useState<"idle" | "recording" | "paused" | "done">("idle");
  const [seconds, setSeconds] = useState(0);
  const [audio, setAudio] = useState<RecordedAudio | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const tickRef = useRef<number | null>(null);

  useEffect(() => () => cleanup(), []);

  const cleanup = () => {
    if (tickRef.current) window.clearInterval(tickRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startTick = () => {
    tickRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= maxSeconds) {
          stop();
          return maxSeconds;
        }
        return s + 1;
      });
    }, 1000);
  };

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const sizeMB = blob.size / (1024 * 1024);
        if (sizeMB > maxSizeMB) {
          setError(t("voice.tooLarge", { defaultValue: "Recording exceeds {{n}} MB limit. Please record a shorter clip.", n: maxSizeMB }));
          cleanup();
          setState("idle");
          setSeconds(0);
          return;
        }
        const out: RecordedAudio = { blob, url: URL.createObjectURL(blob), duration: seconds };
        setAudio(out);
        setState("done");
        onComplete?.(out);
        cleanup();
      };
      rec.start();
      recorderRef.current = rec;
      setSeconds(0);
      setState("recording");
      startTick();
    } catch (e: any) {
      setError(t("voice.micPermission"));
    }
  };

  const pause = () => {
    recorderRef.current?.pause();
    if (tickRef.current) window.clearInterval(tickRef.current);
    setState("paused");
  };

  const resume = () => {
    recorderRef.current?.resume();
    startTick();
    setState("recording");
  };

  const stop = () => {
    recorderRef.current?.stop();
    if (tickRef.current) window.clearInterval(tickRef.current);
  };

  const reset = () => {
    if (audio) URL.revokeObjectURL(audio.url);
    setAudio(null);
    setSeconds(0);
    setState("idle");
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="text-center">
        <div className={`mx-auto h-20 w-20 rounded-full flex items-center justify-center ${state === "recording" ? "bg-destructive/15 animate-pulse" : "bg-accent/10"}`}>
          <Mic className={`h-9 w-9 ${state === "recording" ? "text-destructive" : "text-accent"}`} />
        </div>
        <div className="mt-3 text-3xl font-mono tabular-nums">{mm}:{ss}</div>
        <p className="text-xs text-text-secondary mt-1">{t("voice.maxMinutes", { n: Math.floor(maxSeconds / 60) })}</p>
      </div>

      {error && <p className="text-xs text-destructive text-center">{error}</p>}

      <div className="flex justify-center gap-2">
        {state === "idle" && (
          <button onClick={start} className="h-12 px-6 rounded-full bg-primary text-primary-foreground font-medium inline-flex items-center gap-2">
            <Mic className="h-4 w-4" /> {t("voice.startRecord")}
          </button>
        )}
        {state === "recording" && (
          <>
            <button onClick={pause} className="h-12 w-12 rounded-full border border-border flex items-center justify-center"><Pause className="h-5 w-5" /></button>
            <button onClick={stop} className="h-12 w-12 rounded-full bg-destructive text-white flex items-center justify-center"><Square className="h-5 w-5" /></button>
          </>
        )}
        {state === "paused" && (
          <>
            <button onClick={resume} className="h-12 w-12 rounded-full border border-border flex items-center justify-center"><Play className="h-5 w-5" /></button>
            <button onClick={stop} className="h-12 w-12 rounded-full bg-destructive text-white flex items-center justify-center"><Square className="h-5 w-5" /></button>
          </>
        )}
        {state === "done" && audio && (
          <div className="w-full space-y-3">
            <audio src={audio.url} controls className="w-full" />
            <button onClick={reset} className="w-full h-10 rounded-lg border border-border inline-flex items-center justify-center gap-2 text-sm">
              <Trash2 className="h-4 w-4" /> {t("voice.recordAgain")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}