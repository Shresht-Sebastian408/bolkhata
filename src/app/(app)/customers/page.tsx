"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getCustomers } from "@/lib/db";
import { daysSince, rupees } from "@/lib/format";
import type { CustomerBalance } from "@/lib/types";
import { useShop } from "@/lib/useShop";

export default function CustomersPage() {
  const { shop, error: shopError } = useShop();
  const [rows, setRows] = useState<CustomerBalance[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (shop) getCustomers().then(setRows).catch((e: Error) => setError(e.message));
  }, [shop]);

  const err = shopError ?? error;
  if (err) return <p role="alert" className="text-credit">Kuch gadbad hui: {err}</p>;
  if (!rows) return <p className="text-muted">Loading...</p>;

  // advances (negative balances) are not outstanding
  const total = rows.reduce((s, c) => s + Math.max(c.balance, 0), 0);
  return (
    <div>
      <div className="-mx-4 -mt-4 rounded-b-[2rem] bg-maroon p-4 pb-6 text-paper">
        <h1 className="text-3xl">Customers</h1>
        <p className="mt-4 text-paper/80">Kul baaki</p>
        <p className="font-display text-6xl text-marigold">{rupees(total)}</p>
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 text-lg">Abhi koi customer nahi. Home par bolkar pehli entry daalein.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((c) => {
            const last = c.last_payment_at ?? c.first_credit_at;
            const days = last ? daysSince(last) : 0;
            const overdue = c.balance > 0 && days > 15;
            return (
              <li key={c.id}>
                <Link
                  href={`/customers/${c.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-line bg-card p-3"
                >
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand font-display text-2xl text-paper">
                    {c.name[0]}
                  </span>
                  <span className="mr-auto">
                    <span className="block text-lg font-semibold">{c.name}</span>
                    <span className="block text-sm text-muted">
                      {c.last_payment_at ? `Last payment ${days} din pehle` : "Abhi tak payment nahi"}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={`block font-hand text-xl font-bold ${c.balance > 0 ? "text-credit" : "text-payment"}`}>
                      {c.balance < 0 ? `Advance ${rupees(-c.balance)}` : rupees(c.balance)}
                    </span>
                    {overdue && (
                      <span className="rounded bg-warn px-2 py-0.5 text-xs font-bold text-credit">Overdue</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
