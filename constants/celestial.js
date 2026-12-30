// celestial look — palette + switch.
// set USE_CELESTIAL to false to go straight back to the old radar look
// (black background + SquigglyOrb). nothing else needs to change.
export const USE_CELESTIAL = true;

// maroon — the default (was crimson ['#7a1626', '#3A0A12', '#1a0508']). swap these three to try other colours:
//   wine    ['#5e1230', '#2c0818', '#12040a']
//   scarlet ['#a3141f', '#5a0a10', '#240407']
//   navy    ['#1d3a78', '#0f1f48', '#070c1e']
//   emerald ['#13624a', '#093626', '#04150e']
//   teal    ['#0f6f78', '#07393f', '#031618']
export const CELESTIAL_BG = ['#5a1022', '#2e0912', '#120408']; // maroon

// degrees per second. star never turns (its lighting is baked in).
export const CELESTIAL_SPIN = {
  disc: -1.2, // chart disc, very slow, counter-clockwise
  outer: 4, // outer ring, clockwise
  inner: -6, // inner ring, counter-clockwise
};

// how big the whole stage is, as a fraction of the screen width.
// 1.0 = ring almost touches the corner frame. 0.9 sits just inside the frame.
export const CELESTIAL_SCALE = 0.9;

// the gold that makes it pop
export const GOLD = '#E9D08F';
export const GOLD_GLOW = 0.34; // 0..1, strength of the halo behind the star
export const DISC_OPACITY = 0.5; // chart disc, behind the star
export const TWINKLE_COUNT = 18; // faint gold sparkles in the background

// DEV ONLY: start the app straight on the radar screen, skipping intro/login/pin.
// handy while tuning the look (no peers will show, since nothing connects).
// set back to false before sharing the app with anyone.
export const DEV_JUMP_TO_RADAR = false;

// ---- atlas friends (the portolan-chart radar) ----
// friends are drawn as portraits in a dotted ring with a ribbon name, on a faint
// coordinate grid with rhumb lines fanning out from the star. set to false to
// fall back to the old orbs.
export const USE_ATLAS = true;
// DEV ONLY: show this many made-up friends (0 = real peers only, max 10).
// lets you see the layout on your own without anyone else connected. set back to 0 before real use.
export const DEV_FAKE_FRIENDS = 0;
export const ATLAS_RED = '#e2493b'; // the X that marks where a file is headed
