/** upi://pay deep link. encodeURIComponent keeps spaces as %20 (some UPI apps reject +). */
export function upiLink(p: { pa: string; pn: string; am: number }) {
  const q = { pa: p.pa, pn: p.pn, am: p.am.toFixed(2), cu: "INR", tn: "BolKhata" };
  return "upi://pay?" + Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
}
