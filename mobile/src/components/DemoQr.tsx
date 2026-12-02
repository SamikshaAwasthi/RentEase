import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../data';

const pattern = [
  '1111110101111', '1000010101001', '1011010111101', '1011010101101', '1011010110101',
  '1000010101001', '1111110101111', '0000001010000', '1110101110101', '0101110001010',
  '1010011110101', '0111100101110', '1111110100101',
];

export function DemoQr() {
  return (
    <View style={styles.wrap}>
      <View style={styles.code} accessibilityLabel="Demo QR placeholder; not scannable">
        {pattern.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.split('').map((cell, cellIndex) => <View key={cellIndex} style={[styles.cell, cell === '1' && styles.dark]} />)}
          </View>
        ))}
      </View>
      <Text style={styles.label}>DEMO QR · NOT SCANNABLE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 8 },
  code: { padding: 9, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12 },
  row: { flexDirection: 'row' },
  cell: { width: 8, height: 8, backgroundColor: colors.white },
  dark: { backgroundColor: colors.ink },
  label: { color: colors.muted, fontSize: 9, letterSpacing: 0.7, marginTop: 7, fontWeight: '700' },
});
