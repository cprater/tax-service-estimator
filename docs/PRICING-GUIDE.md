# How the Fee Estimator Works — A Guide for [CPA Client]

_This document explains, in plain language, how the online fee estimator
calculates a price and how you can update it going forward. No technical
background needed._

---

## 1. What the tool does

Your clients answer a short series of questions (filing status, which tax
forms/documents apply to them, etc.). As they answer, the tool adds up a
price behind the scenes and shows them an **estimated price range** at the
end — not an exact quote, just a helpful ballpark so they know what to
expect before they come in.

---

## 2. How the price is built up

Think of the total price as a receipt with several line items added together:

1. **Base Fee** — a starting price based on filing status:

   | Filing Status | Base Fee |
   |---|---|
   | Single | $135 |
   | Head of Household | $125 |
   | Married Filing Separately | $140 |
   | Married Filing Jointly | $145 |
   | Widow(er) | $135 |

2. **Free income documents** — clients get 1 free "slot" (2 for Married
   Filing Jointly or Widow(er)) applied automatically across their W-2s,
   1099-Rs (retirement distributions), and Social Security statements —
   whichever combination they actually have. The tool always applies the
   free slot(s) to their **most expensive** item first, so the client gets
   the maximum benefit regardless of which document types they bring in.
   For example, a W-2 is normally $10 while a 1099-R is $5 — if a client has
   one of each, the free slot is applied to the W-2, not the 1099-R, saving
   them the most money. Every document beyond the free slot(s) is billed at
   its normal price ($10 for W-2s, $5 for 1099-R/Social Security).

3. **Forms & Documents** — each additional form or document type the client
   needs adds its own charge. Most are a flat amount per document (e.g. a
   1099-INT adds $5 each). A few — like Schedule E Royalties and
   Depreciating Assets — use "tiered" pricing where the *first one* costs
   more than each *additional one* (e.g. the first depreciating asset is $15,
   each one after that is $5). This mirrors how you've historically priced
   these items.

4. **Add-ons** — flat extra charges that apply regardless of forms:
   - State Tax Return: **+$125**
   - Rush Fee: **+$50**

5. **The Range** — because your actual invoices have historically run
   somewhat higher than a strict calculation (roughly 30–40% in the
   historical data we reviewed), the tool shows clients a **range**: the
   calculated total on the low end, and that total plus ~35% on the high
   end. This sets realistic expectations rather than promising an exact
   number.

**Example:** A single filer with 1 W-2, 2 1099-INTs, and a Schedule A would
see: $135 (base) + $0 (1st W-2 free) + $10 (2 × $5 for 1099-INTs) + $40
(Schedule A) = **$185 calculated**, shown to the client as a range of
roughly **$185–$250**.

---

## 3. Questions that only appear when they're relevant

To keep the quiz short and not overwhelm clients with irrelevant questions,
some questions are now **hidden until they apply**:

- **"Do you have self-employment, rental, or farm income?"** — Clients who
  answer "no" skip the entire Business/Rental/Farm section (7 questions)
  entirely. Most W-2-only clients never see these fields at all.
- **8829 Home Office** only appears once a client indicates they have a
  Schedule C (self-employed business) or Schedule F (farm) — it never
  makes sense as a standalone question, and this matches how these have
  always appeared together on your actual invoices.
- **Depreciating Assets** only appears once a client has a business,
  rental, or farm schedule — same reasoning as above.
- **2441 Child/Dependent Care Credit** only appears if the client has told
  us they have at least one dependent — you can't claim this credit
  without one.

This means the quiz automatically adapts to each client — a simple W-2
filer sees a short, quick quiz, while someone with a business sees the
extra relevant questions.

---

## 4. Charges that get added automatically

One item is now added to the estimate **automatically**, without the client
needing to select it themselves:

- **Form 8867 (Due Diligence, $25)** is automatically included whenever a
  client claims the Education Credit, the Dependent/Child Care Credit, or
  files as Head of Household. This mirrors an actual IRS requirement (you're
  required to file this form with the IRS when claiming these credits) and
  matches patterns we saw in your historical invoices. If a client happens
  to select it themselves too, they're only charged for it once — no
  double-billing.

---

## 5. Where the prices "live" and how to change them

All of the prices above are stored in a single, plain settings file (think
of it like a price list spreadsheet, but read by the app instead of a
person). This was an intentional choice so that:

- **Prices can be changed without touching any of the app's code.**
- Every price change is small and isolated — changing the Schedule C price
  doesn't risk breaking anything else in the tool.
- We (or you, with a little guidance) can update a number in this file,
  and the entire app instantly reflects the new price everywhere it's used.
- The same is true for the "hidden until relevant" questions and the
  automatic Form 8867 charge above — each is just a small rule in that
  settings file, so adding more of these in the future (e.g. "only show
  the Foreign Tax Credit question if a brokerage 1099 was entered") is a
  quick settings change, not a new development project.

**What this means for you:** if you want to raise the Schedule C price from
$50 to $60, that's a one-line change in that settings file — not a
software project. Bigger changes (like adding a brand-new form type, or
changing how the range/multiplier works) are a bit more involved but still
straightforward, since the file is organized by category (Income
Documents, Deductions & Credits, Business/Rental/Farm, Other).

---

## 6. What's intentionally simple for now (and open questions for you)

To keep the first version clear and easy to reason about, a few things
were deliberately kept simple, flagged here for your input:

1. **Number of Dependents** is asked and shown to the client, and now
   controls whether the Dependent Care Credit question appears — but the
   number itself still has **no direct effect on price**. If you'd like
   dependents to affect pricing directly, let us know the rule (e.g. "+$X
   per dependent after the 2nd") and we can add it just as easily as any
   other line item.
2. **Form 4797** had a handwritten note in your original spreadsheet
   suggesting it might be tied to Schedule D (asset sales). This one is
   still unresolved — for now, the tool doesn't add it automatically. Let
   us know if it should be, and under what condition.
3. The **30–40% range buffer** is currently a flat percentage applied to
   every estimate. If you'd prefer a different range (or no range at all,
   just a single number), that's a quick adjustment.
4. **The free-slot rule (item #2 above) applies to every filing status,
   not just MFJ/Widow(er).** Single, Head of Household, and Married Filing
   Separately clients get 1 free slot too (previously this free slot only
   ever applied to a W-2; now it can apply to a 1099-R or Social Security
   statement instead, if the client has no W-2 or a cheaper W-2 situation).
   This was a deliberate generalization of the existing rule so the "most
   valuable item free" logic is consistent for everyone. Let us know if
   you'd prefer the free slot restricted to W-2s only for non-MFJ filers.

---

## 7. How to request a change

Just tell us in plain language what should change — for example:
- "Raise the flat fee for a Rush Fee to $75."
- "Add a new $30 charge for [some new form]."
- "Make the estimate range narrower/wider."
- "Add pricing for dependents: $X for each one over 2."
- "Only show [question] if [some other answer] is selected."
- "Automatically add [form] whenever [some other form/credit] is selected."

We'll translate that into the settings file, and the fee estimator will use
the new numbers immediately.
