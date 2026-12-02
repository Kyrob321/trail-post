// Kyle's favorites: a built-in filter set describing the hikes Kyle likes.
// Any filter key from common.js works here: cats, diffs, steeps, areas, maxRt, maxGain, maxDist, noPass, inSeason.
//   cats:   view, water, lake, summit, forest, coast, flowers
//   diffs:  Easy, Moderate, Hard
//   steeps: Gentle (under 120 ft/mi), Rolling (120–250 ft/mi), Steep (250+ ft/mi)
// Kyle's recipe: views, easy to moderate, steep to rolling, under 6 miles round trip, not too far a drive.
window.KYLE_PRESET = {
  cats: ['view'],
  diffs: ['Easy', 'Moderate'],
  steeps: ['Rolling', 'Steep'],
  maxRt: 6,
  maxDist: 25,   // "not too far of a drive": about 40 minutes
};
