import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useTranslation } from "react-i18next";

const LANG_MAP: Record<string, string> = {
  bn: "bn-BD", en: "en-US", hi: "hi-IN", es: "es-ES", fa: "fa-IR", de: "de-DE",
};

interface Props {
  lang?: string;
  onTranscript?: (text: string) => void;
  className?: string;
}

/**
 * Voice-to-text using the Web Speech API (SpeechRecognition).
 * Auto-detects speech locale from i18n; supports bn, en, hi, es, fa, de.
 */
export function VoiceToText({ lang, onTranscript, className }: Props) {
  const { t, i18n } = useTranslation();
  const speechLang = lang ?? LANG_MAP[i18n.language] ?? "en-US";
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
    rec.lang = speechLang;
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
    rec.onerror = (e: any) => setError(e.error ?? t("voice.voiceError"));
    rec.onend = () => setListening(false);
    recRef.current = rec;
    return () => rec.stop();
  }, [speechLang, onTranscript, t]);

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
        {t("voice.notSupported")}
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
          {listening ? t("voice.listening") : t("voice.startVoice")}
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