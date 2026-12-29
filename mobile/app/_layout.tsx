import React from 'react';
import { Redirect, Stack, usePathname } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../src/data';
import { AuthSessionProvider, useAuthSession } from '../src/authSession';
import { BrandLockup } from '../src/components/BrandLockup';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthSessionProvider>
        <AuthenticatedNavigator />
      </AuthSessionProvider>
    </SafeAreaProvider>
  );
}

const publicPaths = ['/', '/index', '/role', '/login-roles', '/register', '/owner-login', '/tenant-login', '/admin-login', '/forgot'];
const protectedPaths = [
  '/owner', '/buildings', '/building', '/tenants', '/add-building', '/building-payment', '/upi-payment', '/payment-result',
  '/add-tenant', '/tenant-payment', '/upi-tenant-payment', '/receipt', '/rent-settings', '/meter', '/generate-bill', '/bill',
  '/invoices', '/invoice', '/history', '/profile', '/edit-profile', '/tenant-home', '/tenant-bills', '/tenant',
  '/admin', '/admin-payments', '/admin-payment', '/admin-owners', '/admin-owner', '/admin-buildings', '/admin-building', '/notifications',
];
const adminOnlyPaths = ['/admin', '/admin-payments', '/admin-payment', '/admin-owners', '/admin-owner', '/admin-buildings', '/admin-building'];
const ownerOnlyPaths = [
  '/owner', '/buildings', '/building', '/tenants', '/add-building', '/building-payment', '/upi-payment', '/payment-result',
  '/add-tenant', '/tenant-payment', '/upi-tenant-payment', '/receipt', '/rent-settings', '/meter', '/generate-bill', '/bill', '/tenant', '/edit-profile', '/notifications',
];

function matchesPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function AuthenticatedNavigator() {
  const pathname = usePathname();
  const { user, status, error, restoreSession } = useAuthSession();

  if (status === 'checking') {
    return <View style={styles.stateScreen}><BrandLockup compact/><ActivityIndicator color={colors.purple} style={styles.spinner}/><Text style={styles.stateText}>Checking your account…</Text></View>;
  }
  if (status === 'error') {
    return <View style={styles.stateScreen}><BrandLockup compact/><Text style={styles.errorText}>We could not verify your saved session.</Text><Text style={styles.stateText}>{error}</Text><TouchableOpacity accessibilityRole="button" onPress={() => void restoreSession()} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></TouchableOpacity></View>;
  }

  const isPublic = publicPaths.includes(pathname);
  const isProtected = protectedPaths.some((path) => matchesPath(pathname, path));
  const isOwnerOnly = ownerOnlyPaths.some((path) => matchesPath(pathname, path));
  const tenantOnly = matchesPath(pathname, '/tenant-home') || matchesPath(pathname, '/tenant-bills');
  const isAdminOnly = adminOnlyPaths.some((path) => matchesPath(pathname, path));

  if (!user && isProtected) return <Redirect href="/" />;
  if (user && isPublic) return <Redirect href={user.role === 'OWNER' ? '/owner' : user.role === 'ADMIN' ? '/admin' : '/tenant-home'} />;
  if (user && isAdminOnly && user.role !== 'ADMIN') return <Redirect href={user.role === 'OWNER' ? '/owner' : '/tenant-home'} />;
  if (user?.role === 'ADMIN' && (isOwnerOnly || tenantOnly)) return <Redirect href="/admin" />;
  if (user?.role === 'TENANT' && isOwnerOnly) return <Redirect href="/tenant-home" />;
  if (user?.role === 'OWNER' && tenantOnly) return <Redirect href="/owner" />;

  return <Stack screenOptions={{ headerShown: false, headerTintColor: colors.ink, headerStyle: { backgroundColor: colors.bg }, headerShadowVisible: false, headerTitleStyle: { fontWeight: '700' }, contentStyle: { backgroundColor: colors.bg } }} />;
}

const styles = StyleSheet.create({
  stateScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 28 },
  spinner: { marginTop: 22 },
  stateText: { color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 12, lineHeight: 19 },
  errorText: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 26 },
  retryButton: { backgroundColor: colors.purple, borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14, marginTop: 20 },
  retryText: { color: colors.white, fontWeight: '700' },
});
