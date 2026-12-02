#!/usr/bin/env python3
"""Move hike coordinates onto confident OpenStreetMap matches from verify-results.json."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
res = json.loads((ROOT / 'tools/verify-results.json').read_text())
KEEP_OURS = {'oaks', 'tryon', 'sandydelta', 'catherine', 'siouxon', 'salmonriver', 'lookout', 'mccall', 'maple',
             'leif', 'champoeg', 'smith', 'devils', 'thnp', 'tnwr', 'stub', 'smithbybee', 'marysyoung', 'camassia',
             'graham', 'oxbow', 'mciver', 'hoyt'}  # wrong match, or a whole park whose centre isn't the trail
GOOD = re.compile(r'^(natural|waterway=waterfall|water|tourism|man_made|historic|amenity=shelter|amenity=payment_centre|tunnel|place=locality|leisure=nature_reserve)')
src = (ROOT / 'docs/hikes.js').read_text()
moved = []
for hid, r in res.items():
    b = r.get('best')
    if not b or hid in KEEP_OURS or not GOOD.match(b['kind']) or b['d'] > 7000 or b['d'] < 60:
        continue
    pat = re.compile(r"(\{id:'%s',.*?lat:)([-\d.]+)(,lon:)([-\d.]+)" % re.escape(hid))
    src, n = pat.subn(lambda m: f"{m[1]}{b['lat']:.4f}{m[3]}{b['lon']:.4f}", src, count=1)
    if n: moved.append((hid, b['d'], b['kind']))
(ROOT / 'docs/hikes.js').write_text(src)
for m in sorted(moved, key=lambda x: -x[1]): print(f'{m[0]:13} moved {m[1]:5} m  ({m[2]})')
print(len(moved), 'moved')
