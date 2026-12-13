# BolKhata

Say "Ramesh ne 250 ka doodh liya, udhaar" and the shop's credit ledger updates. One more tap sends Ramesh a WhatsApp reminder with a UPI pay link.

Live: https://bolkhata-sigma.vercel.app (tap Try Demo, no signup)

Demo video (1:33): https://youtu.be/Grcr_KTneeA

| Home | Confirm | Customers | Pay page |
|---|---|---|---|
| ![Home](public/shots/home.png) | ![Confirm card](public/shots/confirm.png) | ![Customers](public/shots/customers.png) | ![Pay page](public/shots/pay.png) |

## Why

Kirana shops run on udhaar, usually in a paper notebook. Typing each entry into an app is hard with a queue at the counter. BolKhata takes Hindi, Hinglish, Tamil or English speech instead.

## What it does

- Hold the mic, speak one entry, check the card, save. There is a text box for browsers without speech recognition.
- Keeps a balance for each customer and marks anyone who hasn't paid for more than 15 days.
- Opens WhatsApp with the reminder already written. The link goes to a page with the amount, a UPI button and a QR code.
- Reads out the day's totals. Those numbers come from the database, never from the AI.

## How it works

```mermaid
flowchart LR
  A[Phone: Web Speech API] -->|transcript| B[Next.js /api/parse]
  B -->|prompt + customer names| C[Gemini Flash-Lite]
  C -->|JSON, checked with zod| B
  B --> D[Confirm card]
  D -->|owner taps Confirm| E[(Supabase Postgres)]
  E --> F[WhatsApp reminder]
  F --> G[Public pay page: UPI + QR]
```

Each visitor gets a separate shop through Supabase anonymous sign-in, and row level security keeps shops apart. The pay page can read only the shop name, UPI ID and amount due.

## Parser accuracy

50 held-out sentences in Hinglish, Hindi, Tamil and English:

| Parser | Amount | Credit or payment | Customer | All three | Median time |
|---|---|---|---|---|---|
| Gemini 3.5 Flash-Lite | 50/50 | 50/50 | 50/50 | 50/50 | 1039 ms |

These sentences were drafted with Gemini and typed, not recorded in a shop, so expect lower numbers on real speech. The data is in [`eval/`](eval), and `scripts/eval.ts` reruns the test.

## OxCode

OxCode created the project scaffold, reviewed the code for bugs and security problems, ran the checks and made the commits.

## Run it locally

Needs Node 22.15 or newer.

1. Create a Supabase project, turn on anonymous sign-ins and run `supabase/schema.sql` in the SQL editor.
2. Add a `.env.local` file with the variables below.
3. Run `npm install`, then `npm run dev`.

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key |
| `GEMINI_API_KEY` | Gemini API key |
| `PARSER_PROVIDER` | `gemini` (default) or `adaption` |
| `ADAPTION_API_KEY`, `ADAPTION_MODEL_ID` | Only for `adaption` |

Tests: `node --test src/lib/hisaab.test.ts`
