#!/usr/bin/env python3
"""Publish Kyle's notes from the Writing Desk.

Kyle taps "Send to Claude" on the desk (?write), which copies:
    TRAIL POST NOTES (paste this to Claude)
    {"council": "...", ...}
Save that text to a file (or pipe it in) and run:
    python3 tools/import_notes.py pasted.txt
Backup path only: the Writing Desk normally publishes by itself. Notes are merged into docs/notes.json. An empty note removes that trail's note.
"""
import json, re, sys, pathlib
src = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
m = re.search(r'\{.*\}', src, re.S)
if not m: sys.exit('No notes found in the pasted text.')
new = json.loads(m.group(0))
p = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'notes.json'
cur = json.loads(p.read_text() or '{}')
ids = set(re.findall(r"\{id:'([^']+)'", (p.parent / 'hikes.js').read_text()))
bad = [k for k in new if k not in ids]
if bad: sys.exit(f'Unknown trail ids: {bad}')
for k, v in new.items():
    v = v.strip()
    if v: cur[k] = v
    else: cur.pop(k, None)
p.write_text(json.dumps(cur, indent=2, ensure_ascii=False) + '\n')
print(f'{len(cur)} notes published ({len(new)} in this batch).')
