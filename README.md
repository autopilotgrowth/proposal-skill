# Proposal Skill & Web System (v3)

A structured AI skill and Next.js rendering system for turning a 1-page sales brief into a single `data/model.json` file that outputs:

1. **An interactive dark-mode proposal page** (`/<slug>`) with an interactive ROI calculator, guarantee slider, and one-click "say yes" email builder.
2. **A live call presentation mode** (`/<slug>/call`, or press `P` on any page) driven by arrow keys or a clicker.
3. **A Letter PDF and 1-page executive summary** (`/<slug>/print` -> Print to PDF in Chrome) for the co-signer who wasn't on the call.
4. **A 1200x630 social/inbox link card** (`/<slug>/card.png`).

Nobody writes custom HTML, CSS, or React per prospect. Every proposal is one JSON file, checked by a deterministic validator before export.

## Repository layout

- `SKILL.md`: The step-by-step agent skill (brief -> copy lock -> `model.json` -> readiness check -> preview -> PDF). Drop this into `.agents/skills/` or Claude/Codex skills.
- `references/v3-screens.md`: Complete schema and design rules for every screen in `data/model.json`.
- `references/copy-playbook.md`: Persuasion structure, editorial tests (Delete Test, Closed-Loop Claim Test, Literal-Action Test), and AI-slop bans.
- `scripts/sync_proposals.py`: Copies `examples/*/data/model.json` and `proposals/*/data/model.json` into `app/content/<slug>/model.json`.
- `scripts/check_proposal.py`: Validates blanks, library IDs, word budgets, pricing math, and copy hygiene.
- `examples/northstar-ops/`: A complete fictional B2B example (`brief.md` + `data/model.json`).
- `app/`: Self-contained Next.js 15 app. Configure your brand in one place: `app/brand.ts`.

## Quickstart

```bash
# 1. Sync example proposal into app/content/
python3 scripts/sync_proposals.py

# 2. Validate the proposal JSON
python3 scripts/check_proposal.py examples/northstar-ops

# 3. Run the web app locally
cd app
npm install
npm run dev
```

Open:
- `http://localhost:3000/northstar-ops` (interactive proposal)
- `http://localhost:3000/northstar-ops/call` (live presentation mode)
- `http://localhost:3000/northstar-ops/print` (print / Letter PDF layout)

## Make it yours (5 minutes)

1. Edit `app/brand.ts` with your company name, domain, sender details, email, booking URL, and signature.
2. Replace `app/public/brand-mark.svg` with your logo mark.
3. Replace the fictional entries in `app/library/proof.json` and `app/library/people.json` with your real case studies and client references.
4. Create `proposals/<client-slug>/brief.md` and `proposals/<client-slug>/data/model.json` following `SKILL.md`, run `python3 scripts/sync_proposals.py` and `python3 scripts/check_proposal.py proposals/<client-slug>`, and deploy `app/` to Vercel or any Node host.
