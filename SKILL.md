---
name: building-b2b-proposals
description: >
  Turn a 1-page discovery brief into a single structured proposal file (proposals/<slug>/data/model.json)
  that renders as an interactive web page, live presenter deck, Letter PDF, and 1-page executive summary.
---

# Building B2B Proposals (v3)

Every proposal is built from one data file (`proposals/<slug>/data/model.json`) rendered by the shared Next.js app in `app/`. Never build one-off HTML templates or slide decks from scratch per prospect.

Read `references/v3-screens.md` for every JSON key and `references/copy-playbook.md` for the persuasion and editing rules before drafting.

## Workflow

### Step 1 · Write the 1-page brief (`proposals/<slug>/brief.md`)

Do not touch `model.json` until you finish a 1-page brief grounded in the actual call transcript and live research:

| Section | What it needs |
|---|---|
| **Prospect** | What they sell, customer ACV/LTV, sales cycle, what they run today and what broke, onboarding capacity, and buyer readiness (decision authority, budget, timing). |
| **What they said** | 4 to 8 verbatim lines from the discovery call with timestamps. |
| **Who decides** | Everyone who will read the proposal, marking anyone who missed the call. Write the cover and 1-page summary for the person who wasn't in the room. |
| **Peers** | 3 to 5 competitors selling to the same buyer: offer, pricing, and visible paid/outbound channels (checked live). |
| **Thesis** | Primary acquisition motion, supporting channel, and what you are intentionally leaving out and why. |
| **First targets** | 6 real target accounts across their buyer segments, each checked on its own live website (real name, city, decision maker, and 1-line reason <= 16 words). |
| **Proof** | 1 lead case study and 2 supporting results from `app/library/proof.json` closest to how this buyer sells. |
| **Offer** | Per option: upfront fee, deliverable/outcome floor, ongoing monthly rate and light upkeep rate (no silent auto-renewal), what the smaller option excludes, guarantee terms, and qualification rules. |
| **Don't say** | Anything that would embarrass your champion when forwarded internally, or private sourcing methods. |

### Step 2 · Write prose first, then map into `data/model.json`

Draft the argument in plain English before filling JSON fields so copy never compresses into choppy brochure fragments. Then map each section into `proposals/<slug>/data/model.json` using `examples/northstar-ops/data/model.json` as your structural template:

- **Sell a system they own, with outcomes as the safety net.** Use `system` (4 steps, showing where commodity vendors stop), `stack` (each deliverable, start day, and whether they keep it), `journey.report` (closing the loop from signed deals back to targeting), and `offer.counts` (explicit qualification rules).
- **Math before price.** Place `numbers` (interactive ROI calculator anchored on the prospect's own confirmed economics) right before `offer`.
- **Two options beat three.** Recommend one option explicitly and tie the recommendation directly to something they said on the call.
- **Six calm answers at the back (`questions`).** Answer the standard executive objections (flat fee vs rev share, sprint length vs short test, AI vs human execution, miss/renewal terms, account safety, client time required) cleanly for forwarded readers.

### Step 3 · Run deterministic checks and editorial tests

```bash
python3 scripts/sync_proposals.py
python3 scripts/check_proposal.py proposals/<slug>
```

Before showing the proposal to a buyer, run all three editorial tests from `references/copy-playbook.md`:
1. **Delete Test:** Cut every sentence, label, or subhead whose removal changes zero facts, proof points, objection answers, or next steps.
2. **Closed-Loop Claim Test:** Never drop a teaser count ("9 parts built, 8 stay yours") without naming what stays and what doesn't right beside it.
3. **Literal-Action Test:** Every CTA describes what the buyer literally does on that medium (web click vs filled blank on paper).

### Step 4 · Inspect on laptop, phone, and print

Start `app/` (`npm run dev`), then inspect:
- `/<slug>` at desktop (~1440px) and phone (~390px) widths.
- `/<slug>/call` in presenter mode using arrow keys.
- `/<slug>/print` printed to Letter PDF (keep each printed page under ~250 words and verify page 2 works as a standalone 1-page executive summary).

## House ban list (cut before shipping)

- No pills, chips, or category badges above headlines.
- No chapter numbers or ALL-CAPS eyebrow labels above headings.
- No em dashes (`—`) or en dashes (`–`), no `"not X, but Y"` contrasts, no `"zero + [noun]"` clichés (`zero fluff`, `zero risk`).
- No ops-bro buzzwords (`crisp`, `flagship`, `cockpit`, `North Star`, `high-conviction`, `pre-screened`).
- No `"Prepared for"` banner bars, `"Confidential"` watermarks, or meta-commentary about how the proposal was researched or generated.
- Never disclose proprietary lead-sourcing databases or internal scraping workflows on client-facing pages.
