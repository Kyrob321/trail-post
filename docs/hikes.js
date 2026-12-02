// Starter trail list around Tigard / Milwaukie, Oregon.
// PROTOTYPE DATA: coordinates point at the trail's main destination (falls, summit, lake)
// and stats are approximate. The full, checked list comes later (curated + OpenStreetMap).
// tags: view, water (falls/river), lake, summit, forest, easy, hard
window.HIKES = [
  // close to home
  {id:'elk-rock',   name:'Elk Rock Island',        lat:45.4440,lon:-122.6485,elev:40,  rt:1.0, gain:30,  tags:['water','easy']},
  {id:'tryon',      name:'Tryon Creek',            lat:45.4416,lon:-122.6760,elev:250, rt:3.0, gain:300, tags:['forest','water','easy']},
  {id:'talbert',    name:'Mt Talbert',             lat:45.4322,lon:-122.5487,elev:750, rt:4.2, gain:600, tags:['forest','summit']},
  {id:'powell',     name:'Powell Butte',           lat:45.4896,lon:-122.5003,elev:630, rt:3.1, gain:400, tags:['view','summit','easy']},
  {id:'tabor',      name:'Mt Tabor',               lat:45.5118,lon:-122.5937,elev:636, rt:2.0, gain:250, tags:['view','summit','easy']},
  {id:'cooper',     name:'Cooper Mountain',        lat:45.4600,lon:-122.8600,elev:700, rt:3.0, gain:400, tags:['view','easy']},
  {id:'thnp',       name:'Tualatin Hills Nature Park',lat:45.5010,lon:-122.8370,elev:200,rt:2.0,gain:50,tags:['forest','easy']},
  {id:'hoyt',       name:'Hoyt Arboretum',         lat:45.5160,lon:-122.7150,elev:800, rt:2.5, gain:400, tags:['forest']},
  {id:'pittock',    name:'Pittock Mansion',        lat:45.5253,lon:-122.7163,elev:940, rt:4.6, gain:900, tags:['view','forest']},
  {id:'forest-pk',  name:'Forest Park Wildwood',   lat:45.5730,lon:-122.7720,elev:600, rt:5.0, gain:700, tags:['forest']},
  {id:'warrior',    name:'Warrior Rock Lighthouse',lat:45.8490,lon:-122.7880,elev:20,  rt:7.0, gain:50,  tags:['water','easy']},
  {id:'lacamas',    name:'Lacamas Lake',           lat:45.6210,lon:-122.4050,elev:200, rt:3.5, gain:200, tags:['lake','water','easy']},
  // Columbia Gorge
  {id:'oxbow',      name:'Oxbow Park',             lat:45.4975,lon:-122.2915,elev:300, rt:3.0, gain:300, tags:['water','forest','easy']},
  {id:'latourell',  name:'Latourell Falls',        lat:45.5390,lon:-122.2180,elev:600, rt:2.4, gain:620, tags:['water']},
  {id:'angels',     name:"Angel's Rest",           lat:45.5603,lon:-122.1720,elev:1600,rt:4.8, gain:1500,tags:['view','summit']},
  {id:'wahkeena',   name:'Wahkeena Falls Loop',    lat:45.5753,lon:-122.1271,elev:1200,rt:5.0, gain:1600,tags:['water','forest']},
  {id:'multnomah',  name:'Multnomah Falls',        lat:45.5762,lon:-122.1158,elev:620, rt:2.4, gain:870, tags:['water']},
  {id:'larch',      name:'Larch Mountain',         lat:45.5277,lon:-122.0868,elev:4055,rt:6.5, gain:1300,tags:['view','summit','forest']},
  {id:'horsetail',  name:'Horsetail & Ponytail Falls',lat:45.5904,lon:-122.0684,elev:300,rt:2.7,gain:500,tags:['water','easy']},
  {id:'beacon',     name:'Beacon Rock',            lat:45.6286,lon:-122.0217,elev:848, rt:1.8, gain:600, tags:['view','summit']},
  {id:'hamilton',   name:'Hamilton Mountain',      lat:45.6440,lon:-122.0050,elev:2438,rt:7.5, gain:2100,tags:['view','water','summit','hard']},
  {id:'wahclella',  name:'Wahclella Falls',        lat:45.6309,lon:-121.9535,elev:300, rt:2.0, gain:350, tags:['water','easy']},
  {id:'punchbowl',  name:'Punch Bowl Falls',       lat:45.6175,lon:-121.8930,elev:400, rt:6.8, gain:800, tags:['water','forest']},
  {id:'silverstar', name:'Silver Star Mountain',   lat:45.7477,lon:-122.2392,elev:4390,rt:5.6, gain:2100,tags:['view','summit','hard']},
  {id:'starvation', name:'Starvation Creek Falls', lat:45.6872,lon:-121.6901,elev:200, rt:0.6, gain:50,  tags:['water','easy']},
  {id:'dog',        name:'Dog Mountain',           lat:45.7090,lon:-121.7080,elev:2948,rt:6.9, gain:2800,tags:['view','summit','hard']},
  {id:'mccall',     name:'Tom McCall Point',       lat:45.6820,lon:-121.2960,elev:1722,rt:3.4, gain:1100,tags:['view','summit']},
  // Mt Hood
  {id:'ramona',     name:'Ramona Falls',           lat:45.3818,lon:-121.7779,elev:3460,rt:7.1, gain:1100,tags:['water','forest']},
  {id:'mcneil',     name:'McNeil Point',           lat:45.3956,lon:-121.7362,elev:6100,rt:10,  gain:2800,tags:['view','hard']},
  {id:'lostlake',   name:'Lost Lake',              lat:45.4970,lon:-121.8180,elev:3150,rt:3.2, gain:100, tags:['lake','view','easy']},
  {id:'tamanawas',  name:'Tamanawas Falls',        lat:45.3958,lon:-121.5784,elev:4000,rt:3.8, gain:600, tags:['water','forest']},
  {id:'mirror',     name:'Mirror Lake',            lat:45.3003,lon:-121.7862,elev:4100,rt:4.2, gain:700, tags:['lake','view']},
  {id:'trillium',   name:'Trillium Lake',          lat:45.2680,lon:-121.7370,elev:3600,rt:2.0, gain:50,  tags:['lake','view','easy']},
  {id:'zigzag',     name:'Zigzag Canyon',          lat:45.3270,lon:-121.7330,elev:5900,rt:4.4, gain:1100,tags:['view']},
  // south & valley
  {id:'silverfalls',name:'Trail of Ten Falls',     lat:44.8783,lon:-122.6582,elev:1300,rt:7.2, gain:1100,tags:['water','forest']},
  {id:'opal',       name:'Opal Creek',             lat:44.8590,lon:-122.2580,elev:2000,rt:7.1, gain:500, tags:['water','forest']},
  {id:'smith',      name:'Smith Rock Misery Ridge',lat:44.3672,lon:-121.1406,elev:3300,rt:4.0, gain:1000,tags:['view','hard']},
  // west: Coast Range & coast
  {id:'hagg',       name:'Hagg Lake',              lat:45.4750,lon:-123.2280,elev:300, rt:13,  gain:800, tags:['lake']},
  {id:'kings',      name:'Kings Mountain',         lat:45.6047,lon:-123.5166,elev:3226,rt:5.4, gain:2500,tags:['view','summit','hard']},
  {id:'saddle',     name:'Saddle Mountain',        lat:45.9627,lon:-123.6889,elev:3288,rt:5.0, gain:1600,tags:['view','summit','hard']},
  {id:'neahkahnie', name:'Neahkahnie Mountain',    lat:45.7381,lon:-123.9370,elev:1631,rt:3.0, gain:900, tags:['view','summit','water']},
  {id:'lookout',    name:'Cape Lookout',           lat:45.3410,lon:-124.0570,elev:800, rt:5.0, gain:800, tags:['view','water']},
  {id:'cascadehead',name:'Cascade Head',           lat:45.0580,lon:-123.9960,elev:1200,rt:6.8, gain:1200,tags:['view','water']},
  // north
  {id:'harrys',     name:"Harry's Ridge",          lat:46.2770,lon:-122.2160,elev:4300,rt:8.0, gain:1300,tags:['view','lake']},
];

// Big peaks drawn as landmarks (not hikes) so she can get her bearings
window.PEAKS = [
  {name:'Mt Hood',      lat:45.3736,lon:-121.6960,elev:11240},
  {name:'Mt St Helens', lat:46.1912,lon:-122.1944,elev:8363},
  {name:'Mt Adams',     lat:46.2024,lon:-121.4909,elev:12281},
  {name:'Mt Jefferson', lat:44.6743,lon:-121.7995,elev:10497},
  {name:'Mt Rainier',   lat:46.8523,lon:-121.7603,elev:14410},
];
