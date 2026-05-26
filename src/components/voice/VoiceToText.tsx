import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

interface Props {
  lang?: "bn-BD" | "en-US";
  onTranscript?: (text: string) => void;
  className?: string;
}

/**
 * Voice-to-text using the Web Speech API (SpeechRecognition).
 * Supports Bengali (bn-BD) on browsers that ship Chromium speech engines.
 * Falls back gracefully when the API is unavailable.
 */
export function VoiceToText({ lang = "bn-BD", onTranscript, className }: Props) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<any>(null);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let full = "";
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0].transcript;
      }
      setText(full);
      onTranscript?.(full);
    };
    rec.onerror = (e: any) => setError(e.error ?? "ভয়েস ত্রুটি");
    rec.onend = () => setListening(false);
    recRef.current = rec;
    return () => rec.stop();
  }, [lang, onTranscript]);

  const toggle = () => {
    if (!recRef.current) return;
    if (listening) {
      recRef.current.stop();
      setListening(false);
    } else {
      setError(null);
      try {
        recRef.current.start();
        setListening(true);
      } catch {
        // already started
      }
    }
  };

  if (!supported) {
    return (
      <div className={`rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs ${className ?? ""}`}>
        এই ব্রাউজারে ভয়েস-টু-টেক্সট সাপোর্ট নেই। Chrome/Edge ব্যবহার করুন।
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          className={`h-10 w-10 rounded-full flex items-center justify-center ${
            listening ? "bg-destructive text-white animate-pulse" : "bg-primary text-primary-foreground"
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <span className="text-xs text-text-secondary">
          {listening ? "শুনছি... কথা বলুন" : "ভয়েস-টু-টেক্সট শুরু"}
        </span>
      </div>
      {text && (
        <div className="rounded-lg border border-border bg-secondary/40 p-3 text-sm whitespace-pre-wrap">
          {text}
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}