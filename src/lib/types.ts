import { z } from "zod";

export const Item = z.object({
  name: z.string(),
  qty: z.number().nullable(),
  unit: z.string().nullable(),
});

/** What /api/parse returns on success (plus `parser`). */
export const ParsedEntry = z.object({
  customer_name: z.string(),
  matched_customer_id: z.string().nullable(),
  kind: z.enum(["credit", "payment"]),
  amount: z.number().positive(),
  items: z.array(Item),
  confidence: z.number().min(0).max(1),
});

/** Body of POST /api/parse. Bounded because the route is public. */
export const ParseRequest = z.object({
  transcript: z.string().trim().min(1).max(500),
  customers: z
    .array(z.object({ id: z.string().max(64), name: z.string().max(80) }))
    .max(300),
});

export type Item = z.infer<typeof Item>;
export type ParsedEntry = z.infer<typeof ParsedEntry>;
export type Parser = "gemini" | "adaption" | "manual";
export type ParseResponse = ParsedEntry & { parser: Parser };
export type Kind = ParsedEntry["kind"];

export type Shop = {
  id: string;
  name: string;
  upi_id: string | null;
  language: string; // hi-IN | en-IN | ta-IN
};

export type CustomerBalance = {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  aliases: string[];
  balance: number;
  last_payment_at: string | null;
  first_credit_at: string | null;
};

export type Entry = {
  id: string;
  customer_id: string;
  kind: Kind;
  amount: number;
  items: Item[];
  transcript: string | null;
  created_at: string;
};
