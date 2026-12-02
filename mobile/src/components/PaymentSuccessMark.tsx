import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function PaymentSuccessMark() {
  return (
    <View style={styles.stage} accessibilityLabel="Demo payment success">
      <View style={[styles.spark, styles.sparkTop]} />
      <View style={[styles.spark, styles.sparkSide]} />
      <View style={styles.circle}><Text style={styles.check}>✓</Text></View>
      <View style={[styles.spark, styles.sparkBottom]} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  circle: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#36B86A', alignItems: 'center', justifyContent: 'center', shadowColor: '#168747', shadowOpacity: 0.2, shadowRadius: 10, elevation: 4 },
  check: { color: '#fff', fontSize: 40, fontWeight: '700', lineHeight: 46 },
  spark: { position: 'absolute', width: 3, height: 12, borderRadius: 2, backgroundColor: '#98D92E' },
  sparkTop: { top: 2, left: 47, transform: [{ rotate: '-25deg' }] },
  sparkSide: { right: 4, top: 43, backgroundColor: '#FFB429', transform: [{ rotate: '55deg' }] },
  sparkBottom: { bottom: 4, left: 19, backgroundColor: '#38B8DC', transform: [{ rotate: '35deg' }] },
});
