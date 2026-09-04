# CPA Service Estimation SPA — Plan

_Last updated: 2026-09-04_

## Overview
A single-page quiz app that helps a CPA's prospective clients estimate the cost
of tax prep services based on the forms/documents they need. Pricing rules are
sourced from `resources/Price Calc.xlsx` (the "Web" sheet is the authoritative
rule set; "Sheet1" contains historical client data useful for validating the
formula against real-world charges).

## Decisions Made So Far
- **Pricing engine storage**: JSON config file (not a backend/DB) for v1.
  - Rules are still evolving/unclear, so a flat file is faster to iterate on,
    diffable in git, and requires no hosting/admin UI.
  - Calculation logic will be written as a pure function driven by the JSON
    rules, so the JSON can later be swapped for an API/DB-backed source
    without touching the calculator itself.
  - Revisit backend+DB if: the CPA needs to self-edit prices via a web UI,
    we need price-change audit history/versioning per tax year, or rules
    need to vary per user/session.
- **Tech stack**: Client-only app using the user's standard frontend stack
  (from prior preferences): **TypeScript, React, Vite, MUI (components),
  Vitest (testing), Redux (state management)**. No backend/server needed —
  no Express/PostgreSQL/Docker/Prisma — since pricing rules live in a static
  JSON file and all logic runs client-side. Single `client/` directory
  (no need for the top-level dual client+server package.json setup).
- **Number of Dependents**: Collected in the quiz (for context/summary
  display) but does **not** affect price yet. The pricing engine must make it
  trivial to add a price rule for dependents (or any other question) later —
  e.g. a new entry in the JSON rules file plus a small mapping in the
  calculator, no structural rework.
- **Ambiguous pricing notes (4797 / 8867 Due Diligence)**: Implemented
  literally — no auto-linking/derived logic for now. 8867 Due Diligence stays
  a standalone manual toggle at $25; Form 4797 is not auto-added when Sch D is
  selected. Flagged as an open question to revisit with the CPA client (see
  below). Pricing engine must support adding conditional/derived rules (e.g.
  "add form X automatically when form Y is selected") without major rework.
- **Estimate display**: Show a **price range** on the results screen (e.g.
  calculated total as the low end, +30-40% as the high end), reflecting that
  historical data shows real charges often exceed the naive calculated value.
- **Branding/style**: Clean, professional, minimal — generic CPA firm styling
  (blues/greens color palette, simple sans-serif typography).
- **State management**: Use **Redux Toolkit (RTK)** with a single `quizSlice`
  holding quiz answers (filing status, dependents, all form
  selections/counts) and current step. The live price estimate is **derived**
  via a memoized selector (RTK's bundled `reselect`), not stored as separate
  state, so it's always in sync with answers.
- **Save/resume progress**: Persist quiz answers + current step to
  **`localStorage`** (not sessionStorage or cookies) so a user can close the
  tab/browser and resume later without losing progress. Rationale:
  - `localStorage` survives tab close and browser restart, which better
    matches "resume a quiz later" than `sessionStorage` (cleared on tab
    close).
  - Cookies are unnecessary — no server to send them to, and they add size
    overhead to (nonexistent) network requests for no benefit here.
  - Implementation: a small RTK middleware (or a `subscribe` call on the
    store) writes relevant slice state to `localStorage` on change, and the
    store is rehydrated from `localStorage` on load (guarded by a version
    key so future rule/schema changes can safely discard stale saved state).
  - Add a "Start Over" control to explicitly clear saved progress.
- **Email My Estimate (final step)**: A new capability to email the
  estimate to the client at the end of the quiz. This requires a small
  departure from the "client-only, no backend" architecture, since sending
  real email securely needs either a backend/serverless function or a
  client-safe email widget. Decisions:
  - **Sending approach**: A small **serverless function** (e.g.
    `/api/send-estimate`) that receives the estimate + client email from the
    browser and sends the email server-side, keeping API keys out of the
    client bundle. (Considered but rejected: EmailJS — fully client-only but
    exposes a public key and has lower email volume/deliverability;
    full Express backend — unnecessary overhead just for email.)
  - **Email delivery service**: **Resend** (recommended) — simple API,
    generous free tier, good deliverability. Requires a Resend account +
    API key stored as a server-side environment variable (never in client
    code).
  - **Hosting**: **Vercel** (recommended) — hosts the static React app and
    the serverless function together with a single deploy; easy to swap
    later if a different host is preferred.
  - **Lead capture**: The CPA's own email is **BCC'd on every estimate
    sent**, so every request automatically becomes a lead notification —
    no extra work required on the CPA's part.
  - **New UI**: A final "Email My Estimate" form (client email required,
    name optional, brief consent line) on/after the Results screen, with
    inline success/error feedback and a fallback (call/email directly) if
    sending fails.
  - **State**: Client email/name and a `sendStatus` (idle/sending/sent/error)
    tracked in Redux (either extending `quizSlice` or a small new slice).
  - **Email content**: Reuses the same breakdown already shown on-screen
    (range, itemized line items, disclaimer, CTA/contact info).
  - **Status**: Planned, not yet implemented.

## Open Questions (for the CPA client, non-blocking — implement literally for now)
1. Should Form 4797 be automatically added/priced when Sch D (asset sales) is
   selected, per the spreadsheet comment tying them together? (Still open —
   not yet implemented as a derived rule.)
2. ~~Should Form 8867 (Due Diligence) be automatically added when Sch A or
   Sch C is selected...~~ **Resolved (implemented)**: Form 8867 is now
   auto-added via a derived rule when the Education Credit (8863) or
   Dependent Care Credit (2441) is claimed, or filing status is Head of
   Household — based on real IRS due-diligence requirements and confirmed by
   patterns in `Sheet1`. Clients can still manually select 8867 themselves;
   the auto-add only fires if they haven't.
3. Should "Number of Dependents" ever factor into price directly (still no,
   as of this writing)? Note: dependents now indirectly *unlocks* the
   Dependent Care Credit question (2441), but the dependents count itself
   still has no direct price impact.

## Pricing Rules Extracted from `Price Calc.xlsx` ("Web" sheet)

### Base fee by filing status
| Filing Status | Base Fee |
|---|---|
| Single | $135 |
| Head of Household (HOH) | $125 |
| Married Filing Separately (MFS) | $140 |
| Married Filing Jointly (MFJ) | $145 |
| Widow(er) | $135 |

### W-2s
- First W-2 free (Single/HOH/MFS); first **two** free for MFJ/Widow(er).
- $10 for each additional W-2 beyond the free allotment.
- **Updated (see "Shared Free Allotments" below):** this free allotment is
  now shared/pooled with 1099-R and Social Security items, with the
  highest-value item(s) freed first — not exclusively W-2s.

### Per-form / per-document add-ons
| Form / Item | Price | Pricing type |
|---|---|---|
| W-2G | $10 | flat |
| 1099-INT | $5 | flat |
| 1099-DIV | $5 | flat |
| Composite 1099 (Brokerage Investment Account) | $25 | flat |
| 1099-C (Cancellation of Debt) | $5 | flat |
| 1099-G (Unemployment Compensation) | $5 | flat |
| 1099-R (Retirement Distribution) | $5 | flat |
| Social Security / RRTA | $5 | flat |
| Sch A — Itemized Deductions | $40 | flat |
| Sch C — Self-employed business (bookkeeping not included) | $50 | flat |
| 8829 — Home Office | $20 | flat |
| Sch D — Asset sales outside brokerage account (land, house, etc.) | $15 | flat |
| Sch E — Royalties | $10 first, $5 each after | tiered |
| Sch E — Real Estate Rentals | $25 | flat |
| Sch E — K-1 | $40 | flat |
| Sch F — Farming (not a hobby) | $50 | flat |
| Depreciating assets (Business/Rental/Farm) | $15 first, $5 each after | tiered |
| 1098-E — Student Loan Interest | $10 | flat |
| 1116 — Foreign Tax Credit | $10 | flat |
| 2441 — Children/Dependent Care | $15 | flat |
| 4136 — Credit for Federal Tax Paid on Fuels | $15 | flat |
| 4952 — Investment Interest Expense | $5 | flat |
| 5695 — Residential Energy Credit | $30 | flat |
| 8863 — Education Credit | $25 | flat |
| 8867 — Due Diligence | $25 | flat |
| 8889 — Health Savings Account | $10 | flat |
| 8959 — Additional Medicare Tax | $5 | flat |
| 8960 — Net Investment Income Tax | $5 | flat |
| Quarterly Estimated Payments | $10 | flat |
| Retired Minister Housing Exclusion | $25 | flat |

### Flat add-ons
| Item | Price |
|---|---|
| State Return | $125 |
| Rush Fee | $50 |

### Unresolved notes from spreadsheet comments
- Form 4797 mentioned in a comment near Sch D — possible additional form tied
  to asset sales; needs clarification.
- 8867 Due Diligence comment appears near Sch A/Sch C — possible automatic
  pairing; needs clarification.

## Proposed JSON Rules Structure
Designed so every question maps to a rule entry, and adding pricing to a
currently-unpriced field (e.g. dependents) or a conditional/derived rule
(e.g. "auto-add form X when form Y selected") is a config addition, not a
code rewrite.
```json
{
  "baseFees": { "single": 135, "hoh": 125, "mfs": 140, "mfj": 145, "widow": 135 },
  "w2": { "additionalPrice": 10 },
  "sharedFreeAllotments": [
    { "id": "incomeDocsFree", "freeCount": { "default": 1, "mfj": 2, "widow": 2 },
      "members": [ { "kind": "w2" }, { "formId": "1099r" }, { "formId": "ssa" } ] }
  ],
  "forms": [
    { "id": "1099int", "label": "1099-INT", "price": 5, "pricingType": "flat" },
    { "id": "schE_royalties", "label": "Sch E Royalties", "pricingType": "tiered", "firstPrice": 10, "additionalPrice": 5 }
  ],
  "flatAddons": { "stateReturn": 125, "rushFee": 50 },
  "unpricedFields": [
    { "id": "dependents", "label": "Number of Dependents", "note": "Collected for context only; no price impact yet." }
  ],
  "derivedRules": []
}
```
- `unpricedFields`: fields collected in the quiz that currently have no price
  impact (e.g. dependents) — adding a price later means moving/adding an
  entry to `forms`/a new priced-field list, not touching the calculator code.
- `derivedRules`: conditional logic (e.g. Form 8867 auto-added alongside
  certain credits) — see "Conditional Questions & Category Gating" below
  for the implemented condition language.

## Shared Free Allotments (Implemented)
The original rule ("first W-2 free, first two for MFJ/Widow(er)") has been
generalized into a **shared free allotment**: a pool of free "slots" split
across several item types rather than dedicated to one. This was requested
specifically to make the MFJ rule "up to two free, preferring the most
expensive item across W-2s, 1099-Rs, and Social Security" — and applied
consistently for all filing statuses so the mechanism is uniform.

- `rules.json` → `sharedFreeAllotments[]`: each entry has a `freeCount` map
  (by filing status, with a `default`) and a `members` list identifying
  which item types participate (`{ "kind": "w2" }` for the special W-2
  count field, or `{ "formId": "..." }` for any flat-priced form).
- Implemented allotment `incomeDocsFree`: `freeCount = { default: 1, mfj: 2,
  widow: 2 }`, members = W-2 ($10/unit), 1099-R ($5/unit), Social Security
  ($5/unit).
- **Algorithm** (`computeSharedFreeUnits` in `calculator.ts`): expand every
  member's count into individual units tagged with that member's unit
  price (derived from the existing `w2.additionalPrice`/form `price` — no
  duplicated pricing data), sort all units across the pool descending by
  price, and mark the top `freeCount` units free. This guarantees the
  client's free slots always go to their highest-value items, regardless
  of which document types they actually have.
- Pricing (`calculateEstimate`) subtracts each member's free-unit count
  from its raw count before pricing, for both the special W-2 line and any
  form in `rules.forms` that appears as a pool member.
- **Behavior change flagged for the CPA client:** because the pool now
  includes 1099-R/Social Security (not just W-2), *all* filing statuses
  (not only MFJ/Widow(er)) can now get their one free slot applied to a
  1099-R or Social Security item instead of a W-2, if that's the client's
  higher-value item. Previously only W-2s were ever free. Documented in
  `PRICING-GUIDE.md` §6 as an open item in case the CPA wants this
  restricted to MFJ/Widow(er) only.
- Adding a form to the shared pool, or changing free counts, is a
  `rules.json`-only change — no calculator code changes needed.
- Tests: `calculator.test.ts` → "shared free allotment (W-2s, 1099-R,
  Social Security)" describe block (4 tests) covering MFJ with/without
  W-2s and single-filer tie-breaking behavior.

## Conditional Questions & Category Gating (Implemented)
To support questions that only appear once "unlocked" by other answers, and
whole categories that can be skipped entirely, the rules schema was extended
with a small, reusable condition language:

```json
{
  "categories": [
    {
      "id": "businessRental",
      "label": "Business, Rental & Farm",
      "gateQuestion": {
        "id": "hasBusinessIncome",
        "label": "Do you have self-employment, rental, or farm income?"
      }
    }
  ],
  "forms": [
    {
      "id": "form8829",
      "label": "8829 (Home Office)",
      "category": "businessRental",
      "pricingType": "flat",
      "price": 20,
      "visibleWhen": { "any": [
        { "formId": "schC", "minCount": 1 },
        { "formId": "schF", "minCount": 1 }
      ] }
    },
    {
      "id": "form2441",
      "label": "2441 (Child/Dependent Care Credit)",
      "category": "deductionsCredits",
      "pricingType": "flat",
      "price": 15,
      "visibleWhen": { "dependents": { "min": 1 } }
    }
  ],
  "derivedRules": [
    {
      "id": "dueDiligenceRequired",
      "when": { "any": [
        { "formId": "form8863", "minCount": 1 },
        { "formId": "form2441", "minCount": 1 },
        { "filingStatus": ["hoh"] }
      ] },
      "addFormId": "form8867"
    }
  ]
}
```

**Condition types supported** (leaf conditions, combinable via `any`/`all`):
- `{ "formId": "...", "minCount": n }` — another form's quantity is at least `n`
- `{ "filingStatus": ["hoh", ...] }` — filing status is one of the listed values
- `{ "dependents": { "min": n } }` — dependents count is at least `n`

**How it's used, in two places, sharing one evaluator (`isConditionMet` in
`calculator.ts`):**
- **UI visibility**: `CategoryStep` only renders a category's gate switch
  (if any) and, once unlocked, only the form fields whose `visibleWhen`
  condition (if any) currently evaluates true.
- **Pricing**: `calculateEstimate` skips pricing any form that isn't
  currently visible (category not unlocked, or its own `visibleWhen` not
  met) — even if a stale count exists from a prior answer. This keeps
  pricing and visibility permanently in sync without extra cleanup logic.
- **Auto-add (`derivedRules`)**: after normal pricing, each derived rule is
  checked; if its condition is met **and** the client hasn't already
  manually selected that form, its price is added once, labeled
  `"(auto-added)"` in the breakdown, to avoid double-charging.

**Implemented examples** (see rules.json):
1. **8829 Home Office** — hidden until Schedule C or Schedule F is selected
   (matches real invoices in `Sheet1` where Home Office only ever appears
   alongside a business schedule).
2. **Depreciating Assets** — hidden until Schedule C, Schedule E Rentals, or
   Schedule F is selected (same rationale, confirmed by paired columns in
   `Sheet1`).
3. **2441 Dependent/Child Care Credit** — hidden until at least one
   dependent is entered (a hard IRS eligibility requirement).
4. **Form 8867 Due Diligence — auto-add** — automatically included (not
   just shown) when the Education Credit or Dependent Care Credit is
   claimed, or filing status is Head of Household — this resolves the
   previously-open question about the 8867/credit spreadsheet comment.
5. **Category gate: "Business, Rental & Farm"** — the entire category is
   hidden behind a single "Do you have self-employment, rental, or farm
   income?" toggle, so W-2-only clients skip 7 irrelevant fields entirely.

## Estimate Display
Results screen shows a **range**, not a single number: calculated total as
the low end, and calculated total + 30-40% buffer as the high end (based on
historical deviation observed in `Sheet1`). Include a disclaimer that this is
an estimate only and final pricing is set by the CPA.

## Architecture Plan
1. **Quiz flow**: Step 1 — filing status + dependents; Steps 2-N — grouped
   yes/no or count questions (Income docs, Deductions/Credits,
   Business/Rental, Other), with a live-updating running estimate.
2. **Results screen**: estimated fee shown as a range (see Estimate Display
   section), itemized breakdown, disclaimer that this is an estimate only,
   and a CTA to contact the CPA.
3. **Pricing engine**: pure function(s) consuming the JSON rules file,
   independent of UI framework, easily unit-testable.
4. **Validation**: spot-check calculated estimates against real rows from
   `Sheet1` (which include actual "Calculated" charge columns) to sanity
   check the formula before considering it done.
5. **State management**: RTK `quizSlice` (answers + step) with selectors for
   derived pricing; RTK middleware/subscribe syncs slice state to
   `localStorage` for save/resume, with a schema version guard and a
   "Start Over" action to clear saved state.

## Nice-to-haves (not yet committed)
- Progress bar through quiz steps
- Mobile-responsive layout
- Print/email the estimate
- Firm branding/logo placeholder

## Status
- [x] Extract and document pricing rules from spreadsheet
- [x] Decide on JSON-file-based pricing engine
- [x] Decide tech stack (React + Vite + TS + MUI + Vitest + Redux, client-only)
- [x] Resolve open questions (dependents collected but unpriced; ambiguous
      4797/8867 notes implemented literally and flagged for CPA follow-up;
      branding = clean/professional blues-greens; estimate shown as a range)
- [x] Decide state management approach (RTK single slice + selectors) and
      save/resume persistence approach (localStorage)
- [x] Build pricing engine + JSON rules file (`client/src/pricing/`)
- [x] Build quiz UI (`client/src/App.tsx` + `client/src/components/`)
- [x] Build save/resume (localStorage persistence + "Start Over")
- [x] Validate pricing engine with unit tests (9 tests) incl. a sanity check
      against a real Sheet1 example (Adams, Carla)
- [x] App smoke tests (2 tests) covering full quiz navigation to results
- [x] Typecheck (`tsc -b`) and production build (`vite build`) both pass
- [x] Plan "Email My Estimate" final step (see Decisions above) — approach:
      serverless function + Resend + Vercel, CPA BCC'd for lead capture
- [ ] Implement "Email My Estimate" (serverless function, email templates,
      UI form + Redux state, tests)
- [x] Design & implement conditional questions (`visibleWhen`) and
      category-level gating (`gateQuestion`) — see "Conditional Questions &
      Category Gating" section above. Resolved the Form 8867 open question
      as an auto-add `derivedRule`. Rules schema bumped to `version: 2`
      (discards incompatible saved localStorage progress automatically).
- [x] Added 9 new unit tests covering gating, visibility, and the Form 8867
      auto-add/no-double-charge behavior (20 tests total, all passing)
- [x] Generalized the W-2 free allotment into a shared pool across W-2s,
      1099-R, and Social Security, freeing the highest-value item(s) first
      (MFJ/Widow(er): 2 free; all others: 1 free) — see "Shared Free
      Allotments" section above. Added 4 more unit tests (24 tests total,
      all passing). Flagged as a behavior change for other filing statuses
      in `PRICING-GUIDE.md`.

## Implementation Notes
- Project lives in `client/` (Vite + React + TypeScript + MUI + Redux
  Toolkit + Vitest), no backend (until the email feature adds one small
  serverless function).
- Key files:
  - `src/pricing/rules.json` — editable pricing rules (source of truth)
  - `src/pricing/types.ts` — shared TypeScript types
  - `src/pricing/calculator.ts` — pure `calculateEstimate()` function, plus
    `isConditionMet()`, `isCategoryUnlocked()`, and `isFormVisible()` — the
    shared visibility/condition helpers used by both pricing and the UI
  - `src/pricing/calculator.test.ts` — unit tests for pricing logic,
    including gating/visibility/derived-rule auto-add cases
  - `src/store/quizSlice.ts` — RTK slice (answers + step)
  - `src/store/selectors.ts` — memoized `selectEstimate` selector
  - `src/store/persistence.ts` + `src/store/store.ts` — localStorage
    save/resume via a store subscriber, versioned against `rules.json`
  - `src/components/` — `FilingStatusStep`, `CategoryStep`, `AddonsStep`,
    `ResultsScreen`, `ProgressBar`
  - `src/test/App.test.tsx` — integration smoke test of the full quiz flow
- Commands (from `client/`): `npm run dev`, `npm run build`, `npm test`
- MUI v9 API notes: `TextField` uses `slotProps={{ htmlInput: {...} }}`
  instead of the deprecated `inputProps`; `Stack`/`Grid` no longer accept
  `justifyContent`/`direction="column"` directly — use `sx` or `Stack` for
  vertical layouts instead.
