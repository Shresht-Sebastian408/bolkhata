"use client";
import { useEffect, useRef, useState } from "react";
import type { CustomerBalance, Item, Kind, ParseResponse } from "@/lib/types";

export type Draft = {
  transcript: string;
  parsed: ParseResponse | null;
  note?: string;
  customerId?: string; // overrides the parser's customer
  kind?: Kind; // overrides the parser's kind
};

export type Confirmed = {
  customerId: string | null;
  customerName: string;
  kind: Kind;
  amount: number;
  items: Item[];
};

type Row = { name: string; qty: string; unit: string };

const field = "min-h-12 w-full rounded-lg border border-line bg-card px-3 text-lg";
const AMOUNT_OK = /^\d+(\.\d{1,2})?$/;

/** Mount a fresh one per draft (use `key`); state starts from the draft. */
export default function ConfirmSheet(props: {
  draft: Draft;
  customers: CustomerBalance[];
  saving: boolean;
  error: string | null;
  onConfirm: (c: Confirmed) => void;
  onCancel: () => void;
}) {
  const { draft, customers, saving, error, onConfirm, onCancel } = props;
  const p = draft.parsed;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const matched = draft.customerId ?? p?.matched_customer_id ?? null;
  const [cust, setCust] = useState(
    matched && customers.some((c) => c.id === matched) ? matched : p ? "new" : "",
  );
  const [newName, setNewName] = useState(p?.customer_name ?? "");
  const [amount, setAmount] = useState(p ? String(p.amount) : "");
  const [kind, setKind] = useState<Kind>(draft.kind ?? p?.kind ?? "credit");
  const [rows, setRows] = useState<Row[]>(
    (p?.items ?? []).map((i) => ({ name: i.name, qty: i.qty?.toString() ?? "", unit: i.unit ?? "" })),
  );

  const low = !!p && p.confidence < 0.6;
  const valid =
    AMOUNT_OK.test(amount.trim()) &&
    Number(amount) > 0 &&
    (cust === "new" ? newName.trim() !== "" : cust !== "");
  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  function confirm() {
    const existing = customers.find((c) => c.id === cust);
    onConfirm({
      customerId: existing?.id ?? null,
      customerName: existing?.name ?? newName.trim(),
      kind,
      amount: Number(amount),
      items: rows
        .filter((r) => r.name.trim())
        .map((r) => ({
          name: r.name.trim(),
          qty: r.qty.trim() && !isNaN(Number(r.qty)) ? Number(r.qty) : null,
          unit: r.unit.trim() || null,
        })),
    });
  }

  const warn = low ? "bg-warn" : "bg-card";

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onCancel();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-paper p-4 text-ink transition-transform duration-200 backdrop:bg-black/40 starting:translate-y-full"
    >
      <h2 id="sheet-title" className="text-xl font-bold">
        Check karke confirm karein
      </h2>
      <p className="mt-1 rounded-lg bg-card p-2 text-muted">&ldquo;{draft.transcript || "—"}&rdquo;</p>
      {draft.note && <p className="mt-2 font-medium text-brand">{draft.note}</p>}
      {low && <p className="mt-2 font-medium">Pakka nahi hoon. Customer aur amount check kar lein.</p>}

      <label className="mt-3 block font-medium">
        Customer
        <select
          value={cust}
          onChange={(e) => setCust(e.target.value)}
          className={`${field} ${warn} mt-1`}
        >
          <option value="">Choose customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="new">+ New customer</option>
        </select>
      </label>
      {cust === "new" && (
        <input
          aria-label="New customer name"
          placeholder="Customer ka naam"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className={`${field} ${warn} mt-2`}
        />
      )}

      <label className="mt-3 block font-medium">
        Amount (₹)
        <input
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-invalid={amount !== "" && !AMOUNT_OK.test(amount.trim())}
          placeholder="0"
          className={`${field} ${warn} mt-1 text-2xl font-bold`}
        />
      </label>

      <div role="group" aria-label="Entry type" className="mt-3 grid grid-cols-2 gap-2">
        {(["credit", "payment"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`min-h-12 rounded-lg border-2 text-lg font-bold ${
              kind === k
                ? k === "credit"
                  ? "border-credit bg-credit text-white"
                  : "border-payment bg-payment text-white"
                : "border-line bg-card text-muted"
            }`}
          >
            {k === "credit" ? "Udhaar diya" : "Paisa mila"}
          </button>
        ))}
      </div>

      <fieldset className="mt-3">
        <legend className="font-medium">Items (optional)</legend>
        {rows.map((r, i) => (
          <div key={i} className="mt-2 flex gap-2">
            <input
              aria-label={`Item ${i + 1} name`}
              placeholder="Item"
              value={r.name}
              onChange={(e) => setRow(i, { name: e.target.value })}
              className={`${field} min-w-0 flex-[2]`}
            />
            <input
              aria-label={`Item ${i + 1} quantity`}
              inputMode="decimal"
              placeholder="Qty"
              value={r.qty}
              onChange={(e) => setRow(i, { qty: e.target.value })}
              className={`${field} min-w-0 flex-1`}
            />
            <input
              aria-label={`Item ${i + 1} unit`}
              placeholder="Unit"
              value={r.unit}
              onChange={(e) => setRow(i, { unit: e.target.value })}
              className={`${field} min-w-0 flex-1`}
            />
            <button
              type="button"
              aria-label={`Remove item ${i + 1}`}
              onClick={() => setRows((x) => x.filter((_, j) => j !== i))}
              className="min-h-12 min-w-12 rounded-lg border border-line bg-card text-lg"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setRows((x) => [...x, { name: "", qty: "", unit: "" }])}
          className="mt-2 min-h-12 rounded-lg border border-line bg-card px-4 font-medium"
        >
          + Add item
        </button>
      </fieldset>

      {error && (
        <p role="alert" className="mt-3 font-medium text-credit">
          {error}
        </p>
      )}

      <div className="mt-4 grid grid-cols-[1fr_2fr] gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="min-h-14 rounded-xl border border-line bg-card text-lg font-medium disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={saving || !valid}
          className="min-h-14 rounded-xl bg-brand text-xl font-bold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Confirm"}
        </button>
      </div>
    </dialog>
  );
}
