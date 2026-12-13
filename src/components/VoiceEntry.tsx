"use client";
import { useRef, useState } from "react";
import Icon from "@/components/Icon";
import Waveform from "@/components/Waveform";
import ConfirmSheet, { type Confirmed, type Draft } from "@/components/ConfirmSheet";
import { saveEntry, updateShop } from "@/lib/db";
import type { CustomerBalance, Kind, ParseResponse, Shop } from "@/lib/types";
import { useVoice } from "@/hooks/useVoice";

const LANGS = [
  { code: "hi-IN", label: "हिन्दी" },
  { code: "en-IN", label: "English" },
  { code: "ta-IN", label: "தமிழ்" },
];
const SAMPLE = "Sunita ne 120 ka atta liya udhaar";

export type Saved = { entryId: string; customerName: string; kind: Kind; amount: number; balance: number };

export default function VoiceEntry(props: {
  shop: Shop;
  customers: CustomerBalance[];
  customerId?: string; // payment mode overrides
  kind?: Kind;
  onSaved: (s: Saved) => void;
}) {
  const { shop, customers, customerId, kind, onSaved } = props;
  const [lang, setLang] = useState(shop.language);
  const [parsing, setParsing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const busy = useRef(false);

  async function submit(raw: string) {
    const transcript = raw.trim();
    if (!transcript || busy.current) return;
    busy.current = true;
    setParsing(true);
    const base = { transcript, customerId, kind };
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          customers: customers.map((c) => ({ id: c.id, name: c.name })),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setDraft({ ...base, parsed: (await res.json()) as ParseResponse });
    } catch {
      setDraft({ ...base, parsed: null, note: "Samajh nahi paaya. Kripya haath se bhar dein." });
    } finally {
      busy.current = false;
      setParsing(false);
    }
  }

  const voice = useVoice(lang, submit);
  const { listening } = voice;

  async function confirm(c: Confirmed) {
    if (!draft || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const r = await saveEntry({
        shopId: shop.id,
        ...c,
        transcript: draft.transcript || null,
        parser: draft.parsed?.parser ?? "manual",
      });
      setDraft(null);
      voice.setText("");
      onSaved({ entryId: r.entryId, customerName: r.customer.name, kind: c.kind, amount: c.amount, balance: r.customer.balance });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save nahi hua. Dobara try karein.");
    } finally {
      setSaving(false);
    }
  }

  function pickLang(code: string) {
    setLang(code);
    updateShop(shop.id, { language: code }).catch(() => {});
  }

  const hold = (e: React.KeyboardEvent) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.type === "keydown" && !e.repeat) voice.start();
    if (e.type === "keyup") voice.stop();
  };

  return (
    <section aria-label="Voice entry" className="flex flex-col items-center gap-3">
      <div role="group" aria-label="Language" className="flex gap-2">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            aria-pressed={lang === l.code}
            onClick={() => pickLang(l.code)}
            className={`min-h-12 rounded-full border px-4 font-medium ${
              lang === l.code ? "border-marigold bg-marigold text-maroon" : "border-paper/30 bg-white/10"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {voice.supported && (
        <div className="relative -mx-4 flex h-44 items-center justify-center self-stretch">
          <Waveform active={listening} className="absolute inset-0 size-full" />
          {listening && <span aria-hidden className="absolute size-32 animate-ping rounded-full bg-marigold/40" />}
          <button
            type="button"
            aria-label="Hold to talk"
            disabled={parsing}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              voice.start();
            }}
            onPointerUp={voice.stop}
            onPointerCancel={voice.stop}
            onKeyDown={hold}
            onKeyUp={hold}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex size-32 touch-none items-center justify-center rounded-full bg-marigold text-maroon shadow-[0_0_60px_#ffb22466] transition-transform select-none active:scale-110 disabled:opacity-50"
          >
            <Icon name="mic" className="size-14" />
          </button>
        </div>
      )}
      <p className="text-center text-xl font-medium" aria-live="polite">
        {parsing
          ? "Samajh raha hoon…"
          : listening
            ? "Sun raha hoon… boliye"
            : voice.supported
              ? "Mic dabake rakhein aur boliye"
              : "Is browser mein voice nahi hai. Neeche type karein."}
      </p>
      <p className="text-center text-paper/75">Jaise: &ldquo;{SAMPLE}&rdquo;</p>
      {voice.error && (
        <p role="alert" className="text-center font-medium text-marigold">
          {voice.error}
        </p>
      )}

      <form
        className="w-full"
        onSubmit={(e) => {
          e.preventDefault();
          submit(voice.text);
        }}
      >
        <label htmlFor="transcript" className="sr-only">
          Entry text
        </label>
        <textarea
          id="transcript"
          rows={2}
          value={voice.text}
          onChange={(e) => voice.setText(e.target.value)}
          placeholder="Bolein ya yahan likhein…"
          className="w-full rounded-lg bg-card p-3 text-lg text-ink placeholder:text-muted"
        />
        <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
          <button
            type="submit"
            disabled={parsing || listening || !voice.text.trim()}
            className="min-h-12 rounded-xl bg-marigold text-lg font-bold text-maroon disabled:opacity-50"
          >
            {parsing ? "Samajh raha hoon…" : "Submit"}
          </button>
          <button
            type="button"
            onClick={() => voice.setText(SAMPLE)}
            className="min-h-12 rounded-xl border border-paper/40 px-4 font-medium"
          >
            Try a sample
          </button>
        </div>
      </form>

      {kind === "payment" && (
        <button
          type="button"
          onClick={() => setDraft({ transcript: voice.text.trim(), parsed: null, customerId, kind })}
          className="min-h-12 w-full rounded-xl border-2 border-marigold font-bold text-marigold"
        >
          Enter amount
        </button>
      )}

      {draft && (
        <ConfirmSheet
          key={draft.transcript + (draft.parsed?.amount ?? "")}
          draft={draft}
          customers={customers}
          saving={saving}
          error={saveError}
          onConfirm={confirm}
          onCancel={() => {
            setDraft(null);
            setSaveError(null);
          }}
        />
      )}
    </section>
  );
}
