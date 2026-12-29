import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../data';

export function AppFrame({ children, backgroundColor = colors.bg }: { children: React.ReactNode; backgroundColor?: string }) {
  return (
    <View style={styles.viewport}>
      <View style={[styles.screen, { backgroundColor }, Platform.OS === 'web' && styles.webScreen]}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
          {children}
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#ECEAF2',
  },
  screen: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  webScreen: {
    maxWidth: 430,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E4E0ED',
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
