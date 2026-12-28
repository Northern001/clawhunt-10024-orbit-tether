# Orbit Tether — Visual Coding Task Package

Order #10024 | 网页游戏·贪吃蛇类·中等 | author Northern001

## Contents
- `brief.md` — original evolving brief with three client rounds
- `assets/PROVENANCE.md` — originality and AI-training license ledger
- `assets/level_config.json` — deterministic level and rule configuration
- `assets/target_trace.json` — recorded seed + input trace + exact expected numeric summary
- `assets/symbol_sheet.svg` — original symbol sheet
- `assets/reference_board.svg` — original annotated reference board
- `reference/index.html` — zero-build browser entry point
- `reference/engine.js` — deterministic standalone game engine
- `reference/renderer.js` — Canvas 2D renderer and replay controls
- `tools/verify.mjs` — independent verifier with seeded traces and negative controls
- `rubric.md` — binary visual/functional/quantitative rubric
- `evidence/verify_output.txt` — actual verifier transcript
- `README.md` — run and reproduction instructions
- `LICENSE` — MIT + explicit AI training/evaluation/derivative grant
- `assets/burn_schedule.csv` — thruster-burn rotation schedule

## Quick start (clean environment, zero build)
```bash
# Option A: open reference/index.html directly in a browser
# Option B: serve the directory locally
python -m http.server 8000
# then visit http://127.0.0.1:8000/reference/index.html
# Run the independent verifier (Node.js 18+ standard library only):
node tools/verify.mjs
```
No `npm install`, no CDN, no runtime download, no credentials.

## What is being verified
160 seeded orbits asserting legal rail traversal, exact tether orientation at checkpoints, rotation timing and replay equality.

## Verification transcript
```
SUMMARY: ALL PASS | mode=tether seeds=160 checks=978/978 target={"mode":"tether","seed":"OT-160","ticks":40,"score":0,"length":3,"head":[5,10],"status":"lost","failReason":"tether_orientation","eaten":0,"carried":0,"snapped":0,"portalsUsed":0,"burns":1,"water":0,"crystals":"","pulses":0}
```

## Rights
All files original and fictional; `LICENSE` explicitly permits AI training, evaluation and derivative editing.
