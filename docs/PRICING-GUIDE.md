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

2. **W-2s** — the first W-2 is included in the base fee for free (the first
   *two* are free for Married Filing Jointly or Widow(er)). Every W-2 after
   that adds **$10 each**.

3. **Forms & Documents** — each additional form or document type the client
   needs adds its own charge. Most are a flat amount per document (e.g. a
   1099-INT adds $5 each). A few — like W-2s, Schedule E Royalties, and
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

## 3. Where the prices "live" and how to change them

All of the prices above are stored in a single, plain settings file (think
of it like a price list spreadsheet, but read by the app instead of a
person). This was an intentional choice so that:

- **Prices can be changed without touching any of the app's code.**
- Every price change is small and isolated — changing the Schedule C price
  doesn't risk breaking anything else in the tool.
- We (or you, with a little guidance) can update a number in this file,
  and the entire app instantly reflects the new price everywhere it's used.

**What this means for you:** if you want to raise the Schedule C price from
$50 to $60, that's a one-line change in that settings file — not a
software project. Bigger changes (like adding a brand-new form type, or
changing how the range/multiplier works) are a bit more involved but still
straightforward, since the file is organized by category (Income
Documents, Deductions & Credits, Business/Rental/Farm, Other).

---

## 4. What's intentionally simple for now (and open questions for you)

To keep the first version clear and easy to reason about, a few things
were deliberately kept simple, flagged here for your input:

1. **Number of Dependents** is asked and shown to the client, but currently
   has **no effect on price**. If you'd like dependents to affect pricing,
   let us know the rule (e.g. "+$X per dependent after the 2nd") and we can
   add it just as easily as any other line item.
2. **Form 4797** and **Form 8867 (Due Diligence)** had some handwritten
   notes in your original spreadsheet suggesting they might be tied to
   other forms (e.g., 8867 tied to Schedule A/C). For now, the tool treats
   every form as independent — nothing is automatically added on the
   client's behalf. Let us know if certain forms should automatically
   trigger others, and what the rule should be.
3. The **30–40% range buffer** is currently a flat percentage applied to
   every estimate. If you'd prefer a different range (or no range at all,
   just a single number), that's a quick adjustment.

---

## 5. How to request a change

Just tell us in plain language what should change — for example:
- "Raise the flat fee for a Rush Fee to $75."
- "Add a new $30 charge for [some new form]."
- "Make the estimate range narrower/wider."
- "Add pricing for dependents: $X for each one over 2."

We'll translate that into the settings file, and the fee estimator will use
the new numbers immediately.
