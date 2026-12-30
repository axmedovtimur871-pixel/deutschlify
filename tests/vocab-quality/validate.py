#!/usr/bin/env python3
"""Quality gate for the Mein Wortschatz dataset. Stdlib only. Read-only.

Errors (exit 1): missing required fields, invalid CEFR, duplicate ids or lemma+topic pairs,
article/part-of-speech mismatch, invalid characters, unknown topic reference.
Warnings: template text, missing plural for nouns, missing verb forms, example without the headword.
Usage: python3 tests/vocab-quality/validate.py [--json path] [--strict]
"""
import json, pathlib, re, sys, collections

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / 'supabase' / 'seed' / 'data' / 'wortschatz_700.json'
CURATED = ROOT / 'supabase' / 'seed' / 'data' / 'curated'
CEFR = {'A1', 'A2', 'B1', 'B2', 'C1'}  # published range for this library (C2 is allowed by the enum, not used here)
ARTICLES = {'der', 'die', 'das'}
# German letters, Uzbek Latin letters incl. oʻ gʻ ‘ ’ and common punctuation; anything else is suspicious
ALLOWED = re.compile(r"^[A-Za-zÄÖÜäöüßÀ-ÿ0-9₀-₉ .,;:!?()\-–—’‘'\"„“”“/&…+%ʻ‘’`ʼ\u00a0]+$")
TEMPLATES = [
    re.compile(r'^Der Ausdruck „.*“ bezeichnet einen wichtigen Begriff'),
    re.compile(r'spielt (die|der|das) .* eine wichtige Rolle\.$'),
    re.compile(r'sohasida bu tushuncha muhim o‘rin tutadi'),
]
DASH = {'', '—', '-'}

def load():
    d = json.loads(DATA.read_text(encoding='utf8'))
    entries = d['entries']
    for f in sorted(CURATED.glob('*.json')):
        cur = {c['id']: c for c in json.loads(f.read_text(encoding='utf8'))['entries']}
        for e in entries:
            if e['id'] in cur:
                e.update({k: cur[e['id']][k] for k in cur[e['id']] if k in e or k in ('forms', 'review')})
    return d['topics'], entries

def check(topics, entries):
    errors, warns = [], []
    topic_ids = {t['id'] for t in topics}
    ids = collections.Counter(e['id'] for e in entries)
    for i, n in ids.items():
        if n > 1: errors.append(f'duplicate id {i} x{n}')
    pairs = collections.Counter((e['lemma'], e['topic_id']) for e in entries)
    for (lemma, topic), n in pairs.items():
        if n > 1:
            same = [e for e in entries if e['lemma'] == lemma and e['topic_id'] == topic]
            # Two rows may share a lemma only if they differ in meaning-bearing fields (documented in DATA_NOTES.md)
            if len({(e.get('synonyms_de'), e.get('word_family'), e.get('translation_uz')) for e in same}) < len(same):
                errors.append(f'duplicate lemma without difference: {lemma} in {topic}')
            else:
                warns.append(f'lemma appears {n}x in {topic} with different content: {lemma} (documented)')
    for e in entries:
        k = e['id']
        for field in ('lemma', 'translation_uz', 'explanation_de', 'example_de', 'example_uz', 'part_of_speech', 'cefr', 'topic_id'):
            if not (e.get(field) or '').strip():
                errors.append(f'{k}: missing {field}')
        if e.get('cefr') not in CEFR: errors.append(f'{k}: invalid CEFR {e.get("cefr")!r}')
        if e.get('topic_id') not in topic_ids: errors.append(f'{k}: unknown topic_id {e.get("topic_id")!r}')
        pos = e.get('part_of_speech')
        art = e.get('article')
        if pos == 'Nomen':
            if art not in ARTICLES: errors.append(f'{k}: noun without der/die/das ({art!r})')
            if not e.get('lemma', '').startswith(art + ' '): errors.append(f'{k}: lemma does not start with article')
            if (e.get('plural') or '') in DASH: warns.append(f'{k}: noun without plural (check whether the noun has one)')
        else:
            if art not in (None, ''): errors.append(f'{k}: non-noun with article {art!r}')
        if pos == 'Verb' and not e.get('forms'): warns.append(f'{k}: verb without forms (Präteritum, Perfekt)')
        for field in ('lemma', 'translation_uz', 'explanation_de', 'example_de', 'example_uz', 'synonyms_de'):
            v = e.get(field) or ''
            if v and not ALLOWED.match(v): errors.append(f'{k}: invalid characters in {field}: {v[:40]!r}')
        if any(t.search(e.get('explanation_de') or '') or t.search(e.get('example_de') or '') or t.search(e.get('example_uz') or '') for t in TEMPLATES):
            warns.append(f'{k}: template text (starter content, not reviewed)')
        head = (e.get('lemma') or '').split()[-1] if e.get('lemma') else ''
        if head and head.lower() not in (e.get('example_de') or '').lower():
            warns.append(f'{k}: example does not contain the headword {head!r}')
    return errors, warns

def main():
    topics, entries = load()
    errors, warns = check(topics, entries)
    review = collections.Counter(e.get('review') or 'starter-template' for e in entries)
    summary = {'entries': len(entries), 'topics': len(topics), 'errors': len(errors), 'warnings': len(warns),
               'review_status': dict(review), 'per_topic': dict(collections.Counter(e['topic_id'] for e in entries))}
    if '--json' in sys.argv:
        out = sys.argv[sys.argv.index('--json') + 1]
        pathlib.Path(out).write_text(json.dumps({'summary': summary, 'errors': errors, 'warnings': warns}, ensure_ascii=False, indent=1), encoding='utf8')
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    for e in errors[:50]: print('ERROR', e)
    if len(errors) > 50: print(f'... {len(errors) - 50} more errors')
    print(f'warnings: {len(warns)} (first 10 shown)')
    for w in warns[:10]: print('WARN ', w)
    sys.exit(1 if errors else 0)

if __name__ == '__main__':
    main()
