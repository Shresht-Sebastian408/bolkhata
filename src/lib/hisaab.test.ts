// Run: node --test src/lib/hisaab.test.ts
import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error node needs the .ts extension; tsconfig does not allow it
import { hisaab } from "./hisaab.ts";
// @ts-expect-error see above
import { upiLink } from "./upi.ts";
import type { CustomerBalance, Entry } from "./types.ts";

const e = (customer_id: string, kind: "credit" | "payment", amount: number) =>
  ({ id: "x", customer_id, kind, amount, items: [], transcript: null, created_at: "" }) as Entry;
const c = (name: string, balance: number) => ({ id: name, name, balance }) as CustomerBalance;

test("full example", () => {
  const entries = [e("a", "credit", 1000), e("a", "credit", 850), e("b", "credit", 0.5), e("c", "payment", 900)];
  const custs = [c("Ramesh", 1430), c("Sunita", 980), c("Arjun", 760), c("Mohan", 100), c("Adv", -500)];
  const r = hisaab(entries, custs);
  assert.equal(
    r.text,
    "Aaj aapne 2 logon ko 1,850.5 rupaye udhaar diye aur 900 rupaye wapas aaye. Kul baaki 3,270 rupaye. Sabse zyada baaki: Ramesh 1,430, Sunita 980, Arjun 760.",
  );
  assert.match(r.spoken, /^आज आपने 2 लोगों को/);
});

test("no credit, no payment, nobody owing", () => {
  assert.equal(hisaab([], [c("A", 0), c("B", -10)]).text, "Aaj koi len-den nahi hua. Kisi ka kuch baaki nahi hai.");
});

test("payments only, fewer than 3 debtors", () => {
  const r = hisaab([e("a", "payment", 50)], [c("A", 70)]);
  assert.equal(r.text, "Aaj aapne kisi ko udhaar nahi diya, 50 rupaye wapas aaye. Kul baaki 70 rupaye. Sabse zyada baaki: A 70.");
});

test("credit without payments", () => {
  assert.match(hisaab([e("a", "credit", 10)], []).text, /1 insaan ko 10 rupaye udhaar diye, koi payment wapas nahi aaya\./);
});

test("upi link encoding", () => {
  assert.equal(
    upiLink({ pa: "shop@upi", pn: "Sharma Kirana & Co", am: 1430 }),
    "upi://pay?pa=shop%40upi&pn=Sharma%20Kirana%20%26%20Co&am=1430.00&cu=INR&tn=BolKhata",
  );
});
