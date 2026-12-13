import type { CustomerBalance, Entry } from "./types";

const n = (x: number) => x.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const plain = (x: number) => x.toLocaleString("en-IN", { maximumFractionDigits: 2, useGrouping: false });

/** Today's summary built only from the data. `text` is Hinglish (screen), `spoken` is Devanagari (voice). */
export function hisaab(entries: Entry[], customers: CustomerBalance[]) {
  const credits = entries.filter((e) => e.kind === "credit");
  const credited = credits.reduce((s, e) => s + e.amount, 0);
  const paid = entries.filter((e) => e.kind === "payment").reduce((s, e) => s + e.amount, 0);
  const people = new Set(credits.map((e) => e.customer_id)).size;
  // negative balances are advances: not outstanding
  const debtors = customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);
  const total = debtors.reduce((s, c) => s + c.balance, 0);
  const top = debtors.slice(0, 3);

  const t: string[] = [];
  const s: string[] = [];
  if (credited > 0) {
    const who = people === 1 ? "1 insaan ko" : `${people} logon ko`;
    const whoHi = people === 1 ? "1 इंसान को" : `${people} लोगों को`;
    t.push(`Aaj aapne ${who} ${n(credited)} rupaye udhaar diye${paid > 0 ? ` aur ${n(paid)} rupaye wapas aaye` : ", koi payment wapas nahi aaya"}.`);
    s.push(`आज आपने ${whoHi} ${plain(credited)} रुपये उधार दिए${paid > 0 ? ` और ${plain(paid)} रुपये वापस आए` : ", कोई पेमेंट वापस नहीं आया"}।`);
  } else if (paid > 0) {
    t.push(`Aaj aapne kisi ko udhaar nahi diya, ${n(paid)} rupaye wapas aaye.`);
    s.push(`आज आपने किसी को उधार नहीं दिया, ${plain(paid)} रुपये वापस आए।`);
  } else {
    t.push("Aaj koi len-den nahi hua.");
    s.push("आज कोई लेन-देन नहीं हुआ।");
  }
  if (total > 0) {
    t.push(`Kul baaki ${n(total)} rupaye.`);
    s.push(`कुल बाकी ${plain(total)} रुपये।`);
    t.push(`Sabse zyada baaki: ${top.map((c) => `${c.name} ${n(c.balance)}`).join(", ")}.`);
    s.push(`सबसे ज़्यादा बाकी: ${top.map((c) => `${c.name} ${plain(c.balance)}`).join(", ")}।`);
  } else {
    t.push("Kisi ka kuch baaki nahi hai.");
    s.push("किसी का कुछ बाकी नहीं है।");
  }
  return { text: t.join(" "), spoken: s.join(" ") };
}
