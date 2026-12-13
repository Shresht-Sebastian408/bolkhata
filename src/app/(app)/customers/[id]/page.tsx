"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getCustomer, getEntries, updateCustomer } from "@/lib/db";
import { rupees } from "@/lib/format";
import type { CustomerBalance, Entry } from "@/lib/types";
import { useShop } from "@/lib/useShop";

/** "+91 98765 43210", "098765-43210" -> "9876543210" */
const cleanPhone = (v: string) => v.replace(/[\s-]/g, "").replace(/^\+91/, "").replace(/^0/, "");

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>();
  const { shop, error: shopError } = useShop();
  const [customer, setCustomer] = useState<CustomerBalance | null | undefined>(undefined);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!shop) return;
    Promise.all([getCustomer(id), getEntries({ customerId: id })])
      .then(([c, e]) => {
        setCustomer(c);
        setEntries(e);
        setPhone(c?.phone ?? "");
      })
      .catch((e: Error) => setError(e.message));
  }, [shop, id]);

  const err = shopError ?? error;
  if (err) return <p role="alert" className="text-credit">Kuch gadbad hui: {err}</p>;
  if (customer === undefined) return <p className="text-muted">Loading...</p>;
  if (customer === null)
    return (
      <div>
        <p className="text-lg">Yeh customer nahi mila.</p>
        <Link href="/customers" className="mt-3 inline-flex min-h-12 items-center font-semibold text-brand underline">
          Customers par wapas
        </Link>
      </div>
    );

  async function savePhone() {
    const p = cleanPhone(phone);
    if (p && !/^\d{10}$/.test(p)) return setMsg("Phone 10 digit ka hona chahiye.");
    try {
      await updateCustomer(id, { phone: p || null });
      setPhone(p);
      setMsg("Save ho gaya.");
    } catch (e) {
      setMsg(`Save nahi hua: ${(e as Error).message}`);
    }
  }

  const c = customer;
  const text =
    `Namaste ${c.name} ji, ${shop?.name} mein aapka Rs ${c.balance.toLocaleString("en-IN")} baaki hai. ` +
    `Yahan se UPI se pay karein: ${location.origin}/pay/${id}`;
  const wa = `https://wa.me/${c.phone ? "91" + c.phone : ""}?text=${encodeURIComponent(text)}`;
  const noUpi = !shop?.upi_id || shop.upi_id === "demo@example";
  const btn = "flex min-h-12 items-center justify-center rounded-xl px-4 font-semibold";

  return (
    <div>
      <Link href="/customers" className="inline-flex min-h-12 items-center text-brand underline">
        &larr; Customers
      </Link>
      <h1 className="text-4xl">{c.name}</h1>
      <p className={`font-hand text-5xl font-bold ${c.balance > 0 ? "text-credit" : "text-payment"}`}>
        {c.balance < 0 ? `Advance ${rupees(-c.balance)}` : rupees(c.balance)}
      </p>

      <div className="mt-4 grid gap-2">
        <Link href={`/home?customer=${id}&kind=payment`} className={`${btn} bg-payment text-white`}>
          Record payment
        </Link>
        {c.balance > 0 && (
          <>
            <a href={wa} target="_blank" rel="noopener" className={`${btn} border border-line bg-card`}>
              Send reminder (WhatsApp)
            </a>
            {noUpi && (
              <p className="text-sm text-muted">
                UPI ID set nahi hai, isliye pay link kaam nahi karega.{" "}
                <Link href="/settings" className="underline">Settings mein daalein</Link>
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="phone" className="block text-sm text-muted">Phone number</label>
        <div className="flex gap-2">
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10 digit"
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-lg"
          />
          <button onClick={savePhone} className="min-h-12 rounded-xl bg-brand px-4 font-semibold text-white">
            Save
          </button>
        </div>
        {msg && <p role="status" className="mt-1 text-sm">{msg}</p>}
      </div>

      <h2 className="mt-6 text-2xl">History</h2>
      {entries.length === 0 ? (
        <p className="text-muted">Abhi koi entry nahi.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card p-3">
              <span>
                <span className="block font-semibold">{e.kind === "credit" ? "Udhaar" : "Payment mili"}</span>
                <span className="block text-sm text-muted">
                  {e.items.map((i) => i.name).join(", ") || "-"} &middot;{" "}
                  {new Date(e.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
              </span>
              <span className={`font-hand text-xl font-bold ${e.kind === "credit" ? "text-credit" : "text-payment"}`}>
                {e.kind === "credit" ? "+" : "-"}{rupees(e.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
