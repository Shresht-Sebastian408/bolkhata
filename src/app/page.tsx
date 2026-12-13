"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startDemo, startShop } from "@/lib/db";

export default function Landing() {
  const router = useRouter();
  const [busy, setBusy] = useState<"demo" | "shop" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function go(which: "demo" | "shop") {
    setBusy(which);
    setError(null);
    try {
      await (which === "demo" ? startDemo() : startShop());
      router.push("/home");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setBusy(null);
    }
  }

  const btn = "min-h-12 w-full rounded-xl px-4 text-base font-semibold disabled:opacity-60";

  return (
    <div className="flex flex-col items-center gap-6 pt-6 text-center">
      <h1 className="text-4xl font-bold text-brand">BolKhata</h1>
      <p className="text-lg text-muted">Bolo, khata ban gaya. Say it once, your credit ledger is updated.</p>

      <div aria-hidden className="w-56 rounded-[2rem] border-4 border-ink bg-card p-3 shadow-md">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-center gap-2 rounded-2xl bg-paper p-3 text-left text-sm">
          <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-brand" fill="currentColor">
            <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12h-2Z" />
          </svg>
          <span>&ldquo;Ramesh ne 250 ka doodh liya, udhaar&rdquo;</span>
        </div>
        <div className="my-1 text-xl text-muted">&#8595;</div>
        <div className="flex items-center justify-between rounded-2xl border border-line p-3 text-left">
          <div>
            <div className="font-semibold">Ramesh</div>
            <div className="text-xs text-muted">doodh</div>
          </div>
          <div className="font-bold text-credit">+ &#8377;250</div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-3">
        <button disabled={!!busy} onClick={() => go("demo")} className={`${btn} bg-brand text-white`}>
          {busy === "demo" ? "Loading demo..." : "Try Demo"}
        </button>
        <button disabled={!!busy} onClick={() => go("shop")} className={`${btn} border-2 border-brand bg-card text-brand`}>
          {busy === "shop" ? "Setting up..." : "Start my khata"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-credit">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
