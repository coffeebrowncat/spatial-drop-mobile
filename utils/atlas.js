// atlas layout: where each friend sits on the chart.
// the prototype was designed on a 390x844 phone with the star at (195,584);
// positions are kept in those units and mapped to the real screen so the
// friends always keep the same relationship to the star and the rings.
import { windowWidth, ANCHOR_X, ANCHOR_Y } from '../constants/layout';
import { CELESTIAL_SCALE } from '../constants/celestial';

const SL = [[195, 233], [130, 297], [260, 297], [130, 170], [260, 170], [195, 360], [65, 233], [325, 233], [62, 360], [328, 360]];
const TWO = [[125, 260], [265, 260]];
const THREE = [[195, 200], [115, 312], [275, 312]];
const FOUR = [[125, 190], [265, 190], [125, 312], [265, 312]];
const SHIFT_Y = -26; // lifted so there is a clear gap above the rings

const PROTO_RING_TOP = 408; // top of the outer ring in prototype units
const TOP_MARGIN = 104; // keeps friends clear of the status line and grid labels

export const stageSize = () => windowWidth * CELESTIAL_SCALE;
export const ringTop = () => ANCHOR_Y - stageSize() / 2;
const kx = () => windowWidth / 390;
const sy = () => Math.min(kx(), (ringTop() - TOP_MARGIN) / (PROTO_RING_TOP - 140));

export const markerSizeFor = (n) => Math.round((n <= 3 ? 46 : n <= 5 ? 40 : n <= 8 ? 34 : 30) * kx());

// screen positions for n friends, in order
export const atlasPositions = (n) => {
  const set = n === 2 ? TWO : n === 3 ? THREE : n === 4 ? FOUR : SL;
  const rt = ringTop();
  return Array.from({ length: Math.min(n, 10) }, (_, i) => {
    const [px, py] = set[i];
    return {
      x: ANCHOR_X + (px - 195) * kx(),
      y: rt - (PROTO_RING_TOP - (py + SHIFT_Y)) * sy(),
    };
  });
};

// where the X sits for a friend (below the ribbon)
export const routeEndFor = (pos, n) => ({ x: pos.x, y: pos.y + markerSizeFor(n) / 2 + 33 * kx() });

// bowed control point for a friend's route
export const routeControlFor = (pos, start) => {
  const side = pos.x < ANCHOR_X ? -1 : 1;
  return { x: (start.x + pos.x) / 2 + side * 34 * kx(), y: Math.min(start.y + 16, pos.y + 70 * kx()) };
};

export const routeStart = () => ({ x: ANCHOR_X, y: ringTop() + 2 });

export const gridLabels = () => {
  const k = kx();
  return { k, left: 24 * k, top: 117 };
};
