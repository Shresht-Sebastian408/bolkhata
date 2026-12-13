import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import QRCode from "qrcode";
import { rupees } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { upiLink } from "@/lib/upi";

export const metadata: Metadata = { title: "BolKhata - Payment", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function PayInfo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  await connection(); // per request, never cached
  const { data, error } = await supabase.rpc("get_pay_info", { cid: id });
  if (error) throw new Error(error.message);
  const row = data?.[0];
  if (!row) notFound();

  const amount = Number(row.amount);
  const heading = <h1 className="-mx-4 -mt-4 rounded-b-[2rem] bg-maroon px-4 py-8 text-4xl text-paper">{row.shop_name}</h1>;
  if (!(amount > 0))
    return (
      <>
        {heading}
        <p className="mt-4 text-2xl font-bold text-payment">Sab clear hai, kuch baaki nahi</p>
      </>
    );
  const due = (
    <>
      {heading}
      <p className="mt-4 text-muted">Aapka baaki</p>
      <p className="font-display text-7xl text-credit">{rupees(amount)}</p>
    </>
  );
  if (!row.upi_id)
    return (
      <>
        {due}
        <p className="mt-6 text-lg">Is dukaan ne abhi UPI ID nahi daali. Dukaandaar se UPI ID maang lein.</p>
      </>
    );

  const link = upiLink({ pa: row.upi_id, pn: row.shop_name, am: amount });
  const qr = await QRCode.toDataURL(link, { width: 256, margin: 2 });
  return (
    <>
      {due}
      <a
        href={link}
        className="mt-6 flex min-h-14 items-center justify-center rounded-xl bg-payment text-xl font-bold text-white"
      >
        Pay with UPI
      </a>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt={`UPI QR code to pay ${rupees(amount)} to ${row.shop_name}`} width={256} height={256} className="mx-auto mt-6 rounded-xl border border-line bg-white" />
      <p className="mt-2 text-center text-sm text-muted">
        Laptop par hain? Is QR ko kisi bhi UPI app (GPay, PhonePe, Paytm) se scan karein.
      </p>
    </>
  );
}

export default function PayPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="text-center">
      <Suspense fallback={<p className="text-muted">Loading...</p>}>
        <PayInfo params={params} />
      </Suspense>
    </div>
  );
}
