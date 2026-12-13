"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Minimal typing: the Web Speech API is not in lib.dom for all targets.
type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecCtor = new () => Rec;

const ctor = (): RecCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const MESSAGES: Record<string, string> = {
  "not-allowed": "Mic ki permission band hai. Browser mein mic allow karein, ya neeche type karein.",
  "service-not-allowed": "Mic ki permission band hai. Browser mein mic allow karein, ya neeche type karein.",
  "no-speech": "Kuch sunai nahi diya. Mic dabake dobara boliye.",
  network: "Network problem. Voice ke liye internet chahiye; neeche type karke bhej sakte hain.",
};

/**
 * Hold-to-talk speech recognition. `onFinal(text)` fires after the recogniser ends
 * (final results arrive after stop), only when some text was heard.
 */
export function useVoice(lang: string, onFinal?: (text: string) => void) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => !!ctor(),
    () => false,
  );
  const [text, setTextState] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<Rec | null>(null);
  const textRef = useRef("");
  const heardRef = useRef(false);
  const finalRef = useRef(onFinal);
  useEffect(() => {
    finalRef.current = onFinal;
  });

  const setText = useCallback((v: string) => {
    textRef.current = v;
    setTextState(v);
  }, []);

  const start = useCallback(() => {
    const C = ctor();
    if (!C || recRef.current) return;
    const rec = new C();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    heardRef.current = false;
    rec.onresult = (e) => {
      // Rebuild from all results each time; Chrome Android repeats cumulative results,
      // so a piece that extends the text so far replaces it instead of being appended.
      let acc = "";
      for (let i = 0; i < e.results.length; i++) {
        const piece = e.results[i][0].transcript.trim();
        acc = piece.startsWith(acc) ? piece : `${acc} ${piece}`;
      }
      heardRef.current = true;
      setText(acc);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") setError(MESSAGES[e.error] ?? "Voice kaam nahi kiya. Neeche type karke bhej sakte hain.");
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      const t = textRef.current.trim();
      if (heardRef.current && t) finalRef.current?.(t);
    };
    setError(null);
    setText("");
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
      setError("Mic start nahi hua. Dobara try karein.");
    }
  }, [lang, setText]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  useEffect(
    () => () => {
      const r = recRef.current;
      if (r) {
        r.onresult = r.onerror = r.onend = null;
        r.abort();
      }
    },
    [],
  );

  return { text, setText, listening, supported, error, start, stop };
}
