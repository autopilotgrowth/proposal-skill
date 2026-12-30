# v3 Proposal Schema & Screen Reference

A proposal is one file: `proposals/<slug>/data/model.json`. Each top-level key renders one screen. Delete an optional key and its screen disappears cleanly from the web page, call view, and printed PDF.

Two visual primitives unify the entire design:
- **Keys (`stack` + `hero` + `offer`):** Filled when the client keeps that part after the launch; outlined when it runs only while you manage it; empty when a smaller option leaves it out.
- **Lit tiles:** Real proof units (booked calls, signed deals, weekly report rows, and guarantee refund math).

## Screen order

| Screen | Key | Job |
|---|---|---|
| Cover | `hero` | What they will own and what it brings them (<= 14 words), 3 KPIs (speed, parts count, guarantee), and the visual system map. |
| Plan summary | *(auto-generated)* | 1-minute overview for the co-signer who missed the call, with a share button. Set `"glance": false` to hide. |
| What you asked for | `asks` | Up to 4 verbatim call quotes on the left, paired with what the plan does on the right (`*stars*` bold the lead phrase). |
| The system | `system` | End-to-end 4-step operating loop, highlighting the single step commodity lead-gen vendors stop at. |
| Results | `proof` | 1 lead case study + up to 2 supporting case studies pulled by ID from `app/library/proof.json`. |
| Market sizing | `market` | Buyer segments with verified counts and 1 pain line per segment (optional US state map via `states: ["TX", "CA"]`). |
| Example accounts | `targets` | 3 to 6 real target accounts verified on their own websites, with decision maker and 1-line fit note (<= 16 words). |
| Competitor gap | `gap` | Channel presence matrix showing where competitors advertise vs where your plan puts the buyer. |
| Walkthrough | `journey` | End-to-end story of one target account: sample outreach email, reply thread, qualification rules, calendar invite, CRM sync, and weekly feedback report. |
| LinkedIn team | `bench` | Optional screen showing dedicated outreach profiles beside the founder's single profile. Omit if LinkedIn isn't part of the plan. |
| ROI calculator | `numbers` | Interactive payback model pre-loaded with the prospect's confirmed ACV, gross margin, and close rate. |
| Every part | `stack` | Every deliverable grouped by `system` step, showing start timing, ownership (`keep: true/false`), and optional salary comparison (`hires` from `app/library/costs.json`). |
| Price & terms | `offer` | Recommended option laid out like page 1 of the agreement, secondary option below, ongoing/upkeep paths, and qualification rules. |
| Guarantee slider | *(from `offer`)* | Interactive shortfall slider showing exact refund math or free-work protection. |
| Team & rhythm | `team` | Who runs the account, callable references (`app/library/people.json`), and daily/weekly/decision cadence. |
| Client quotes | `voices` | Reference quotes from `app/library/people.json`. Set `"after": "team"` when references come from adjacent industries. |
| Top questions | `faq` | 4 direct Q&As (start with their hardest call objection, then "What if calls don't close?"). Accepts inline `{q, a}` or IDs from `app/library/faq.json`. |
| Timeline & close | `timeline`, `start`, `close` | Key milestones plus interactive option/start-week picker that writes the acceptance email automatically. |
| Extra appendix | `appendices` | Optional array of extra appendix tables (e.g., separate advisory/consulting track). |
| Qualification table | `appendix` | Side-by-side table (`Counts` vs `Never counts`) with green check / red cross marks (`"marks": ["", "yes", "no"]`). |
| Back-of-page answers | `questions` | 6 collapsible executive answers for forwarded readers (skipped during live calls until clicked). |

## Styling & formatting rules

- **Two-tone headlines:** Wrap the emphasized half in `*stars*` on key claim screens (`proof`, `offer`, `guarantee`, `start`). Avoid starring every title.
- **No silent auto-renewals:** Give every option a `then.decide` milestone (e.g., `"Day 45"` on a 60-day launch) so the page shows the three post-launch choices (run it in-house, light upkeep, or keep you running it).
- **Color discipline:** Amber highlights upside/selection; green is reserved strictly for money-back guarantee elements.
- **Print budget:** Keep main-body prose between 1,000 and 1,400 words (hard cap 1,950) so the printed PDF stays crisp (~11 to 16 Letter pages) and the 1-page executive summary fits comfortably under 300 words.
