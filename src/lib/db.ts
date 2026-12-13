import { supabase } from "./supabase";
import type { CustomerBalance, Entry, Item, Kind, Parser, Shop } from "./types";

// All browser-side database access lives here. Every function throws on error.

function must<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

/** Signed-in visitor's shop, or null when there is no session or shop. */
export async function getShop(): Promise<Shop | null> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  return must(await supabase.from("shops").select("id,name,upi_id,language").maybeSingle());
}

async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) must(await supabase.auth.signInAnonymously());
}

/** "Try Demo": always a fresh seeded shop, even if this browser already has one. */
export async function startDemo() {
  await supabase.auth.signOut({ scope: "local" });
  must(await supabase.auth.signInAnonymously());
  must(await supabase.rpc("seed_demo_shop"));
}

/** "Start my khata": reuses this browser's shop if it has one. */
export async function startShop() {
  await ensureSession();
  if (!(await getShop())) must(await supabase.from("shops").insert({}));
}

export async function updateShop(id: string, patch: Partial<Omit<Shop, "id">>) {
  must(await supabase.from("shops").update(patch).eq("id", id));
}

/** Sorted by balance, highest first. */
export async function getCustomers(): Promise<CustomerBalance[]> {
  const rows = must(
    await supabase.from("customer_balances").select("*").order("balance", { ascending: false }),
  );
  return (rows ?? []).map((r) => ({ ...r, balance: Number(r.balance) }));
}

export async function getCustomer(id: string): Promise<CustomerBalance | null> {
  const r = must(await supabase.from("customer_balances").select("*").eq("id", id).maybeSingle());
  return r && { ...r, balance: Number(r.balance) };
}

export async function updateCustomer(id: string, patch: { name?: string; phone?: string | null }) {
  must(await supabase.from("customers").update(patch).eq("id", id));
}

/** Newest first. `since` is an ISO timestamp. */
export async function getEntries(
  opts: { customerId?: string; since?: string; limit?: number } = {},
): Promise<Entry[]> {
  let q = supabase
    .from("entries")
    .select("id,customer_id,kind,amount,items,transcript,created_at")
    .order("created_at", { ascending: false });
  if (opts.customerId) q = q.eq("customer_id", opts.customerId);
  if (opts.since) q = q.gte("created_at", opts.since);
  if (opts.limit) q = q.limit(opts.limit);
  return (must(await q) ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
}

/** Creates the customer when customerId is null, reusing an exact name match. */
export async function saveEntry(e: {
  shopId: string;
  customerId: string | null;
  customerName: string;
  kind: Kind;
  amount: number;
  items: Item[];
  transcript: string | null;
  parser: Parser;
}): Promise<{ entryId: string; customer: CustomerBalance }> {
  let customerId = e.customerId;
  if (!customerId) {
    const name = e.customerName.trim();
    const existing = (await getCustomers()).find((c) => c.name.toLowerCase() === name.toLowerCase());
    customerId =
      existing?.id ??
      must(await supabase.from("customers").insert({ shop_id: e.shopId, name }).select("id").single())!.id;
  }
  const row = must(
    await supabase
      .from("entries")
      .insert({
        shop_id: e.shopId,
        customer_id: customerId,
        kind: e.kind,
        amount: e.amount,
        items: e.items,
        transcript: e.transcript,
        parser: e.parser,
      })
      .select("id")
      .single(),
  )!;
  return { entryId: row.id, customer: (await getCustomer(customerId!))! };
}

export async function deleteEntry(id: string) {
  must(await supabase.from("entries").delete().eq("id", id));
}
