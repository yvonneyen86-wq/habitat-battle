#!/usr/bin/env python3
"""Validate bank/OD*.txt, OPW*.txt, JH*.txt and MOON*.txt (winter camp): unit headers, type codes, required fields, no Chinese. Usage: python3 tools/check_bank.py"""
import re, glob, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SECTIONS = {'# learn': 'L', '# battle': 'B', '# words': 'W', '# reading': 'R', '# grammar': 'G', '# speak-write': 'S',
            '# sound': 'SO', '# story': 'ST', '# sort': 'SR', '# pairs': 'PR', '# build': 'BU'}
ok = True
def bad(msg):
    global ok
    print(msg); ok = False
def check_exam(f):
    """Junior High exam template: # choice (15 Q), # cloze (T, > text with [1]..[5], 5 K), # reading-test (T, > text, 4 RQ)."""
    txt = open(f, encoding='utf-8').read(); n = 0
    for blk in re.split(r'^(?=## )', txt, flags=re.M):
        if not blk.startswith('## '): continue
        n += 1; head = blk.split('\n', 1)[0]; mode = None; seen = []; q = 0; kT = 0; kTxt = []; kK = []; rT = 0; rTxt = []; rQ = 0
        if re.search(r'[\u4e00-\u9fff]', blk): bad(f'{f}: {head}: Chinese text')
        for l in [x.strip() for x in blk.split('\n')[1:]]:
            if not l or l.startswith('//'): continue
            if l in ('# choice', '# cloze', '# reading-test'): mode = l; seen.append(l); continue
            p = [x.strip() for x in l.split('|')]
            def opts4():
                o = p[-4:]
                if len(p) < 6 or any(not x for x in o) or len({x.lower() for x in o}) != 4: bad(f'{f}: {head}: need 4 different options: {l[:80]}')
            if mode == '# choice':
                if p[0] != 'Q' or l.count('___') != 1: bad(f'{f}: {head}: choice line must be Q | stem ___ | 4 options: {l[:80]}')
                opts4(); q += 1
            elif mode == '# cloze':
                if l.startswith('>'): kTxt.append(l[1:])
                elif p[0] == 'T': kT += 1
                elif p[0] == 'K': opts4(); kK.append(p[1])
                else: bad(f'{f}: {head}: cloze lines are T, > text, K: {l[:60]}')
            elif mode == '# reading-test':
                if l.startswith('>'): rTxt.append(l[1:])
                elif p[0] == 'T': rT += 1
                elif p[0] == 'RQ': opts4(); rQ += 1
                else: bad(f'{f}: {head}: reading-test lines are T, > text, RQ: {l[:60]}')
            else: bad(f'{f}: {head}: line outside a section: {l[:60]}')
        if seen != ['# choice', '# cloze', '# reading-test']: bad(f'{f}: {head}: sections must be # choice, # cloze, # reading-test')
        if q < 10: bad(f'{f}: {head}: only {q} choice questions')
        nums = [int(x) for x in re.findall(r'\[(\d+)\]', ' '.join(kTxt))]
        if kT != 1 or nums != list(range(1, len(kK) + 1)) or [int(x) for x in kK] != nums or len(kK) < 3: bad(f'{f}: {head}: cloze needs one T, blanks [1].. in order matching K lines (blanks {nums}, K {kK})')
        if rT != 1 or not rTxt or rQ < 3: bad(f'{f}: {head}: reading-test needs one T, a passage and at least 3 RQ')
    print(os.path.basename(f), n, 'units (exam template)')
for f in sorted(glob.glob(os.path.join(root, 'bank', 'OD*.txt')) + glob.glob(os.path.join(root, 'bank', 'OPW*.txt')) + glob.glob(os.path.join(root, 'bank', 'JH*.txt')) + glob.glob(os.path.join(root, 'bank', 'MOON*.txt'))):
    if os.path.basename(f).startswith('JH'):
        check_exam(f); continue
    phon = os.path.basename(f).startswith('OPW')
    camp = os.path.basename(f).startswith('MOON')
    s = open(f, encoding='utf-8').read(); cur = None; mode = None; units = 0; rq = None; lt = 0; sq = None; buckets = None
    def close_unit():
        if rq is not None and rq and len(rq) != 8: bad(f'{f}: {cur} reading has {len(rq)} questions (want 8: RC x3, RT x3, RS x2)')
        if sq is not None and (sq['P'] < 2 or sq['RC'] != 3): bad(f'{f}: {cur} story needs 2-6 P panels and exactly 3 RC questions (got {sq["P"]} P, {sq["RC"]} RC)')
        if buckets is not None and len(buckets) < 2: bad(f'{f}: {cur} sort needs at least 2 different sounds (buckets)')
    for i, raw in enumerate(s.split('\n'), 1):
        l = raw.strip()
        if re.search(r'[一-鿿]', l): bad(f'{f}:{i}: Chinese text')
        if l.startswith('## '): close_unit(); cur = l; mode = None; units += 1; rq = None; sq = None; buckets = None; continue
        if l in SECTIONS:
            mode = SECTIONS[l]
            if camp and mode not in ('L', 'B'): bad(f'{f}:{i}: winter camp units have only # learn and # battle')
            if mode == 'R': rq = []; lt += 1
            if mode == 'ST': sq = {'P': 0, 'RC': 0}; lt += 1
            if mode == 'SR': buckets = set()
            continue
        if not l or l.startswith('===') or l.startswith('//'): continue
        n = l.count('|'); t = l.split('|')[0].strip()
        if mode == 'L' and camp:
            p = [x.strip() for x in l.split('|')]
            if t not in ('C', 'G', 'V'): bad(f'{f}:{i}: camp Question Cards are C | question | answer, G | question | model | cue · cue, V | sentence with ___ | word'); continue
            if len(p) < 3 or not p[1] or not p[2]: bad(f'{f}:{i}: {t} needs a question and an answer'); continue
            if t == 'V' and '___' not in p[1]: bad(f'{f}:{i}: V needs ___ for the blank')
            if t == 'G':
                cues = [c.strip() for c in (p[3] if len(p) > 3 else '').split('·') if c.strip()]
                if not 2 <= len(cues) <= 4: bad(f'{f}:{i}: G needs 2-4 cue words after the model (cue · cue)')
                for c in cues:
                    if c.lower() not in p[2].lower(): bad(f'{f}:{i}: cue "{c}" is not in the model sentence')
        if mode == 'B':
            if t not in ('S', 'T', 'B', 'F', 'W', 'P', 'PT', 'C', 'Z', 'M'): bad(f'{f}:{i}: unknown type "{t}"')
            if t == 'M' and n < 3: bad(f'{f}:{i}: M needs question | correct | wrong (| wrong | wrong)')
            if t == 'C' and n < 3: bad(f'{f}:{i}: C needs question | option A | option B')
            if t == 'F' and n < 2: bad(f'{f}:{i}: F needs wrong | correct')
            if t in ('W', 'P', 'PT') and n < 1: bad(f'{f}:{i}: {t} needs a value')
        elif mode == 'W' and phon:
            p = [x.strip() for x in l.split('|')]
            if n < 2: bad(f'{f}:{i}: phonics words need word | s/ou/nds | emoji'); continue
            w, ch = p[0], p[1].split('/')
            if not re.fullmatch(r'[a-z]+', w): bad(f'{f}:{i}: word must be lowercase letters: {w!r}')
            if ''.join(ch) != w: bad(f'{f}:{i}: sounds {p[1]!r} do not spell {w!r}')
            if len(ch) < 2: bad(f'{f}:{i}: {w!r} needs at least 2 sound pieces')
        elif mode == 'W':
            p = [x.strip() for x in l.split('|')]
            if n < 2: bad(f'{f}:{i}: words need word | syl·la·bles | chu/nks | emoji'); continue
            w, syl, ch = p[0], p[1].split('·'), p[2].split('/')
            if ''.join(syl).lower() != w.lower(): bad(f'{f}:{i}: syllables "{p[1]}" do not spell "{w}"')
            if ''.join(ch).lower() != w.lower(): bad(f'{f}:{i}: chunks "{p[2]}" do not spell "{w}"')
            if len(ch) < 2: bad(f'{f}:{i}: "{w}" needs at least 2 chunks')
            # every syllable boundary must also be a chunk boundary
            cuts = set(); acc = 0
            for c in ch: acc += len(c); cuts.add(acc)
            acc = 0
            for sy in syl[:-1]:
                acc += len(sy)
                if acc not in cuts: bad(f'{f}:{i}: chunk cut missing at syllable break "{p[1]}" vs "{p[2]}"')
        elif mode == 'R':
            if l.startswith('>'): continue
            if t not in ('RC', 'RT', 'RS'): bad(f'{f}:{i}: reading lines are > text, RC, RT or RS'); continue
            rq.append(t)
            if t == 'RC' and n < 3: bad(f'{f}:{i}: RC needs question | correct | wrong | wrong')
            if t == 'RT' and n < 2: bad(f'{f}:{i}: RT needs question | model sentence')
            if t == 'RS' and n < 1: bad(f'{f}:{i}: RS needs a question')
        elif mode == 'G':
            if t in ('GT', 'R'):
                if n < 1: bad(f'{f}:{i}: {t} needs text after |')
                continue
            if t != 'G' or n < 1: bad(f'{f}:{i}: grammar lines are G | sentence (GT | title, R | formula line)')
            elif len(l.split('|', 1)[1].split()) < 3: bad(f'{f}:{i}: grammar sentence too short to scramble')
        elif mode == 'S':
            if t == 'SP':
                if not re.search(r'\|\s*A\s*:', l) or not re.search(r'\|\s*B\s*:', l): bad(f'{f}:{i}: SP needs A: and B: lines')
            elif t == 'SW':
                if n < 2 or '{' not in l: bad(f'{f}:{i}: SW needs model with {{slots}} | prompt')
            else: bad(f'{f}:{i}: speak-write lines are SP or SW')
        elif mode == 'SO':
            if n < 1: bad(f'{f}:{i}: sound lines are letters | label | key word')
        elif mode == 'ST':
            if t == 'P':
                sq['P'] += 1
                if n < 1 or not l.split('|')[1].strip(): bad(f'{f}:{i}: P needs the panel text (| picture is optional)')
            elif t == 'RC':
                sq['RC'] += 1
                if n < 3: bad(f'{f}:{i}: RC needs question | correct | wrong | wrong')
            else: bad(f'{f}:{i}: story lines are P | text | picture or RC | question | correct | wrong | wrong')
        elif mode == 'SR':
            p = [x.strip() for x in l.split('|')]
            if n < 1 or not p[0] or not p[1]: bad(f'{f}:{i}: sort lines are word | sound')
            else: buckets.add(p[1])
        elif mode == 'PR':
            p = [x.strip() for x in l.split('|')]
            if n < 1 or not all(p[:2]): bad(f'{f}:{i}: pairs lines are word | word')
        elif mode == 'BU':
            if t != 'G' or n < 1: bad(f'{f}:{i}: build lines are G | sentence')
            elif len(l.split('|', 1)[1].split()) < 3: bad(f'{f}:{i}: build sentence too short to scramble')
        elif mode is None and cur: bad(f'{f}:{i}: line outside a # section')
    close_unit()
    print(os.path.basename(f), units, 'units,', lt, 'with Learning Time activities')
# Big Questions as printed in the Oxford Discover Student Books (Scope and Sequence pages and the Big Question opener pages
# in the teacher's Drive scans, checked 2026-11-29). One Big Question covers two units: BQ k = units 2k-1 and 2k.
BIG_Q = {
  'OD1': ['Who are your family and friends?', 'Where can we see colors?', 'Where do animals live?', 'How are seasons different?', 'How do numbers help us?', 'What do we need?', 'Where do we live?', 'How can we make music?', 'What are living things?'],
  'OD2': ['How are animals different from one another?', 'How do things change?', 'How are things different now from long ago?', 'When do we use subtraction?', 'How do people get along with each other?', 'Why should we take care of the Earth?', 'How does music make us feel?', 'What makes things move?', 'How do we make art?'],
  'OD3': ['How do people have fun?', 'Why do people move to new places?', 'Why do people write poems?', 'How do we measure time?', 'Where does energy come from?', 'How do people make music?', 'How do inventions change our lives?', 'Why do we need plants?', 'Why do we explore?'],
  'OD4': ['Where are we in the universe?', 'How do we know what happened long ago?', 'Where does our food come from?', 'Why do we make art?', 'What is a city?', 'How do our bodies work?', 'What is the mass media?', "What can we learn from nature's power?", 'Why are biomes important?'],
  'OD5': ['Why do we protect animals?', 'What are teeth for?', 'Why are wheels important?', 'How do animals communicate?', 'What do different cultures give to the world?', 'Why are mountains important?', 'Why do we use money?', 'How do we express ourselves?', 'Why do we make buildings?'],
}
for lv, qs in BIG_Q.items():
    f = os.path.join(root, 'bank', lv + '.txt')
    if not os.path.exists(f): continue
    for i, l in enumerate(open(f, encoding='utf-8').read().split('\n'), 1):
        m = re.match(r'##\s*U(\d+)', l)
        if not m: continue
        n = int(m.group(1)); p = [x.strip() for x in l.split('|')]
        want = qs[(n - 1) // 2] if 1 <= n <= 18 else None
        if want and (len(p) < 3 or p[2] != want): bad(f'{f}:{i}: U{n} Big Question should be the book\'s "{want}", not "{p[2] if len(p) > 2 else ""}"')
print('OK' if ok else 'PROBLEMS FOUND'); sys.exit(0 if ok else 1)
