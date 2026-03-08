import React, { useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Colors } from '@/constants/theme';

const { width: W, height: H } = Dimensions.get('screen');
const GRID_SIZE = 40;

export default function CartesianBackground() {
  const verticals = useMemo(() => {
    const lines = [];
    for (let x = GRID_SIZE; x < W; x += GRID_SIZE) {
      lines.push(x);
    }
    return lines;
  }, []);

  const horizontals = useMemo(() => {
    const lines = [];
    for (let y = GRID_SIZE; y < H * 2; y += GRID_SIZE) {
      lines.push(y);
    }
    return lines;
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {verticals.map((x) => (
        <View
          key={`v-${x}`}
          style={[styles.vLine, { left: x }]}
        />
      ))}
      {horizontals.map((y) => (
        <View
          key={`h-${y}`}
          style={[styles.hLine, { top: y }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  vLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: Colors.gridLine,
  },
  hLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.gridLine,
  },
});
