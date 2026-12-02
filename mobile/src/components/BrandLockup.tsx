import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../data';

type BrandLockupProps = { inverse?: boolean; compact?: boolean };

export function BrandLockup({ inverse = false, compact = false }: BrandLockupProps) {
  const color = inverse ? colors.white : colors.purple;
  return (
    <View style={[styles.lockup, compact && styles.compact]} accessibilityLabel="RentEase">
      <View style={[styles.mark, compact && styles.compactMark]}>
        <View style={[styles.roofLeft, { borderColor: color }]} />
        <View style={[styles.roofRight, { borderColor: color }]} />
        <View style={[styles.house, { borderColor: color }]}>
          <View style={[styles.window, { borderColor: color }]} />
          <View style={[styles.door, { backgroundColor: color }]} />
        </View>
      </View>
      <Text style={[styles.wordmark, { color }, compact && styles.compactWordmark]}>RentEase</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { alignItems: 'center', justifyContent: 'center' },
  compact: { flexDirection: 'row', gap: 9 },
  mark: { width: 72, height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  compactMark: { width: 38, height: 32, marginBottom: 0, transform: [{ scale: 0.55 }] },
  roofLeft: { position: 'absolute', top: 14, left: 12, width: 30, height: 3, borderTopWidth: 3, transform: [{ rotate: '-45deg' }] },
  roofRight: { position: 'absolute', top: 14, right: 12, width: 30, height: 3, borderTopWidth: 3, transform: [{ rotate: '45deg' }] },
  house: { position: 'absolute', top: 24, width: 42, height: 27, borderWidth: 3, borderTopWidth: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, alignItems: 'flex-start', justifyContent: 'flex-start' },
  window: { width: 9, height: 9, borderWidth: 2, marginTop: 4, marginLeft: 5 },
  door: { position: 'absolute', width: 8, height: 14, right: 6, bottom: 0, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  wordmark: { fontSize: 29, fontWeight: '800', letterSpacing: -0.8 },
  compactWordmark: { fontSize: 21 },
});
