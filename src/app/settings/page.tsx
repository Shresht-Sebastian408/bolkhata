"use client";
import { useState } from "react";
import { updateShop } from "@/lib/db";
import { useShop } from "@/lib/useShop";
import type { Shop } from "@/lib/types";

const UPI = /^[\w.-]+@[a-zA-Z][\w.-]*$/;
const input = "min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base";

export default function Settings() {
  const { shop, error } = useShop();
  if (error) return <p role="alert" className="text-credit">{error}</p>;
  if (!shop) return <p className="text-muted">Loading...</p>;
  return <Form shop={shop} />;
}

function Form({ shop }: { shop: Shop }) {
  const [name, setName] = useState(shop.name);
  const [upi, setUpi] = useState(shop.upi_id ?? "");
  const [language, setLanguage] = useState(shop.language);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const id = upi.trim();
    if (id && !UPI.test(id)) return setMsg({ ok: false, text: "UPI ID should look like name@bank" });
    setSaving(true);
    try {
      await updateShop(shop.id, { name: name.trim(), upi_id: id || null, language });
      setMsg({ ok: true, text: "Saved" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not save" });
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <label className="flex flex-col gap-1 font-medium">
        Shop name
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="flex flex-col gap-1 font-medium">
        UPI ID
        <input className={input} value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="shopname@bank" autoCapitalize="none" />
        {upi.trim() === "demo@example" && (
          <span className="text-sm font-normal text-muted">demo@example is only a placeholder. Enter your real UPI ID to receive payments.</span>
        )}
      </label>
      <label className="flex flex-col gap-1 font-medium">
        Language
        <select className={input} value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="hi-IN">Hindi / Hinglish</option>
          <option value="en-IN">English</option>
          <option value="ta-IN">Tamil</option>
        </select>
      </label>
      <button disabled={saving} className="min-h-12 rounded-xl bg-brand px-4 font-semibold text-white disabled:opacity-60">
        {saving ? "Saving..." : "Save"}
      </button>
      {msg && (
        <p role="status" className={msg.ok ? "text-payment" : "text-credit"}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
