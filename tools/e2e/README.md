# End-to-end tests

Plays the game with a real browser (Playwright + Chromium): one teacher page and several student
pages, connected through a mock PeerJS (`mockpeer.js`), so no network is needed.

```
node tools/e2e/all.js                    # everything below, one PASS/FAIL line per step (QUICK=1 skips the lessons and the testbench; LANES=1 one browser step at a time, default 2 on ≤4 cores, else 3)
node tools/e2e/build.js                  # Build Battle checks (THREE_JS=/path/three.min.js also runs the WebGL painter; r128 = npm three@0.128.0)
node tools/e2e/final.js                  # Build Battle + Final checks (preliminary, matches, knocks, limits, results, Setup)
BATTLE=fight node tools/e2e/lesson.js OD1 1   # the same lesson with the Classic Battle
BATTLE=final node tools/e2e/lesson.js OD1 1 .8 9   # the same lesson with the Build Battle + Final
node tools/e2e/tests.js                  # regression checks, PASS/FAIL per line
node tools/e2e/lesson.js OD1 1,2         # a whole lesson played by bots (level, units)
node tools/e2e/lesson.js OPW1 8 .8 8     # phonics / alphabet level
node tools/e2e/lesson.js JH1 1,2 .8 10   # Junior High exam units (Practice Rush + Battle)
node tools/e2e/runner.js                 # classroom-runner testbench, checklist items 2-8 (FINAL=1: the lesson ends in the middle of the Final)
```

`lesson.js` prints a line starting with `!!` for every page error, broken invariant (negative
coins, hearts above the maximum, …) or `undefined` / `NaN` / non-English text on any screen.
`runner.js` downloads the runner's testbench page (or reads a saved copy from `TESTBENCH=path`).
Set `SHOTS=some/dir` to save screenshots. Run both before pushing a change to `index.html`.
When a bug is fixed, add a check for it to `tests.js`.
