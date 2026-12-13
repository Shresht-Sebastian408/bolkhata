const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
export const rupees = (n: number) => inr.format(n);

export const daysSince = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / 864e5);

/** Local midnight today, as ISO. */
export const startOfToday = () => new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
