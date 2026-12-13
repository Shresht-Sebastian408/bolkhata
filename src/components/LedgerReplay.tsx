"use client";
import { useEffect, useState } from "react";
import Waveform from "@/components/Waveform";
import { rupees } from "@/lib/format";

const LINES = [
  { lang: "Hinglish", said: "Ramesh ne dhai sau ka doodh liya, udhaar", name: "Ramesh", note: "doodh", amount: 250 },
  { lang: "हिन्दी", said: "सुनीता दीदी ने चार सौ रुपये दे दिए", name: "Sunita", note: "jama", amount: -400 },
  { lang: "தமிழ்", said: "அர்ஜுன் அண்ணா 120 ரூபாய்க்கு அரிசி கடன்", name: "Arjun", note: "arisi", amount: 120 },
  { lang: "English", said: "Put 340 rupees of oil and dal on Fatima's account", name: "Fatima", note: "oil, dal", amount: 340 },
];
const OPENING = 4800;

/** Scripted replay of four spoken entries being written into the ledger. */
export default function LedgerReplay() {
  const [at, setAt] = useState({ line: 0, tick: 0 });
  const [paused, setPaused] = useState(false);
  const words = LINES[at.line].said.split(" ");
  const written = at.tick > words.length + 2;

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => {
      setAt((a) =>
        a.tick < words.length + 12 ? { ...a, tick: a.tick + 1 } : { line: (a.line + 1) % LINES.length, tick: 0 },
      );
    }, 230);
    return () => clearTimeout(id);
  }, [at, paused, words.length]);

  const rows = LINES.slice(0, at.line + (written ? 1 : 0));
  const total = rows.reduce((s, r) => s + r.amount, OPENING);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {LINES.map((l, i) => (
          <button
            key={l.lang}
            type="button"
            aria-pressed={at.line === i}
            onClick={() => {
              setAt({ line: i, tick: 0 });
              setPaused(false);
            }}
            className={`min-h-11 rounded-full px-3 sm:px-4 font-medium transition-colors ${
              at.line === i ? "bg-marigold text-maroon" : "bg-white/10 text-paper hover:bg-white/20"
            }`}
          >
            {l.lang}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="ml-auto min-h-11 px-1 text-paper/80 underline underline-offset-4"
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>

      <div>
        <p className="flex h-20 items-end text-2xl leading-snug font-medium text-balance text-paper">
          <span>
            {words.map((w, i) => (
              <span key={i} className={`transition-opacity duration-200 ${i < at.tick ? "opacity-100" : "opacity-0"}`}>
                {w}{" "}
              </span>
            ))}
          </span>
        </p>
        <Waveform active={!paused && at.tick > 0 && at.tick <= words.length} className="h-24 w-full" />
      </div>

      <div className="rounded-lg bg-brand p-3 shadow-2xl shadow-black/50 outline-2 -outline-offset-8 outline-paper/50 outline-dashed">
        <div className="khata-paper rounded-sm font-hand text-ink">
          <ul className="h-64">
            {rows.map((r) => (
              <li key={r.name} className="write flex h-16 items-end justify-between pr-4 pb-2 pl-16 text-2xl">
                <span>
                  {r.name} <span className="text-lg text-muted">{r.note}</span>
                </span>
                <span className={r.amount > 0 ? "text-credit" : "text-payment"}>
                  {r.amount > 0 ? "+" : "−"}
                  {rupees(Math.abs(r.amount))}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex h-16 items-end justify-between pr-4 pb-2 pl-16 text-2xl font-bold">
            <span>Kul baaki</span>
            <span>{rupees(total)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
