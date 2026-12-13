"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HisaabButton from "@/components/HisaabButton";
import VoiceEntry, { type Saved } from "@/components/VoiceEntry";
import { deleteEntry, getCustomers, getEntries } from "@/lib/db";
import { rupees, startOfToday } from "@/lib/format";
import { useShop } from "@/lib/useShop";
import type { CustomerBalance, Entry } from "@/lib/types";

type Data = { customers: CustomerBalance[]; today: Entry[]; latest: Entry[] };

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const { shop, error: shopError } = useShop();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ saved: Saved; msg: string; err?: string } | null>(null);

  const refresh = useCallback(
    () =>
      Promise.all([getCustomers(), getEntries({ since: startOfToday() }), getEntries({ limit: 5 })])
        .then(([customers, today, latest]) => {
          setData({ customers, today, latest });
          setError(null);
        })
        .catch((e: Error) => setError(e.message || "Data load nahi hua.")),
    [],
  );

  useEffect(() => {
    if (shop) void refresh();
  }, [shop, refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const customerId = params.get("customer") ?? undefined;
  const paying = !!customerId && params.get("kind") === "payment";
  const payName = data?.customers.find((c) => c.id === customerId)?.name;
  const nameOf = (id: string) => data?.customers.find((c) => c.id === id)?.name ?? "Customer";

  function onSaved(s: Saved) {
    const verb = s.kind === "credit" ? "udhaar" : "jama";
    setToast({ saved: s, msg: `${s.customerName}: ${rupees(s.amount)} ${verb}. Total baaki ${rupees(s.balance)}.` });
    if (paying) router.replace("/home");
    refresh();
  }

  async function undo() {
    if (!toast) return;
    try {
      await deleteEntry(toast.saved.entryId);
      setToast(null);
      refresh();
    } catch {
      setToast({ ...toast, err: "Undo nahi hua." });
    }
  }

  if (shopError) return <p role="alert" className="font-medium text-credit">{shopError}</p>;
  if (!shop) return <div aria-busy className="h-40 animate-pulse rounded-xl bg-line" />;

  const sum = (k: string) => (data?.today ?? []).filter((e) => e.kind === k).reduce((a, e) => a + e.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-4 -mt-4 flex flex-col gap-4 rounded-b-[2rem] bg-[radial-gradient(circle_at_50%_40%,#7d161b,#4a0a10_65%)] p-4 pb-6 text-paper">
      <h1 className="text-3xl">{shop.name || "BolKhata"}</h1>

      {paying && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 p-3">
          <p className="font-bold">Recording payment for {payName ?? "customer"}</p>
          <button
            type="button"
            onClick={() => router.replace("/home")}
            className="min-h-12 rounded-lg border border-paper/50 px-4 font-medium"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Wait for customers: parsing without them would offer a duplicate "new customer". */}
      {data ? (
        <VoiceEntry
          shop={shop}
          customers={data.customers}
          customerId={paying ? customerId : undefined}
          kind={paying ? "payment" : undefined}
          onSaved={onSaved}
        />
      ) : (
        !error && <div aria-busy className="h-80 animate-pulse rounded-xl bg-white/10" />
      )}
      </div>

      <section aria-label="Today" className="rounded-xl border border-line bg-card p-4">
        <h2 className="text-2xl">Aaj</h2>
        {error ? (
          <p role="alert" className="mt-2 text-credit">
            {error}{" "}
            <button type="button" onClick={refresh} className="min-h-12 font-bold underline">
              Retry
            </button>
          </p>
        ) : !data ? (
          <div aria-busy className="mt-2 h-14 animate-pulse rounded-lg bg-line" />
        ) : (
          <dl className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <dt className="text-muted">Udhaar diya</dt>
              <dd className="font-hand text-3xl font-bold text-credit">{rupees(sum("credit"))}</dd>
            </div>
            <div>
              <dt className="text-muted">Paisa mila</dt>
              <dd className="font-hand text-3xl font-bold text-payment">{rupees(sum("payment"))}</dd>
            </div>
          </dl>
        )}
        <div className="mt-4">
          <HisaabButton />
        </div>
      </section>

      <section aria-label="Latest entries">
        <h2 className="text-2xl">Latest entries</h2>
        {!data ? (
          !error && <div aria-busy className="mt-2 h-24 animate-pulse rounded-lg bg-line" />
        ) : data.latest.length === 0 ? (
          <p className="mt-2 text-muted">Abhi koi entry nahi. Mic dabake pehli entry karein.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-card">
            {data.latest.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{nameOf(e.customer_id)}</p>
                  <p className="text-sm text-muted">
                    {new Date(e.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                <p className={`font-hand text-xl font-bold ${e.kind === "credit" ? "text-credit" : "text-payment"}`}>
                  {rupees(e.amount)} {e.kind === "credit" ? "udhaar" : "jama"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 mx-auto flex w-[calc(100%-2rem)] max-w-md items-center justify-between gap-2 rounded-xl bg-ink p-3 text-white shadow-lg"
        >
          <p className="font-medium">{toast.err ?? toast.msg}</p>
          <button type="button" onClick={undo} className="min-h-12 min-w-12 rounded-lg bg-white px-4 font-bold text-ink">
            Undo
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div aria-busy className="h-40 animate-pulse rounded-xl bg-line" />}>
      <Home />
    </Suspense>
  );
}
