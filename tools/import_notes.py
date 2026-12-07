#!/usr/bin/env python3
"""Publish Kyle's notes from the Writing Desk.

Kyle taps "Send to Claude" on the desk (?write), which copies:
    TRAIL POST NOTES (paste this to Claude)
    {"council": "...", ...}
Save that text to a file (or pipe it in) and run:
    python3 tools/import_notes.py pasted.txt
Notes are merged into docs/notes.js. An empty note removes that trail's note.
"""
import json, re, sys, pathlib
src = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
m = re.search(r'\{.*\}', src, re.S)
if not m: sys.exit('No notes found in the pasted text.')
new = json.loads(m.group(0))
p = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'notes.js'
cur = json.loads(re.search(r'window\.KYLE_NOTES = (\{.*\});', p.read_text(), re.S).group(1))
ids = set(re.findall(r"\{id:'([^']+)'", (p.parent / 'hikes.js').read_text()))
bad = [k for k in new if k not in ids]
if bad: sys.exit(f'Unknown trail ids: {bad}')
for k, v in new.items():
    v = v.strip()
    if v: cur[k] = v
    else: cur.pop(k, None)
head = "// Kyle's notes for each trail, written on the Writing Desk (?write) and published by tools/import_notes.py.\n// id -> note text. Shown on the trail's page in his handwriting style.\n"
p.write_text(head + 'window.KYLE_NOTES = ' + json.dumps(cur, indent=2, ensure_ascii=False) + ';\n')
print(f'{len(cur)} notes published ({len(new)} in this batch).')
