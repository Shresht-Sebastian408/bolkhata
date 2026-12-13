// Usage: node --env-file=.env.local scripts/eval.ts [gemini|adaption ...]
import { readFileSync, writeFileSync } from "node:fs";
import * as nodeModule from "node:module";

// Node needs file extensions; src/lib imports are extensionless (for Next/tsc). Add ".ts" here only.
type Next = (spec: string, ctx: unknown) => unknown;
// @types/node 20 lacks registerHooks (Node 22.15+ has it)
(nodeModule as unknown as { registerHooks: (h: object) => void }).registerHooks({
  resolve(spec: string, ctx: unknown, next: Next) {
    return next(/^\.\.?\/[\w/-]+$/.test(spec) ? `${spec}.ts` : spec, ctx);
  },
});
const parserPath = "../src/lib/parser.ts";
const { parseTranscript } = await import(parserPath);

const customers = ["Ramesh", "Sunita", "Arjun", "Fatima", "Lakshmi", "Mohan", "Priya", "Iqbal"].map((name, i) => ({
  id: `c${i + 1}`,
  name,
}));
const providers = process.argv.slice(2).length ? process.argv.slice(2) : ["gemini"];
const keys: Record<string, string[]> = { gemini: ["GEMINI_API_KEY"], adaption: ["ADAPTION_API_KEY", "ADAPTION_MODEL_ID"] };
for (const p of providers) {
  if (!keys[p]) { console.error(`Unknown provider "${p}" (gemini|adaption)`); process.exit(1); }
  const missing = keys[p].filter((k) => !process.env[k]);
  if (missing.length) { console.error(`Cannot run ${p}: missing ${missing.join(", ")} (put in .env.local)`); process.exit(1); }
}

const rows = readFileSync("eval/test.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (s: string) => s.trim().toLowerCase();

let out = `# Eval results (${new Date().toISOString().slice(0, 10)}, ${rows.length} test rows)\n\n`;
out += "| Provider | Amount exact | Credit/payment | Customer matched | All three | Median ms | Failed calls |\n|---|---|---|---|---|---|---|\n";

for (const provider of providers) {
  let amount = 0, kind = 0, cust = 0, all = 0, failed = 0;
  const times: number[] = [];
  for (const row of rows) {
    let got = null;
    for (let attempt = 0; attempt < 4 && !got; attempt++) {
      const t0 = performance.now();
      try {
        got = await parseTranscript(row.transcript, customers, provider);
        times.push(performance.now() - t0); // only the successful attempt; backoff sleeps are excluded
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (/429|503/.test(msg) && attempt < 3) await sleep(5000 * (attempt + 1));
        else { failed++; console.error(`${provider} failed: "${row.transcript}": ${msg.slice(0, 150)}`); break; }
      }
    }
    await sleep(4500); // free-tier requests-per-minute limit
    if (!got) continue;
    const e = row.expected;
    const a = got.amount === e.amount;
    const k = got.kind === e.kind;
    const c = got.matched_customer_id === e.matched_customer_id && (e.matched_customer_id !== null || norm(got.customer_name) === norm(e.customer_name));
    if (!(a && k && c)) console.log("MISS", JSON.stringify({ t: row.transcript, want: [e.amount, e.kind, e.matched_customer_id, e.customer_name], got: [got.amount, got.kind, got.matched_customer_id, got.customer_name] }));
    amount += +a; kind += +k; cust += +c; all += +(a && k && c);
  }
  times.sort((x, y) => x - y);
  const median = times.length ? Math.round(times[Math.floor(times.length / 2)]) : "n/a";
  const pct = (n: number) => `${n}/${rows.length}`;
  out += `| ${provider} | ${pct(amount)} | ${pct(kind)} | ${pct(cust)} | ${pct(all)} | ${median} | ${failed} |\n`;
}
console.log(out);
writeFileSync("eval/results.md", out);
