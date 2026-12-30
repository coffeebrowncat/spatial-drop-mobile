// (slider imports PanResponder further down this file)
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Line, Text as SvgText, Defs, ClipPath, Rect, G, LinearGradient, Stop } from 'react-native-svg';
import { AnimatedCircle, AnimatedPath } from './AnimatedPrimitives';
import { windowWidth, windowHeight, ANCHOR_X, ANCHOR_Y } from '../constants/layout';
import { GOLD, ATLAS_RED } from '../constants/celestial';
import { sampleBezier } from '../utils/geometry';
import { hashToUnit } from '../utils/hash';
import { markerSizeFor, routeEndFor, routeControlFor, routeStart } from '../utils/atlas';

const CREAM = '#efdcae';
const INK_BY_ID = {
  wiseOldCreep: require('../assets/avatars-ink/wiseOldCreep.png'),
  methcrackhead: require('../assets/avatars-ink/edwardScissorNOHands.png'),
  coolLadyHehe: require('../assets/avatars-ink/dontEvenJokeLad(y).png'),
  roidedDudeWithBow: require('../assets/avatars-ink/roidedDudeWithBow.png'),
  hijabiNinja: require('../assets/avatars-ink/hijabiNinja.png'),
  punkRockEntity: require('../assets/avatars-ink/punkRockEntity.png'),
  ancientKarateLady: require('../assets/avatars-ink/ancientKarateLady.png'),
  mrMime: require('../assets/avatars-ink/mr.mime.png'),
  creepyChild: require('../assets/avatars-ink/creepyChild.png'),
};
const INK_IDS = Object.keys(INK_BY_ID);
const inkFor = (peer) => INK_BY_ID[peer.avatarId] || INK_BY_ID[INK_IDS[Math.floor(hashToUnit(peer.deviceId + 'ink') * INK_IDS.length)]];

// made-up friends for testing the layout alone
const FAKE_NAMES = ['ayesha', 'studio-mac', 'hamza', 'sara', 'zayn', 'noor', 'bilal', 'mina', 'omar', 'lina'];
export const makeFakePeers = (n) =>
  Array.from({ length: Math.min(n, 10) }, (_, i) => ({
    deviceId: `fake-${i}`,
    label: FAKE_NAMES[i],
    avatarId: INK_IDS[[2, 7, 6, 0, 5, 4, 8, 1, 3, 5][i] % INK_IDS.length],
  }));

// ---- background: a proper lat/long graticule, centred on the star ----
// the star sits on the origin (35°N 75°E). square cells, 2 degrees each way,
// solid hairlines with a + at every crossing, and degree labels on the
// top edge (longitude) and the left and right edges (latitude).
export const AtlasGrid = () => {
  const k = windowWidth / 390;
  const s = 56 * k; // one 2-degree cell
  const top = 66; // grid starts just under the status bar and settings button
  const ringTop = ANCHOR_Y - (windowWidth * 0.9) / 2;
  const ringBottom = ANCHOR_Y + (windowWidth * 0.9) / 2;
  const mMax = Math.ceil(Math.max(ANCHOR_X, windowHeight) / s) + 1;
  // strongest at the top, fading to almost nothing near the bottom
  const fade = (y) => Math.pow(Math.max(0, 1 - (y - top) / (windowHeight - top)), 0.9) * 0.9 + 0.1;
  const xs = [];
  const ys = [];
  for (let m = -mMax; m <= mMax; m++) {
    const x = ANCHOR_X + m * s;
    if (x > 12 * k && x < windowWidth - 12 * k) xs.push({ x, lon: 75 + 2 * m });
    const y = ANCHOR_Y + m * s;
    if (y > top + 10 && y < windowHeight - 30) ys.push({ y, lat: 35 - 2 * m });
  }
  const els = [];
  const stops = [0, 0.2, 0.4, 0.6, 0.8, 1].map((o) => ({ o, a: 0.04 * fade(top + o * (windowHeight - top)) }));
  xs.forEach(({ x, lon }, i) => {
    els.push(<Line key={`v${i}`} x1={x} y1={top} x2={x} y2={windowHeight} stroke="url(#gridFade)" strokeWidth={0.7} />);
    els.push(<Line key={`vt${i}`} x1={x} y1={top} x2={x} y2={top + 6} stroke={GOLD} strokeOpacity={0.2} strokeWidth={0.8} />);
    if (x < windowWidth - 64 * k) els.push(<SvgText key={`vl${i}`} x={x} y={top - 5} fill={GOLD} fillOpacity={0.28} fontSize={8} textAnchor="middle">{`${lon}°E`}</SvgText>);
  });
  ys.forEach(({ y, lat }, i) => {
    const f = fade(y);
    els.push(<Line key={`h${i}`} x1={0} y1={y} x2={windowWidth} y2={y} stroke={GOLD} strokeOpacity={0.04 * f} strokeWidth={0.7} />);
    els.push(<Line key={`ht${i}`} x1={0} y1={y} x2={6} y2={y} stroke={GOLD} strokeOpacity={0.2 * f} strokeWidth={0.8} />);
    els.push(<Line key={`hr${i}`} x1={windowWidth - 6} y1={y} x2={windowWidth} y2={y} stroke={GOLD} strokeOpacity={0.2 * f} strokeWidth={0.8} />);
    if (y < ringTop - 4 || y > ringBottom + 4) {
      els.push(<SvgText key={`hl${i}`} x={9} y={y - 3} fill={GOLD} fillOpacity={0.28 * f} fontSize={8}>{`${lat}°N`}</SvgText>);
      els.push(<SvgText key={`hm${i}`} x={windowWidth - 9} y={y - 3} fill={GOLD} fillOpacity={0.28 * f} fontSize={8} textAnchor="end">{`${lat}°N`}</SvgText>);
    }
    let c = '';
    xs.forEach(({ x }) => { c += `M${x - 3} ${y}L${x + 3} ${y}M${x} ${y - 3}L${x} ${y + 3}`; });
    els.push(<Path key={`c${i}`} d={c} stroke={GOLD} strokeOpacity={0.12 * f} strokeWidth={0.7} fill="none" />);
  });
  return (
    <Svg width={windowWidth} height={windowHeight} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="gridFade" gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={windowHeight}>
          {stops.map((st) => <Stop key={st.o} offset={st.o} stopColor={GOLD} stopOpacity={st.a} />)}
        </LinearGradient>
      </Defs>
      {els}
    </Svg>
  );
};

// ---- routes: only drawn while you are aiming, plus the strike itself ----
// rendered INSIDE the screen's main <Svg>
export const AtlasRoutes = ({ peers, positions, targetIds, strikeTargets, boomAnim, dotCount = 1 }) => {
  const start = routeStart();
  const n = peers.length;
  const els = [];
  peers.forEach((peer, i) => {
    const pos = positions[i];
    if (!pos) return;
    const ctrl = routeControlFor(pos, start);
    const end = routeEndFor(pos, n);
    if (targetIds.includes(peer.deviceId)) {
      els.push(
        <Path key={`rt-${peer.deviceId}`} d={`M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`}
          fill="none" stroke={GOLD} strokeWidth={1.2} strokeOpacity={0.6} strokeDasharray="1,5" strokeLinecap="round" />,
        <Line key={`xa-${peer.deviceId}`} x1={end.x - 4} y1={end.y - 4} x2={end.x + 4} y2={end.y + 4} stroke={ATLAS_RED} strokeWidth={1.8} strokeLinecap="round" />,
        <Line key={`xb-${peer.deviceId}`} x1={end.x + 4} y1={end.y - 4} x2={end.x - 4} y2={end.y + 4} stroke={ATLAS_RED} strokeWidth={1.8} strokeLinecap="round" />
      );
    }
    if (strikeTargets && strikeTargets.includes(peer.deviceId)) {
      // same start / control / end as the dotted aiming line, so the beam rides it exactly
      const d = `M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`;
      const bez = sampleBezier(start, ctrl, end, 24);
      let len = 0;
      for (let k = 1; k < bez.x.length; k++) len += Math.hypot(bez.x[k] - bez.x[k - 1], bez.y[k] - bez.y[k - 1]);
      len = Math.max(len * 1.04, 1);
      els.push(
        <AnimatedPath key={`st-${peer.deviceId}`} d={d} fill="none" stroke={GOLD} strokeWidth={2} strokeLinecap="round"
          strokeDasharray={[len, len]}
          strokeDashoffset={boomAnim.interpolate({ inputRange: [0, 1], outputRange: [len, 0] })}
          opacity={boomAnim.interpolate({ inputRange: [0, 0.05, 0.9, 1], outputRange: [0, 0.9, 0.9, 0] })} />,
        ...Array.from({ length: Math.max(1, Math.min(dotCount, 6)) }, (_, k) => {
          // one dot per file, each setting off a beat after the last, all on the drawn route
          const delay = k * 0.07;
          const span = 1 - delay;
          const inp = [0, ...bez.input.map((v) => delay + 0.0001 + v * (span - 0.0001))];
          const fade = [0, delay + 0.0001, delay + 0.05 * span, delay + 0.85 * span, delay + 0.95 * span];
          return (
            <AnimatedCircle key={`sc-${peer.deviceId}-${k}`}
              cx={boomAnim.interpolate({ inputRange: inp, outputRange: [bez.x[0], ...bez.x] })}
              cy={boomAnim.interpolate({ inputRange: inp, outputRange: [bez.y[0], ...bez.y] })}
              r={4.2} fill="#f3e3a8"
              opacity={boomAnim.interpolate({ inputRange: fade, outputRange: [0, 0, 1, 1, 0] })} />
          );
        }),
        <AnimatedCircle key={`sr-${peer.deviceId}`} cx={end.x} cy={end.y}
          r={boomAnim.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0, 8, 34] })}
          fill="none" stroke="#f3e3a8" strokeWidth={2.2}
          opacity={boomAnim.interpolate({ inputRange: [0, 0.85, 0.95, 1], outputRange: [0, 0, 0.9, 0] })} />
      );
    }
  });
  return <>{els}</>;
};

// ---- one friend: portrait, dotted ring that turns slowly, ribbon name ----
const Marker = ({ peer, pos, size, n, index, active }) => {
  const spin = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const seed = hashToUnit(peer.deviceId + 'atlas');
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 38000 + seed * 20000, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 3200 + seed * 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 3200 + seed * 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [peer.deviceId]);

  const ringBox = size + 22;
  const label = (peer.label || '').slice(0, 12);
  const rw = label.length * 5.6 + 30;
  const lit = active;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: pos.x - ringBox / 2, top: pos.y - ringBox / 2, width: ringBox, height: ringBox,
        alignItems: 'center', justifyContent: 'center',
        transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [-2.5, 2.5] }) }],
      }}
    >
      <Animated.View style={{ position: 'absolute', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={ringBox} height={ringBox}>
          <Circle cx={ringBox / 2} cy={ringBox / 2} r={size / 2 + 7} fill="none" stroke={lit ? '#f6e7b4' : GOLD} strokeOpacity={lit ? 0.95 : 0.9}
            strokeWidth={1.6} strokeDasharray="1.5,4.5" strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: lit ? '#f6e6b8' : CREAM, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={inkFor(peer)} style={{ width: size * 0.86, height: size * 0.86 }} resizeMode="contain" />
      </View>
      <View style={{ position: 'absolute', top: ringBox / 2 + size / 2 + 8, width: rw, height: 16, alignItems: 'center' }}>
        <Svg width={rw} height={16}>
          <Path d={`M1 2 L${rw - 1} 2 L${rw - 6} 8 L${rw - 1} 14 L1 14 L6 8 Z`} fill="#2a0a12" stroke={GOLD} strokeWidth={1} strokeOpacity={lit ? 1 : 0.85} />
          <SvgText x={rw / 2} y={11} fill="#f0dca0" fontSize={8.5} letterSpacing={1} textAnchor="middle">{label}</SvgText>
        </Svg>
      </View>
    </Animated.View>
  );
};

// rendered AFTER the main <Svg>, as ordinary views (touches pass through)
export const AtlasMarkers = ({ peers, positions, targetIds, incomingFromId }) => {
  const n = peers.length;
  const size = markerSizeFor(n);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {peers.map((peer, i) => positions[i] && (
        <Marker key={peer.deviceId} peer={peer} pos={positions[i]} size={size} n={n} index={i}
          active={targetIds.includes(peer.deviceId) || incomingFromId === peer.deviceId} />
      ))}
    </View>
  );
};

// DEV ONLY: drag to try 1-10 made-up friends (shown while DEV_FAKE_FRIENDS > 0)
import { PanResponder, Text as RNText } from 'react-native';
export const FriendCountSlider = ({ value, onChange }) => {
  const W = 240;
  const valRef = useRef(value);
  valRef.current = value;
  const startRef = useRef(value);
  const step = W / 9;
  const clamp = (v) => Math.max(1, Math.min(10, Math.round(v)));
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const v = clamp(1 + e.nativeEvent.locationX / step);
        startRef.current = v;
        if (v !== valRef.current) onChange(v);
      },
      onPanResponderMove: (e, g) => {
        const v = clamp(startRef.current + g.dx / step);
        if (v !== valRef.current) onChange(v);
      },
    })
  ).current;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 34, alignItems: 'center' }}>
      <RNText style={{ color: GOLD, opacity: 0.7, fontSize: 10, letterSpacing: 2, marginBottom: 6 }}>{`FRIENDS  ${value}`}</RNText>
      <View {...pan.panHandlers} style={{ width: W + 40, height: 36, alignItems: 'center', justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ width: W, height: 36, justifyContent: 'center' }}>
          <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: GOLD, opacity: 0.45 }} />
          {Array.from({ length: 10 }, (_, i) => (
            <View key={i} style={{ position: 'absolute', left: i * step - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: GOLD, opacity: 0.6 }} />
          ))}
          <View style={{ position: 'absolute', left: (value - 1) * step - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: '#efdcae', borderWidth: 1.5, borderColor: GOLD }} />
        </View>
      </View>
    </View>
  );
};
