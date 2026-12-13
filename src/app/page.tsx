"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import LedgerReplay from "@/components/LedgerReplay";
import { startDemo, startShop } from "@/lib/db";

const STEPS = [
  { img: "home", title: "Bolo", text: "Hold the mic and say it the way you'd tell your helper." },
  { img: "confirm", title: "Dekho", text: "Check the name and amount. Fix anything with one tap." },
  { img: "customers", title: "Yaad rakho", text: "Every balance adds itself up. Late payers get flagged." },
  { img: "pay", title: "Paisa lo", text: "Your WhatsApp reminder opens this page, with the exact amount on UPI." },
];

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

  const demoButton = (
    <button
      disabled={!!busy}
      onClick={() => go("demo")}
      className="min-h-14 rounded-full bg-marigold px-8 text-xl font-bold text-maroon transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-60"
    >
      {busy === "demo" ? "Opening the shop…" : "Try Demo"}
    </button>
  );
  const alert = error && (
    <p role="alert" className="mt-4 font-medium text-marigold">
      {error}
    </p>
  );

  return (
    <main className="overflow-x-clip">
      <section className="bg-[radial-gradient(ellipse_at_75%_30%,#7d161b,#4a0a10_45%,#310509)] text-paper">
        <div className="mx-auto max-w-6xl px-5 pt-5 pb-16 lg:pb-24">
          <header className="flex items-center justify-between">
            <p className="font-display text-3xl">BolKhata</p>
            <a
              href="https://github.com/Shresht-Sebastian408/bolkhata"
              className="inline-flex min-h-12 items-center px-2 underline underline-offset-4"
            >
              Code on GitHub
            </a>
          </header>

          <div className="mt-10 grid items-center gap-12 lg:mt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
            <div>
              <h1 className="text-[clamp(3.5rem,9vw,7rem)] leading-[0.95]">
                Bolo.
                <br />
                <span className="text-marigold">Khata ban gaya.</span>
              </h1>
              <p className="mt-6 max-w-md text-xl text-paper/85">
                The udhaar notebook that listens. Kirana owners say who took what, and BolKhata writes it down, adds it
                up and asks for the money.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {demoButton}
                <button
                  disabled={!!busy}
                  onClick={() => go("shop")}
                  className="min-h-14 rounded-full border-2 border-paper/50 px-7 text-xl font-medium hover:bg-white/10 disabled:opacity-60"
                >
                  {busy === "shop" ? "Setting up…" : "Start my khata"}
                </button>
              </div>
              {alert}
              <p className="mt-4 text-paper/70">No signup. The demo shop has 8 customers and 40 entries.</p>
            </div>
            <LedgerReplay />
          </div>
        </div>
      </section>

      <section aria-label="Languages" className="mx-auto max-w-6xl px-5 py-20 lg:py-28">
        <p className="font-display text-[clamp(2.25rem,6.5vw,5rem)] leading-[1.2] text-ink/35">
          <span lang="hi-Latn">Dhai sau.</span> <span lang="hi">ढाई सौ.</span>{" "}
          <span lang="ta">இருநூற்று ஐம்பது.</span> <span>Two fifty.</span>{" "}
          <span className="whitespace-nowrap text-brand">It&apos;s all ₹250.</span>
        </p>
        <p className="mt-6 max-w-xl text-xl text-muted">
          Nobody at a shop counter talks in form fields. Mix languages, say amounts in words, list three items in one
          breath.
        </p>
      </section>

      <section className="bg-marigold py-20 text-maroon lg:py-28">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl text-5xl leading-none lg:text-6xl">From the counter to your UPI</h2>
        </div>
        <ol className="mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {STEPS.map((s, i) => (
            <li key={s.img} className={`w-64 shrink-0 snap-center lg:w-auto ${i % 2 ? "lg:mt-16" : ""}`}>
              <Image
                src={`/shots/${s.img}.png`}
                alt={`BolKhata screen: ${s.title}`}
                width={780}
                height={1688}
                sizes="256px"
                className="rounded-[2rem] border-[6px] border-maroon-deep shadow-xl shadow-maroon/30"
              />
              <h3 className="mt-5 font-display text-3xl">{s.title}</h3>
              <p className="mt-1 text-lg">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <h2 className="text-5xl leading-none lg:text-6xl">The AI listens. It never does the maths.</h2>
        <div className="space-y-5 text-xl text-muted">
          <p>
            AI only turns speech into a name, an amount and a list of items. The owner confirms it, and the database does
            the adding.
          </p>
          <p>
            <strong className="text-ink">50 out of 50 test sentences parsed correctly</strong>, in about a second each.
            We wrote those sentences with AI help, so a noisy shop will be harder.{" "}
            <a
              className="text-brand underline underline-offset-4"
              href="https://github.com/Shresht-Sebastian408/bolkhata/tree/main/eval"
            >
              See the test
            </a>
          </p>
          <p>Every shop&apos;s book is private. A customer with a pay link sees only the shop name and what they owe.</p>
        </div>
      </section>

      <section className="bg-maroon px-5 py-20 text-center text-paper lg:py-28">
        <h2 className="mb-8 text-5xl lg:text-7xl">Ek baar bol ke dekho.</h2>
        {demoButton}
        {alert}
      </section>
    </main>
  );
}
