# Yvonne English Arena (repo "habitat-battle") — notes for Claude (read before changing anything)

The game is named **Yvonne English Arena** on every screen (renamed from "Habitat Battle" on 2026-10-29). The repo name, the Pages URL, the PeerJS prefix and the file names stay `habitat-battle`/`habitatbattle` — do not rename those.

Classroom English game for 伊凡美語 (Yvonne's English, Hsinchu/Zhubei, Taiwan), built on Oxford Discover 1–5.
Live site: https://yvonneyen86-wq.github.io/habitat-battle/ (GitHub Pages, branch `main`, root). Every push to `main` goes live in 1–2 minutes.

## Hard rules
- **Everything students or the projector can see must be English only.** Chinese is allowed only in `docs/` and in replies to the teacher. The one exception inside `index.html` is `recText(row,d,true)`: the Chinese lesson summary for parents, which goes to the clipboard only and is never rendered.
- The teacher (Yvonne) owns this repo and decides what goes live; she prefers 中文 replies, bullet points, concrete steps, no filler.
- **Nobody pushes straight to `main`** (Yvonne's rule, 2026-12-21). Changes from other teachers (e.g. Eric) or other Claude conversations go to the Game Dept's development branch (`claude/youthful-gates-6tmjf0`) first, are tested there (`node tools/e2e/all.js`), and are pushed to `main` only after Yvonne herself says 「合併上線」. This also keeps two people from overwriting each other's work in `index.html`.
- Keep the game a **single self-contained `index.html`** (inline CSS/JS). External scripts: only PeerJS (jsDelivr), qrcodejs (cdnjs) and Three.js r128 (cdnjs; the host loads it on demand only when the teacher switches the 3D stage on). Nothing else.
- Never add logins, accounts, databases or analytics. Students join by scanning the QR code; connections are peer-to-peer (PeerJS); game state lives in the teacher's browser `localStorage`.
- Do not change the PeerJS id prefix (`habitatbattle-ivan-`) or the URL scheme `?join=CODE`.

## Layout
- `index.html` — the whole game (teacher console + projector stage + student tablet view). ~1.27 MB: about 760 KB is the embedded question bank (`const OD_BANK=…`, one very long line — never print it whole), about 133 KB the 3D stage bundle between `/*3D-BUNDLE-BEGIN*/` and `/*3D-BUNDLE-END*/` — **never edit that block by hand**, edit `3d/*.js` and run `python3 3d/build.py`, which rebuilds the demo page and re-embeds the bundle.
- `bank/OD1.txt … OD5.txt` — Oxford Discover question bank, one file per level, 18 units each. **The hosted game fetches these at load time**, so editing a bank file on GitHub changes the questions without touching `index.html`. The same data is also embedded in `index.html` as `const OD_BANK=…` (offline fallback); regenerate it with `python3 tools/build_bank.py` after editing bank files.
- `bank/JH1.txt … JH3.txt` — Junior High Grammar (竹北國中文法班), one grammar point per unit, **exam template, not the OD format**: `# choice` (15 × `Q | stem with ___ | correct | wrong | wrong | wrong`), `# cloze` (`T | title`, `> text with [1]…[5]`, 5 × `K | n | correct | wrong×3`), `# reading-test` (`T | title`, `> paragraphs`, 4 × `RQ | question | correct | wrong×3`); correct option first, the game shuffles. Used by ⚡ Practice Rush (all three parts) and by ⚔️ Battle: `examBattle(u)` turns the 15 choice + 5 cloze items into `M` battle lines (a cloze blank is asked inside its own sentence); no Learning Time / cards. Listed as Grammar 1–3. Unit plan: `docs/國中文法題庫規劃.md`. Grammar 3 has U1–U8 (U5 = L14 passive in all tenses, U6 = L15 so…that / too…to / enough to, U7 = L16 as…as / the more…the more, U8 = L17 could / would / might / had better) plus the review units U9–U11 (U9 = L18 five grammar families, U10 = L19 Phase 4 mock test L13–L17, U11 = L20 ten traps; drafted 2026-12-14, approved by the teacher 2026-12-15 — see `docs/Grammar3-U9-U11-審核.md`). New units are written only from the teacher's Notion lesson plans and worksheets, and wait for her review before they go to `main`.
- `bank/MOONB.txt`, `bank/MOONA.txt` — 2027 winter camp (Moon B = beginner Little Astronaut Academy, Moon A = advanced Mission Control), one unit per camp day (U1 1/21 … U8 2/2, the date is the 3rd header field). **Only `# learn` (C/G/V Question Cards) and `# battle`**; check_bank enforces that, the C/G/V fields and that every G cue is in its model. Listed in 📚 as the Winter Camp row (`isCamp()`, names from `lvName()`); the Learning Time panel is hidden for them like Grammar; Auto typing is easy for Moon B. Content comes only from the day's Notion lesson plan (Module 2) and worksheet Part A, and waits for the teacher's review. Advanced grammar limit: simple past, comparatives, will, should, must, because, First/Also/So (no present perfect, second conditional, Firstly/However/In my opinion).
- `tools/check_bank.py` — validates bank files (run before committing bank edits).
- `tools/build_bank.py` — embeds bank files into `index.html`.
- `tools/e2e/` — Playwright end-to-end tests (`tests.js` regression checks, `lesson.js` bot-played lesson, `mockpeer.js` PeerJS stand-in). Run them before every push.
- `tools/mkpreview.py` — builds `preview.html` (teacher screen with sample students, no network) for Claude artifact previews.
- `docs/使用說明.md` — teacher's manual (Chinese).
- `3d/` — Three.js 3D stage for the teacher/whiteboard screen, **embedded in `index.html`** behind the `🎮 3D` header toggle (default off, saved with the game state; THREE is fetched on demand and the game stays 2D if it fails). Read `3d/README.md` first. `3d/habitat-3d.html` is the standalone demo; `python3 3d/build.py` rebuilds it from the five `.js` files **and re-embeds the bundle into `index.html`**; `node 3d/stubtest.js` is the no-browser smoke test. Students' tablets get an optional **mini 3D** of their own home (Setup → Student tablets; `S.tab3d`, student code `sMini()`, bundle flags `HB3D_MINI`/`HB3D_STAGE_ID`; auto-falls back to the 2D picture under 14 fps). In `index.html` the host talks to the stage only through `H.hb3d` (`sync/correct/attack/bossHit/bossDefeated/cheer/spotOne/spotTeam/overview`), see `apply3d()`/`view3d()`.
- `docs/3D整合指令.md` — the teacher's step-by-step prompts for integrating the 3D stage (Chinese).
- `cr-manifest.json` + the first `<script>` in `index.html` (the "課堂導航・橋 v1" bridge, verbatim from the spec — do not edit) — integration with the school's classroom runner. With `?screen=board|tablet` inside the runner's iframe the game takes the roster and questions from `cr:init`, skips the QR/join screens and reports `start/answer/grade/points/finish` via `CR.event`; without `?screen=` nothing changes. Host side: `crHostSetup/crFinish/crEvent`; tablet: `crTabletAnswer` and the auto `claim` by `crId`. Notes for the teacher: `docs/課堂導航整合.md`. Coins reset every lesson (`points:false`). Runner groups: `crGroups(init,students)` reads `init.groups`/`init.teams` (`[{id,name,students:[ids]}]`) or a per-student `group`/`groupId`/`groupName`/`team`/`teamId`/`teamName`; each group becomes a team (max 4, extra groups share teams; non-English names show as "Group n"), `p.crGroup` keeps the runner's group id and `finish` reports it as `team`.

## Bank file format
```
## U3 | Unit title | Big Question?
# learn
C | question | model sentence   (❓ Question Card, 12 per unit: 4 C + 4 G + 4 V. C = textbook content Q&A, full-sentence answer;
G | question | model | cue · cue   G = a question that makes the student USE the unit's grammar point (Q&A, not "transform this"); 4th field = 2–4 cue words shown as "Use:" chips, all present in the model. C/G questions must name their subject (no bare he/she/it/they);
V | Fish have ___ to breathe. | gills   V = fill in the blank with a unit word (___ = blank; the board shows a box, the answer is the word).
                              Inference / critical-thinking questions belong to the classroom runner, not here.)
question | answer            (old untagged form still works; answer optional)
# battle
T | question | model sentence (type a full sentence)
S | question                  (speak)
B | correct sentence          (sentence builder; game scrambles it)
F | wrong sentence | correct  (fix the mistake; alternatives separated by " / ")
W | word | prompt             (word bomb)
P | 🦁🌧️🏠 | prompt           (picture talk, speak)   PT = picture talk, type
C | question | option A | option B   (choose & defend)
Z | question                  (buzzer)
M | stem with ___ | correct | wrong | wrong | wrong   (multiple choice; correct first, shuffled; checked on the tablet, one try → ✓ Good)
# words                       (Learning Time 🔤 Words — chunk spelling with syllable boxes)
word | syl·la·bles | chu/nks | 🪶      (chunks are coarse word-family pieces, e.g. fea/thers, am/phib/i/ans; every syllable break must also be a chunk break; 1-syllable words split onset/rime: g/ills)
# reading                     (Learning Time 📖 Reading — exactly 8 questions: RC×3, RT×3, RS×2)
> Title                       (first > line is the title, the rest are paragraphs)
> paragraph …
RC | question | correct | wrong | wrong   (choice; correct option FIRST, the game shuffles)
RT | question | model sentence           (type a full sentence; teacher grades)
RS | question                            (speak; students raise a hand, teacher grades)
# grammar                     (Learning Time 🧩 Grammar — unscramble, 6–8 sentences)
G | correct sentence
# speak-write                 (Learning Time 💬 Speak & Write)
SP | A: line | B: line | A: My {leg} hurts! | B: line | leg / head / ear   ({} = swappable key word, last field = the words to swap)
SW | My favorite animal group is {birds}. They have {wings}. | prompt      ({} = parts the student changes in their own sentences)
```
Phonics levels (`bank/OPW1.txt … OPW4.txt`, Oxford Phonics World; there is no OPW5 file yet) use these sections instead of `# learn/# battle` (battle + learn lines are generated from them):
```
## U1 | Short a: cat, hat, map |
# sound
a | short a | apple              (letters | label | key word; chunks equal to the letters are highlighted on the tablets)
# words
cat | c/a/t | 🐱                 (word | one piece per sound | picture: emoji, or drive:ID#x,y,w,h = a crop of the book's words page)
# story
P | The cat has a hat. | drive:FILEID   (one line per panel, 2–6; picture = drive:<Drive file id shared "anyone with the link">, a bare id, an image URL, or empty)
RC | question | correct | wrong | wrong   (exactly 3, asked after the panels)
# sort
cat | a                          (word | sound bucket; at least 2 buckets — the tablet shows one word at a time and the buckets as big buttons)
# pairs
cat | cot                        (minimal pairs; A says the left word, B the right one)
# build
G | The cat is on the map. | 🐱   (sentence unscramble with the unit words + sight words; the optional 3rd field is a picture hint — emoji or drive ref — otherwise the matching story panel or the unit words' emojis are shown)
```
OPW1 is the alphabet level (`u.alpha`): Words becomes picture → tap the first letter (`lt-letter`), Sound Sort plays the word (🔊) and hides it, Say & Build shows 4 picture cards (`u.say`) instead of minimal pairs.
Lines starting with `//` are ignored. One question per line, `|` only as separator, no Chinese. `python3 tools/check_bank.py` enforces all of the above (including the 8-question reading rule and that chunks/syllables spell the word).
Content for the four Learning Time sections comes from the scanned Oxford Discover Student Book pages in the teacher's Google Drive (folders OD1–OD5, files `p.N`; each unit = 8 pages: Words, Before You Read, Reading ×2, Understand, Grammar, Words+Listening, Speaking/Word Study/Write). All five levels (90 units) now carry the four sections; the per-level drafting notes live in the scratchpad briefs (page map → one agent per 3 units → check_unit.py → merge). OD5 units 7–12 start two pages later (p.70, 78, 90, 98, 110, 118) and 13–18 four pages later (p.132 …) because of the Testing Practice spreads.

## Game architecture (index.html)
- Mode is decided by the URL: no `?join=` → teacher/host; `?join=CODE` → student.
- Host state object `S` (players, phase `gather|battle|end`, battle round data, qText/bText question text, bankSel). `changed()` = render + save + broadcast.
- Student state `ST`; students receive `{t:'state', s, me, my}` snapshots and send `{t:'join'|'buy'|'answer'|'build'|'choose'|'buzz'|'vote'|'act'|'power'}`.
- Phonics units (`u.phon`, any `OPW*` level): the same four buttons become 🔤 Words (sound-by-sound) · 📖 Story (panels `S.lt.i` from −P…−1, then 3 RC questions 0…2) · 🧩 Sound Sort (`{t:'lt',k:'sort'}`) · 💬 Say & Build (pairs + unscramble, `{t:'lt',k:'build'}`); labels come from `ltCats(u)`; `imgURL()` turns `drive:ID` into a Drive thumbnail URL.
- Learning Time activities (`S.lt`, host `ltStart/ltStop/ltNext/ltMsg/ltGrade/renderLTPanel/ltBoardHTML/ltOverlayHTML`, tablet `sLtDock/sLtClick`, student messages `{t:'lt',k:'word'|'gram'|'choice'|'type'|'hand'|'write'}`): the per-unit content is built by `ltFromUnit()` when a textbook unit is applied (`S.ltUnits`, `S.ltU`), and the panel appears in the console during `gather`. Auto-judged items pay +1 🪙 (+2 for a first-try grammar sentence); teacher-graded ones ✓ +2 / ⭐ +3.
- Battle length: Setup or the `⚔️ Battle` panel in the gather console (`battlePanel()`, `battle-min` → `S.battleMin`).
- Question types parsed by `parseQ()`; battle flow: `nextRound()` → grading (`markCorrect(pid, tier 1|2|3)`) → students `onAct()` → optional `startDefense()` → `resolveRound()`. Extras: `summonBoss()`, `openVote()/revealVote()`, `requestSpell()/castSpell()`.
- Buzzer (`Z`) judging: `onBuzz()` queues `b.buzz`; `bzTurn(b)` = first buzzer not graded and not in `b.bzNo`; the stage shows `bzJudgeHTML(b)` under the chips (✓ Correct / ⭐ Great → `tier`, ✗ Not quite → `bz-no` → `bzWrong()`, ⏭ Next question when everyone buzzed is wrong, ⚔️ Resolve once someone is right); tablets get `my.bzNo` / `my.bzTurn`. Added 2026-11-30 because teachers missed the small 🔔 Buzzer panel and reported the game as frozen.
- Sentence Builder (Learning Time Grammar, battle `B`, Practice Rush) checks with `orderOk(given, model)`: the bank sentence or an entry of `ALT_ORDERS` (same tiles, another order). Teacher's rule 2026-12-21: `ALT_ORDERS` holds only orders that keep the meaning (swapped "A and B", moved adverbs such as only/now/bravely/down); an order that moves an adjective to another noun or swaps people, actions or numbers must not be added. An unsure order goes in with a `/* pending */` comment and waits for the teacher (the 10 pending orders of 2026-12-21 were decided the same day: 4 kept, 6 removed; none are pending now).
- Shuffles use `shuf()` (Fisher–Yates) on the host and `seedShuffle()` on the tablets; never a random sort comparator (it is biased). `🏁 End Battle` opens a confirm dialog (`openEndBattle` → `eb-go`); `crFinish` ends the battle directly.
- Typing questions for young classes: `S.typeMode` ('auto' default = easier for OD1 and OPW levels, 'type', 'easy'; buttons in `battlePanel()` and Battle Control via `typeModeRow()`, action `type-mode`). `nextRound()` passes bank questions through `easeQ()`: T with a ≥3-word model → B built from the model (question kept in `q.text`, `q.eased`), T without a model → S, F → B with `q.fix` = the wrong sentence, W → S with `q.word`, PT → P. Teacher's own questions (`askCustom`) are not changed. The same setting covers Learning Time reading `T` questions: `ltEasy(u)` (Auto = the LT unit's level is OD1/OPW) makes `ltPub()` publish the normalised `model` (`rtModel()`), the tablet shows a tile builder instead of the textarea and sends `{t:'lt',k:'rtb',i,ok,text}`; the host re-checks `text` against the model itself (+2 first try, +1 later).
- `H.busy` is true while `nextRound()`/`resolveRound()` animate: anything that leaves or changes the battle (`endBattle`, `backToGather`, `doEndGame`, `askCustom`) must check it; `resolveRound()` runs in `try/finally` and stops when `S.battle` is no longer its battle. `renderConsole()` keeps the value/focus of console inputs (`#cq`) across re-renders.
- Connections: the tablet reconnects only through `studentConnect()` (stale peers/conns are ignored by comparing with `ST.peer`/`ST.conn`), `sWake()` re-sends `hello` when a tablet wakes up; the host rebuilds its peer only when it is destroyed or no tablet is connected (a signalling blip must not close working data channels). A `join` with an unknown cid adopts an offline player with the same name and team. Inside the classroom runner the tablet's `hello` carries `crId` (`helloMsg()`); when the device's cid maps to a player with another crId (the runner reloaded the same tablet for the next student), the host drops that mapping and answers `me:null` so the tablet claims the new student (2026-12-14). The e2e harness routes the mock PeerJS by frame and serves `/__runner.html` so a board and tablets can be iframes of one page (`tests.js` runner change-student check). One state message must stay under PeerJS's 16 KB JSON limit (≈32 players with an OD5 reading open). **Heartbeat** (2026-12-15, a data channel can die without a `close` event): the tablet (`sBeat()`, every 5 s, not while hidden) sends `{t:'ping'}` when it has SENT nothing for `HB_IDLE` 10 s (`ST.lastSent`; a quiet student still receives state all the time, so "heard nothing" is the wrong trigger) and calls `studentConnect()` when it has HEARD nothing for `HB_DEAD` 25 s (`ST.lastMsg`; not within 6 s of a `sWake` hello, `ST.wakeAt`, which has its own 5 s check); the host answers `pong`, stamps `info.last` on every message (`hbAlive`), and `hbSweep()` (in `tick`) marks a channel `stale` after `HB_LOST` 45 s (player shown offline, `broadcast/sendTo/hasTablet` skip it, a message from it makes it live again) and closes it after `HB_DROP` 5 min. The mock PeerJS cuts links for tests with `window.__cutAll` / `window.__cutCn[cn]` (`tests.js` heartbeat block).
- Alphabet level: `alphaL(w,letters,sort)` gives the letter a picture belongs to (fox → x); never judge by `w.w[0]`. `seedShuffle()` mixes its seed; the board shows reading options shuffled and without letters. `ltPairJoin()` pairs students who arrive during Speak & Write.
- `🎙️ Voice answers` (`S.vox`, default on; Setup → Voice answers): on battle `S`/`P` questions and Learning Time reading `S` questions the host publishes a key (`pub().vox` = `voxKeyHost()`: `'b'+qid` or `'r'+unit+'|'+i`). Tablet: `VOX` state machine `idle → ask → rec → sending`, `voxHTML/voxStart/voxStop/voxSend` (MediaRecorder, max 20 s, base64 in 11 KB parts as `{t:'voice',key,id,part,of,mime,dur,data}` because the data channel is JSON with a 16 KB limit). Host: `voxMsg()` rebuilds a Blob URL in `H.vox.items[pid]` (memory only, never in `S`, dropped by `voxSync()` when the key changes), `voxListHTML()` shows ▶ Play + grade buttons in the console, `voxPlay()` plays on the teacher's speakers; the tablet learns it arrived through `my.voice` / `my.lt.voice`.
- `📊 Summary` (`openSummary/copySummary/recData/recText`): `S.rec[pid]` (never published to tablets) counts what each student did since the last End game — `w/w1` words, `g/g1` sentences, `so` sound sort, `rc/rcN` reading choices, `wr/wrG` accepted sentences + `sent[]` (max 3), `sp` graded spoken answers, `vo` recordings, `bOk/bGreat/bN` battle rounds. Hooks sit in `ltMsg0`, `ltGrade`, the `coin` click, `markCorrect` (`b.tallied[pid]` = 1 good / 2 great; a ✗ undo takes the tally back), `nextRound`, `voxMsg`. Practice Rush numbers come from today's newest `S.rushHist` report. `doEndGame` clears it.
- Projector effects: canvas painters `paintScene()/paintDynamic()`, particle engine `burst/confetti/floatText/projectile`, `banner()` queue.
- Student tablet: `sSkeleton()/sPlay()/sDock()`; shop sheet `sShop()`; level-up animation `sTransform()`.
- Pair mode (2–3 students on one tablet): the join message may carry `pair` and `pair2` (partner names); the host stores `p.name` via `pairName()` ("Amy & Ben", "Amy, Ben & Cal"), `p.pair=[a,b(,c)]`, `p.turn` (index) and `p.pairOk=[n,…]`. `pairFlip()` rotates the turn at every battle round after the first and after each scored Learning Time message (`ltMsg` wraps `ltMsg0`); `pairTally()` credits the current partner in `markCorrect`/`ltCoin`; the tablet shows `#t-turn` ("Amy's turn · Both say it!" for S/P questions and Speak & Write); `S.results.pairs` feeds the end overlay.
- `🏁 End game` (`openEndGame/doEndGame`; buttons on the battle results overlay, the end-phase header, the Practice Rush report and Setup, which replaced the old two-tap Reset game): dialog → keep players and reset coins/levels/habitats/supplies/points/streaks to zero (phase gather, same code, units/questions/rushHist kept; a running rush is ended first), or `nc-go` = New class.
- `🆕 New class` (`openNewClass/doNewClass`; buttons on the battle results overlay, the Practice Rush report and Setup; hidden in the classroom runner): one tap → confirm dialog listing the players → new `S` with no players and a new code; keeps scene/teams/questions/`bankSel`/`ltUnits`/`ui3d`/`tab3d`, closes Student view + Board play, clears host-only `H` view flags, closes old connections and restarts the peer.
- `📱 Student view` on the teacher screen embeds a live student client in the same page (`openStudentView()`), useful for testing without a tablet.
- `⚡ Practice Rush` (gather phase; `S.rush`, host `rushItemsFor/rushStart/rushMsg/rushEnd/rushReport/rushPanel/rushOverlay`, tablet `sRushDock/sRushClick/rushOrder/rushNorm`): self-paced, tablet-graded practice built from the applied textbook units (battle F → fix the mistake, battle B + grammar G → sentence builder, learn V → fill the blank with 4 options). Items go to tablets once via `{t:'rush-get'}` → `{t:'rush-items'}`; answers `{t:'rush',id,ok,given,retry?}` (first try counts). `rushEnd()` stores a report in `S.rushHist` (last 10): per unit, per student × unit, review = units under 70%, most missed. The tablet keeps `ST.rush.sent` (ids already sent) so a slow network never shows the same item again, updates only the `.rprog` score line when a late state arrives, and sets `ST.rushEnd` when a state message arrives (never on a redraw). Report dates use `ymd()`/`hm()` (YYYY-MM-DD HH:MM, not locale strings).
- Setup dialog: `setupOpen()`; Choose units and End game opened from Setup set `H.bankFromSetup`/`H.egFromSetup` and come back to Setup with the draft (`backToSetup()` on Cancel, `applyBank()`/`eg-go` after); `d-save` reshuffles `qOrder`/`bOrder` only when the text changed and shares the players of removed teams out with `rebalanceTeams()`. The e2e harness (`lib.js`) sends `close` to the other side when a page reloads, like a real browser.
- `🖥️ Board play` (`H.bp`, `openBoardPlay/closeBoardPlay/bpSwitch/bpNext/bpTouched/bpTabs`, `body.bp-on`) turns that embedded client into a fullscreen whiteboard screen with player tabs; `bpTouched()` auto-advances to the next player without a live tablet (`hasTablet()`) after a scored Learning Time message or a battle action. On the vote overlay the teacher can pick a student (`vote-as`) and tap a sentence (`vote-cast`) to vote for them.

## How to test a change
1. `python3 -c "import re;s=open('index.html').read();open('/tmp/x.js','w').write(re.findall(r'<script[^>]*>([\s\S]*?)</script>',s)[-1])" && node --check /tmp/x.js` (the game is the **last** `<script>`; the two before it are the classroom-runner bridge)
2. `python3 tools/check_bank.py`
3. `node tools/e2e/all.js` runs steps 1–3 in one go (syntax, bank check, 3D smoke test, regression checks, a bot-played lesson, the runner testbench) and prints one PASS/FAIL line per step. The parts: `node tools/e2e/tests.js` (regression checks, all must PASS) and `node tools/e2e/lesson.js OD1 1,2` (a whole lesson played by bots: one teacher page + six student pages on a mock PeerJS; any line starting with `!!` is a problem). Also run `lesson.js OPW1 8` / `lesson.js JH1 1,2` when phonics or exam code changed. See `tools/e2e/README.md`. When you fix a bug, add a check for it to `tests.js`.
3b. For a manual look: serve locally (`python3 -m http.server 8080`), open `index.html`, press **📱 Student view**, play one Learning-Time question and one battle round.
4. Commit and push to `main`. Tell the teacher in Chinese what changed and that the site updates in 1–2 minutes.

## Deploy
GitHub Pages serves `main` at the root. No build step. `preview.html` is optional.

## 課堂導航
- 開工前先用 WebFetch 讀最新規格:https://reading-cert.vercel.app/cr-kit/spec.md
- 做完用試車場測到 8 項全綠:https://reading-cert.vercel.app/cr-kit/testbench.html
- 同一堂課(同一個 `session.id`)的遊戲狀態會一直留著:`crMode()` 用 `S.ltCard` 記住「這個 Learning Time 是哪張卡開的」。換到另一張卡(或 `?mode=` 不一樣)就清掉舊的、開這張卡自己的活動;同一張卡重開(白板重新整理)才接著做。2026-12-11 修:Words 卡之後的 Reading 卡會停在 Words。
- `node tools/e2e/runner.js` 會在本機自動跑試車場的第 2–8 項(第 1 項「單獨打開能玩」由 `tests.js` / `lesson.js` 涵蓋);上線後仍建議用真實網址再手動確認一次。
