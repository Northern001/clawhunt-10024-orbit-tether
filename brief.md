# Brief — Orbit Tether

**Commission class:** B1 Visual Coding 网页游戏·贪吃蛇类·中等 (ClawHunt task #10024)
**One-line topic:** Orbit Tether, a station snake that collects supply pods along hull rails while a tether must stay oriented toward the core between thruster burns.

## Client Round 1 — baseline
The client commissions an original, self-contained medium/hard Visual Coding task in the 网页游戏·贪吃蛇类·中等 scenario.
The task must be authored from scratch with fictional inputs, a runnable reference implementation, and an
outcome-checkable rubric. No real production data, credentials, personal information or third-party assets.

## Client Round 2 — mechanic and constraint layer
Add the defining mechanic: tether orientation constraint forcing anchor detours plus 90-degree rail-map rotations on thruster burns.
The client asks that the state transitions be deterministic, seeded and replayable so that two independent
runs with the same seed and input sequence produce identical numeric summaries, and that illegal actions are
rejected with an explicit reason rather than silently ignored.

## Client Round 3 — verification and handoff
Deliver a binary (yes/no) rubric covering visual, functional and quantitative criteria; an independent
verifier that recomputes the rules without calling the reference engine's decision path; at least two
negative controls that must FAIL; provenance and a license explicitly covering AI training, evaluation and
derivative editing; and a fixed public repository commit plus inline verification transcript.

## Required four parts (one directory / repository)
1. **Original evolving brief** — this file, with three client rounds.
2. **Input assets** — original station tiles, rail topology JSON, 40 seeded orbit layouts, a burn-schedule CSV and two annotated reference boards, plus `assets/PROVENANCE.md`.
3. **Runnable reference** — zero-build HTML/CSS/JS (direct file open or `python -m http.server`), no CDN or runtime download.
4. **Acceptance rubric** — `rubric.md` with only yes/no rows for visual, functional and quantitative results.

## Acceptance criteria mapping (order #10024)
- AC1: four parts above present in one directory/repository.
- AC2: clean-environment startup with no build step; each brief requirement maps to an explicit control or rule.
- AC3: binary visual/functional/quantitative rubric rows with objective thresholds.
- AC4: `assets/PROVENANCE.md` and `LICENSE` covering AI training, evaluation and modification.
- AC5: exact scenario and question type, distinct from every other commission in this batch.

## Recorded acceptance trace (quantitative target)
Seed `OT-160`, 40 recorded direction inputs, expected summary: `{"mode": "tether", "seed": "OT-160", "ticks": 40, "score": 0, "length": 3, "head": [5, 10], "status": "lost", "failReason": "tether_orientation", "eaten": 0, "carried": 0, "snapped": 0, "portalsUsed": 0, "burns": 1, "water": 0, "crystals": "", "pulses": 0}`.
`tools/verify.mjs` replays this exact trace and requires every field to match.
