import React, { useEffect, useRef } from 'react';
import { View, Image, Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect, Circle, Path } from 'react-native-svg';
import { CELESTIAL_BG, CELESTIAL_SPIN, GOLD, GOLD_GLOW, DISC_OPACITY, TWINKLE_COUNT } from '../constants/celestial';

// the layers were drawn on a 1200 x 1200 canvas centred on (600, 600).
// every size below is in those canvas units; `size` scales them to the screen.
const CANVAS = 1200;
const LAYERS = {
  disc: { src: require('../assets/celestial/chart-disc.png'), w: 560, h: 560, opacity: DISC_OPACITY }, // shrunk to sit inside the inner ring, faded
  outer: { src: require('../assets/celestial/outer-ring.png'), w: 1200, h: 1200, opacity: 1 },
  inner: { src: require('../assets/celestial/inner-ring.png'), w: 783, h: 783, opacity: 1 },
  star: { src: require('../assets/celestial/star.png'), w: 407, h: 472, opacity: 1 },
};

// one layer that turns forever. runs on the native driver, so it keeps
// moving smoothly even when the JS thread is busy (flicks, socket traffic).
function SpinningLayer({ layer, degPerSec, k, size }) {
  const turn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!degPerSec) return undefined;
    const duration = Math.abs(360 / degPerSec) * 1000;
    turn.setValue(0);
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
      { resetBeforeIteration: true }
    );
    loop.start();
    return () => loop.stop();
  }, [degPerSec, turn]);

  const w = layer.w * k;
  const h = layer.h * k;
  const rotate = degPerSec
    ? turn.interpolate({ inputRange: [0, 1], outputRange: degPerSec > 0 ? ['0deg', '360deg'] : ['0deg', '-360deg'] })
    : '0deg';

  return (
    <Animated.Image
      source={layer.src}
      fadeDuration={0}
      resizeMode="contain"
      style={{
        position: 'absolute',
        left: (size - w) / 2,
        top: (size - h) / 2,
        width: w,
        height: h,
        opacity: layer.opacity,
        transform: [{ rotate }],
      }}
    />
  );
}

// the crimson backdrop: a radial glow centred on the star
export function CelestialBackground({ cx, cy, width, height }) {
  const [c1, c2, c3] = CELESTIAL_BG;
  const r = Math.max(width, height) * 0.75;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="celBg" cx={cx} cy={cy} r={r} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="0.45" stopColor={c2} />
          <Stop offset="1" stopColor={c3} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} fill="url(#celBg)" />
    </Svg>
  );
}

// soft gold light behind the star, breathing slowly
function StarHalo({ size, k }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const r = 300 * k;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="starHalo" cx={size / 2} cy={size / 2} r={r} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={GOLD} stopOpacity={GOLD_GLOW} />
            <Stop offset="0.45" stopColor={GOLD} stopOpacity={GOLD_GLOW * 0.35} />
            <Stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="url(#starHalo)" />
      </Svg>
    </Animated.View>
  );
}

// one four-point sparkle that fades in and out
function Twinkle({ x, y, r, delay, period }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [t, delay, period]);
  const d = `M${r} 0 Q${r} ${r} ${r * 2} ${r} Q${r} ${r} ${r} ${r * 2} Q${r} ${r} 0 ${r} Q${r} ${r} ${r} 0Z`;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.75] }) }}
    >
      <Svg width={r * 2} height={r * 2}><Path d={d} fill={GOLD} /></Svg>
    </Animated.View>
  );
}

// faint gold sparkles scattered over the background (fixed pattern, so it never reshuffles)
export function CelestialTwinkles({ width, height }) {
  const items = React.useMemo(() => {
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    return Array.from({ length: TWINKLE_COUNT }).map(() => ({
      x: 14 + rnd() * (width - 28),
      y: 40 + rnd() * (height - 80),
      r: 3 + rnd() * 4.5,
      delay: Math.floor(rnd() * 4000),
      period: 1600 + Math.floor(rnd() * 2200),
    }));
  }, [width, height]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((it, i) => <Twinkle key={i} {...it} />)}
    </View>
  );
}

// the whole stage: disc, outer ring, inner ring, star — all centred on (cx, cy).
// `size` is the on-screen width of the 1200-unit canvas.
export function CelestialStage({ cx, cy, size }) {
  const k = size / CANVAS;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size }}
    >
      <SpinningLayer layer={LAYERS.disc} degPerSec={CELESTIAL_SPIN.disc} k={k} size={size} />
      <SpinningLayer layer={LAYERS.outer} degPerSec={CELESTIAL_SPIN.outer} k={k} size={size} />
      <SpinningLayer layer={LAYERS.inner} degPerSec={CELESTIAL_SPIN.inner} k={k} size={size} />
      <StarHalo size={size} k={k} />
      <SpinningLayer layer={LAYERS.star} degPerSec={0} k={k} size={size} />
    </View>
  );
}
