#!/usr/bin/env python3
"""Check each hike's destination point against OpenStreetMap (Overpass API).

For every hike, search OSM for its named feature near our coordinate and report how far off
we are. Writes tools/verify-results.json; with --apply, moves coordinates (and elevation, when
OSM has one) onto confident matches in docs/hikes.js.
"""
import json, math, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HIKES = ROOT / 'docs' / 'hikes.js'
OUT = ROOT / 'tools' / 'verify-results.json'
API = 'https://overpass-api.de/api/interpreter'

KEY = {
 'elk-rock':'Elk Rock Island','tryon':'Tryon Creek','talbert':'(Mount|Mt\\.?) Talbert','scouters':'Scouters',
 'powell':'Powell Butte','tabor':'(Mount|Mt\\.?) Tabor','oaks':'Oaks Bottom','council':'Council Crest',
 'hoyt':'Hoyt Arboretum','pittock':'Pittock Mansion','maple':'Maple Trail','leif':'Leif Erikson',
 'cooper':'Cooper Mountain','thnp':'Tualatin Hills Nature','tnwr':'Tualatin River National Wildlife',
 'graham':'Graham Oaks','marysyoung':'Mary S\\.? Young','camassia':'Camassia','smithbybee':'Smith (and|&) Bybee',
 'sandydelta':'Sandy River Delta','oxbow':'Oxbow','mciver':'McIver','champoeg':'Champoeg','warrior':'Warrior Rock',
 'hagg':'Hagg Lake','stub':'Stub Stewart','buxton':'Buxton','lacamas':'Lacamas Lake','moulton':'Moulton Falls',
 'latourell':'Latourell Falls','shepperds':'Shepperd','bridalveil':'Bridal Veil Falls','angels':'Angel.?s Rest',
 'devils':'Devil.?s Rest','wahkeena':'Wahkeena Falls','multnomah':'Multnomah Falls','larch':'Sherrard Point',
 'horsetail':'Ponytail Falls','triple':'Triple Falls','elowah':'Elowah Falls','wahclella':'Wahclella Falls',
 'punchbowl':'Punch ?[Bb]owl Falls','tunnel':'Tunnel Falls','drycreek':'Dry Creek Falls',
 'starvation':'Starvation Creek Falls','defiance':'(Mount|Mt\\.?) Defiance','mitchell':'Mitchell Point',
 'mosier':'Twin Tunnels','rowena':'Rowena','mccall':'McCall Point','capehorn':'Cape Horn','beacon':'Beacon Rock',
 'hamilton':'Hamilton Mountain','table':'Table Mountain','dog':'Dog Mountain','wind':'Wind Mountain',
 'coyote':'Coyote Wall','catherine':'Catherine Creek','fallscreek':'Falls Creek Falls','panther':'Panther Creek Falls',
 'siouxon':'Siouxon','silverstar':'Silver Star Mountain','harrys':'Harry.?s Ridge','apecave':'Ape Cave',
 'lavacanyon':'Lava Canyon','lewisriver':'Lewis River Falls','ramona':'Ramona Falls','mcneil':'McNeil Point',
 'bald':'Bald Mountain','burnt':'Burnt Lake','paradise':'Paradise Park','zigzag':'Zigzag Canyon','silcox':'Silcox',
 'littlezig':'Little Zigzag Falls','mirror':'Mirror Lake','trillium':'Trillium Lake','twinlakes':'Twin Lakes',
 'umbrella':'Umbrella Falls','elkmeadows':'Elk Meadows','tamanawas':'Tamanawas','cooperspur':'Cooper Spur',
 'lostlake':'Lost Lake','wildwood':'Wildwood','salmonriver':'Salmon River','lookoutmtn':'Lookout Mountain',
 'kings':'Kings Mountain','elk':'Elk Mountain','university':'University Falls','saddle':'Saddle Mountain',
 'ecola':'Indian Beach','tillamookhead':'Tillamook Head','falcon':'Cape Falcon','neahkahnie':'Neahkahnie Mountain',
 'munson':'Munson Creek Falls','lookout':'Cape Lookout','cascadehead':'Cascade Head','godsthumb':'God.?s Thumb|The Knoll',
 'driftcreek':'Drift Creek Falls','silverfalls':'South Falls','abiqua':'Abiqua Falls','shellburg':'Shellburg Falls',
 'opal':'Opal Pool|Jawbone Flats','henline':'Henline Falls','bagby':'Bagby','smith':'Misery Ridge',
}

SEARCH = {
 'larch':'Sherrard Point','horsetail':'Ponytail Falls','mosier':'Mosier Twin Tunnels','rowena':'Rowena Crest',
 'silverfalls':'South Falls','opal':'Opal Pool','smith':'Misery Ridge','ecola':'Indian Beach','council':'Council Crest',
 'maple':'Maple Trail','thnp':'Tualatin Hills Nature Park','tnwr':'Tualatin River National Wildlife Refuge',
 'champoeg':'Champoeg','mciver':'Milo McIver','stub':'Stub Stewart','buxton':'Buxton Trestle','hagg':'Hagg Lake',
 'lewisriver':'Lower Lewis River Falls','twinlakes':'Upper Twin Lake','oaks':'Oaks Bottom','talbert':'Mount Talbert',
 'tabor':'Mount Tabor','defiance':'Mount Defiance','smithbybee':'Smith and Bybee Wetlands','siouxon':'Siouxon Creek',
 'wahkeena':'Wahkeena Falls','tunnel':'Tunnel Falls','godsthumb':"God's Thumb",'harrys':"Harry's Ridge",
 'devils':"Devil's Rest",'angels':"Angel's Rest",'shepperds':"Shepperd's Dell",'mitchell':'Mitchell Point',
 'cooperspur':'Cooper Spur','silcox':'Silcox Hut','zigzag':'Zigzag Canyon','salmonriver':'Salmon River',
 'warrior':'Warrior Rock','sandydelta':'Sandy River Delta','oxbow':'Oxbow Regional Park','tryon':'Tryon Creek',
}

def prio(c):
    cat, typ = c.get('category'), c.get('type')
    if cat in ('natural',) or (cat == 'waterway' and typ == 'waterfall'): return 0
    if cat in ('tourism', 'historic', 'man_made', 'amenity'): return 1
    if cat in ('leisure', 'boundary', 'place'): return 2
    return 3

def dist_m(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(x))

def query(text, lat, lon):
    vb = f'{lon-0.25},{lat+0.18},{lon+0.25},{lat-0.18}'
    qs = urllib.parse.urlencode({'q': text, 'format': 'jsonv2', 'limit': 10, 'viewbox': vb, 'bounded': 1})
    for attempt in range(3):
        try:
            req = urllib.request.Request('https://nominatim.openstreetmap.org/search?' + qs, headers={'User-Agent': 'trail-post-datacheck/1.0'})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception:
            time.sleep(5 + attempt * 5)
    return None

def main():
    src = HIKES.read_text()
    hikes = [dict(id=m[1], lat=float(m[2]), lon=float(m[3]), elev=int(m[4]))
             for m in re.finditer(r"\{id:'([^']+)',name:.*?lat:([-\d.]+),lon:([-\d.]+),elev:(\d+)", src)]
    prev = json.loads(OUT.read_text()) if OUT.exists() and '--fresh' not in sys.argv else {}
    res = dict(prev)
    for h in hikes:
        if h['id'] in res and res[h['id']].get('ok') is not None:
            continue
        name = re.search(r"id:'%s',name:(['\"])(.*?)\1" % re.escape(h['id']), src).group(2).replace("\\'", "'")
        els = query(SEARCH.get(h['id'], name), h['lat'], h['lon'])
        if els is None:
            res[h['id']] = {'ok': None, 'note': 'query failed'}; print(h['id'], 'FAILED'); continue
        cands = [{'name': e.get('name'), 'lat': float(e['lat']), 'lon': float(e['lon']), 'prio': prio(e),
                  'kind': f"{e.get('category')}={e.get('type')}", 'd': round(dist_m(h['lat'], h['lon'], float(e['lat']), float(e['lon'])))} for e in els]
        cands.sort(key=lambda c: (c['prio'], c['d']))
        best = cands[0] if cands else None
        res[h['id']] = {'ok': bool(best), 'ours': [h['lat'], h['lon'], h['elev']], 'best': best, 'others': cands[1:4]}
        print(f"{h['id']:13} {('%5dm' % best['d']) if best else '  none'}  {best['kind'] if best else ''}  {best['name'] if best else ''}")
        OUT.write_text(json.dumps(res, indent=1))
        time.sleep(1.1)
    OUT.write_text(json.dumps(res, indent=1))

if __name__ == '__main__':
    main()
