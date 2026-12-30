import React from 'react';
import { Text, View, StyleSheet, ScrollView } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { windowWidth } from '../constants/layout';
import { GOLD } from '../constants/celestial';

// Armed files: each is a moon or star on one thin dotted chain, name and size beneath.
const NAME = '#f0dca0';
const DIM = 'rgba(233, 208, 143, 0.6)';

const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const kindForFile = (file) => {
  const name = file.name || '';
  const dot = name.lastIndexOf('.');
  if (dot > -1 && dot < name.length - 1) return name.slice(dot + 1).toUpperCase().slice(0, 4);
  if (file.mimeType) {
    if (file.mimeType.startsWith('image/')) return 'IMG';
    if (file.mimeType.startsWith('video/')) return 'VID';
  }
  return 'FILE';
};

const stem = (name) => (name || 'file').replace(/\.[^.]+$/, '');
const ITEM_W = 70;

// celestial shapes for the chain: some filled, some just outlined
const pt5 = (() => {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 4.3 : 10;
    const a = (-90 + k * 36) * Math.PI / 180;
    d += `${k ? 'L' : 'M'}${(11 + r * Math.cos(a)).toFixed(2)} ${(11 + r * Math.sin(a)).toFixed(2)} `;
  }
  return d + 'Z';
})();
const spark4 = (r) => `M11 ${11 - r} Q11 11 ${11 + r} 11 Q11 11 11 ${11 + r} Q11 11 ${11 - r} 11 Q11 11 11 ${11 - r} Z`;
const MOON = 'M15 2.6 A9.2 9.2 0 1 0 15 19.4 A7.4 7.4 0 0 1 15 2.6 Z';
const SHAPES = [
  { filled: true, draw: (f, st) => <Path d={MOON} {...f} {...st} /> }, // crescent moon
  { filled: false, draw: (f, st) => <Path d={spark4(10)} {...f} {...st} /> }, // 4-point star
  { filled: true, draw: (f, st) => <Path d={pt5} {...f} {...st} /> }, // 5-point star
  { filled: false, draw: (f, st) => <><Path d={spark4(10)} {...f} {...st} /><Path d={spark4(6)} transform="rotate(45 11 11)" {...f} {...st} /></> }, // 8-point sparkle
  { filled: false, draw: (f, st) => <Path d={MOON} {...f} {...st} /> }, // crescent moon, outline
  { filled: true, draw: (f, st) => <Path d={spark4(10)} {...f} {...st} /> }, // 4-point star, solid
  { filled: false, draw: (f, st) => <Path d={pt5} {...f} {...st} /> }, // 5-point star, outline
];
const ShapeMark = ({ index }) => {
  const sh = SHAPES[index % SHAPES.length];
  const f = { fill: sh.filled ? GOLD : 'none' };
  const st = { stroke: GOLD, strokeWidth: 1.1, strokeLinejoin: 'round' };
  return (
    <Svg width={24} height={24} viewBox="0 0 22 22">
      {sh.draw(f, st)}
    </Svg>
  );
};

// one file: a moon or star, with its name and size under it
const FileMark = ({ file, index = 0 }) => {
  const size = formatBytes(file.size ?? file.fileSize);
  return (
    <View style={{ width: ITEM_W, alignItems: 'center' }}>
      <ShapeMark index={index} />
      <Text numberOfLines={1} style={styles.name}>{stem(file.name)}</Text>
      {size ? <Text style={styles.size}>{size}</Text> : null}
    </View>
  );
};

const stagger = (i) => (i % 2 ? 9 : 0);
const BottomTray = ({ files }) => {
  if (!files.length) return null;
  const rowW = files.length * ITEM_W;
  return (
    <View pointerEvents="box-none" style={styles.trayWrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <View style={{ width: rowW }}>
          {files.length > 1 && (
            <Svg width={rowW} height={34} style={StyleSheet.absoluteFill} pointerEvents="none">
              {files.slice(1).map((_, i) => (
                <Line key={`l${i}`} x1={ITEM_W * i + ITEM_W / 2} y1={12 + stagger(i)} x2={ITEM_W * (i + 1) + ITEM_W / 2} y2={12 + stagger(i + 1)}
                  stroke={GOLD} strokeOpacity={0.55} strokeWidth={1} strokeDasharray="1,4" strokeLinecap="round" />
              ))}
            </Svg>
          )}
          <View style={{ flexDirection: 'row' }}>
            {files.map((f, i) => (
              <View key={`f-${f.name}-${i}`} style={{ marginTop: stagger(i) }}>
                <FileMark file={f} index={i} />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

// the armed files. when sending, they simply leave the tray; the dots that
// travel the drawn route (AtlasRoutes) are what you see going out.
export const DispatchManifest = ({ files, dispatching }) => {
  if (dispatching) return null;
  return <BottomTray files={files} />;
};

const styles = StyleSheet.create({
  trayWrap: { position: 'absolute', left: 0, right: 0, bottom: 26, paddingHorizontal: 20, width: windowWidth },
  name: { fontSize: 10.5, letterSpacing: 0.4, color: NAME, marginTop: 5, maxWidth: ITEM_W - 6 },
  size: { fontSize: 8.5, letterSpacing: 0.6, color: DIM, marginTop: 1 },
});
