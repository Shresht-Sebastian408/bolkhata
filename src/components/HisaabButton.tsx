"use client";
import { useState } from "react";
import Icon from "@/components/Icon";
import { getCustomers, getEntries } from "@/lib/db";
import { startOfToday } from "@/lib/format";
import { hisaab } from "@/lib/hisaab";

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "hi-IN";
  u.rate = 0.95;
  u.voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase() === "hi-in") ??
    synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("hi")) ?? null;
  synth.cancel();
  synth.speak(u);
}

export default function HisaabButton() {
  const [out, setOut] = useState<{ text: string; spoken: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    // Unlock audio inside the tap: iOS/Chrome block speech started after a long await.
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const warm = new SpeechSynthesisUtterance(" ");
      warm.volume = 0;
      window.speechSynthesis.speak(warm);
    }
    try {
      const [entries, customers] = await Promise.all([getEntries({ since: startOfToday() }), getCustomers()]);
      const r = hisaab(entries, customers);
      setOut(r);
      if ("speechSynthesis" in window) speak(r.spoken);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={busy}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-maroon px-4 text-lg font-bold text-paper disabled:opacity-60"
      >
        <Icon name="sound" />
        {busy ? "Hisaab bana rahe hain…" : "Aaj ka hisaab sunein"}
      </button>
      {error && <p role="alert" className="mt-2 text-credit">Hisaab nahi aaya: {error}</p>}
      {out && (
        <div className="mt-3" aria-live="polite">
          <p className="text-lg">{out.text}</p>
          <button onClick={() => speak(out.spoken)} className="mt-2 min-h-12 font-semibold text-brand underline">
            Phir se sunein
          </button>
        </div>
      )}
    </div>
  );
}
