import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, findNodeHandle, Image, ImageBackground, Keyboard, KeyboardAvoidingView, Linking, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { bill, colors as c, power, tenants, total, units } from './data';
import { PropertyArtwork } from './components/PropertyArtwork';
import { AppFrame } from './components/AppFrame';
import { BrandLockup } from './components/BrandLockup';
import { PersonPortrait } from './components/PersonPortrait';
import { DemoQr } from './components/DemoQr';
import { ApiError, approveAdminPayment, createBuilding, disableAdminBuilding, getAdminBuilding, getAdminBuildings, getAdminDashboard, getAdminOwner, getAdminOwners, getAdminPayment, getAdminPaymentProof, getAdminPayments, getBuilding, getBuildingPayments, getBuildings, getBuildingStatus, getOwnerNotifications, getOwnerPaymentConfig, login, logout, markOwnerNotificationRead, readAuthToken, registerOwner, rejectAdminPayment, reenableAdminBuilding, submitBuildingPayment, updateProfile, type ApiAdminBuilding, type ApiAdminOwner, type ApiAdminOwnerDetail, type ApiAdminPayment, type ApiBuilding, type ApiOwnerNotification, type ApiOwnerPayment, type OwnerPaymentConfig } from './api';
import { useAuthSession } from './authSession';

type Kind = 'welcome'|'role'|'login-roles'|'owner-login'|'tenant-login'|'admin-login'|'register'|'forgot'|'owner'|'tenant-home'|'buildings'|'building'|'add-building'|'building-payment'|'upi-payment'|'upi-tenant-payment'|'payment-result'|'tenants'|'add-tenant'|'tenant-payment'|'receipt'|'tenant'|'rent-settings'|'meter'|'generate-bill'|'bill'|'invoices'|'invoice'|'history'|'profile'|'edit-profile'|'tenant-bills'|'notifications'|'admin'|'admin-payments'|'admin-payment'|'admin-owners'|'admin-owner'|'admin-buildings'|'admin-building';

type FormState = {
  values: Record<string, string>;
  setValues: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  registerInput: (input: React.ComponentRef<typeof TextInput> | null) => (() => void) | void;
  focusNextInput: (input: React.ComponentRef<typeof TextInput> | null) => void;
  scrollInputIntoView: (input: React.ComponentRef<typeof TextInput> | null) => void;
};
const FormContext = createContext<FormState | null>(null);

function Field({ label, placeholder, value, onChangeText, showPasswordToggle = false, returnKeyType, onSubmitEditing }: { label: string; placeholder?: string; value?: string; onChangeText?: (text: string) => void; showPasswordToggle?: boolean; returnKeyType?: 'done' | 'next' | 'search' | 'go'; onSubmitEditing?: () => void }) {
  const form = useContext(FormContext);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  useEffect(() => form?.registerInput(inputRef.current), [form?.registerInput]);
  const lower = label.toLowerCase();
  const icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'] = lower.includes('email') ? 'email-outline' : (lower.includes('phone') || lower.includes('mobile')) ? 'phone-outline' : lower.includes('password') ? 'lock-outline' : lower.includes('address') ? 'map-marker-outline' : lower.includes('reading') ? 'counter' : lower.includes('rent') || lower.includes('rate') ? 'currency-inr' : 'form-textbox';
  const isAmount = /amount|rent|rate|price|charge|payment/.test(lower);
  const keyboardType = lower.includes('email') ? 'email-address' : (lower.includes('phone') || lower.includes('mobile') ? 'phone-pad' : isAmount ? 'decimal-pad' : lower.includes('reading') || lower.includes('units') || lower.includes('floors') || lower.includes('pin') ? 'numeric' : 'default');
  return <View style={s.fieldWrap}><View style={s.inputShell}><MaterialCommunityIcons name={icon} size={17} color={c.muted} style={s.fieldIcon}/><TextInput ref={inputRef} accessibilityLabel={label} placeholder={placeholder || label} placeholderTextColor="#8D899B" value={value ?? form?.values[label] ?? ''} onChangeText={text => { form?.setValues(previous => ({ ...previous, [label]: text })); onChangeText?.(text); }} onFocus={() => form?.scrollInputIntoView(inputRef.current)} keyboardType={keyboardType} returnKeyType={returnKeyType || (lower.includes('search') ? 'search' : 'next')} blurOnSubmit={Boolean(onSubmitEditing || returnKeyType === 'done')} onSubmitEditing={() => { if (onSubmitEditing) { Keyboard.dismiss(); onSubmitEditing(); } else form?.focusNextInput(inputRef.current); }} autoCapitalize={lower.includes('email') || lower.includes('password') || lower.includes('utr') || lower.includes('transaction') ? 'none' : 'sentences'} autoCorrect={!lower.includes('email') && !lower.includes('password') && !lower.includes('utr') && !lower.includes('transaction')} secureTextEntry={lower.includes('password') && !passwordVisible} style={s.input}/>{showPasswordToggle && lower.includes('password') ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'} onPress={() => setPasswordVisible(visible => !visible)} style={s.passwordToggle}><MaterialCommunityIcons name={passwordVisible ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted}/></TouchableOpacity> : null}</View></View>;
}

const routes: Record<string,string> = {
  'Owner dashboard':'/owner', 'Buildings':'/buildings', 'My Buildings':'/buildings', 'Tenants':'/tenants', 'Bills':'/generate-bill',
  'Invoices':'/invoices', 'Profile':'/profile', 'My Bills':'/tenant-bills', 'Payment History':'/history', 'My Profile':'/profile',
};

const parentRoutes: Partial<Record<Kind, string>> = {
  role: '/',
  'login-roles': '/',
  register: '/role',
  'owner-login': '/login-roles',
  'tenant-login': '/login-roles',
  'admin-login': '/login-roles',
  notifications: '/owner',
  forgot: '/owner-login',
};

export function RentScreen({ kind }: { kind: Kind }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; status?: string }>();
  const [tab, setTab] = useState('Active');
  const [values, setValues] = useState<Record<string,string>>({});
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [buildingRecords, setBuildingRecords] = useState<ApiBuilding[]>([]);
  const [selectedBuilding, setSelectedBuilding] = useState<ApiBuilding | null>(null);
  const [paymentProof, setPaymentProof] = useState<{ uri: string; base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null>(null);
  const [ownerPaymentConfig, setOwnerPaymentConfig] = useState<OwnerPaymentConfig | null>(null);
  const [ownerPayments, setOwnerPayments] = useState<ApiOwnerPayment[]>([]);
  const [adminDashboard, setAdminDashboard] = useState<{ total_registered_owners: number; total_buildings: number; total_active_buildings: number; total_disabled_buildings: number; total_pending_activation_buildings: number; pending_payment_submissions: number; approved_payments: number; rejected_payments: number; verified_registration_collections: number; pending_payment_amount: number } | null>(null);
  const [adminPayments, setAdminPayments] = useState<ApiAdminPayment[]>([]);
  const [adminPayment, setAdminPayment] = useState<ApiAdminPayment | null>(null);
  const [adminProofUri, setAdminProofUri] = useState<string | null>(null);
  const [adminOwners, setAdminOwners] = useState<ApiAdminOwner[]>([]);
  const [adminOwner, setAdminOwner] = useState<ApiAdminOwnerDetail | null>(null);
  const [adminBuildings, setAdminBuildings] = useState<ApiAdminBuilding[]>([]);
  const [adminBuilding, setAdminBuilding] = useState<ApiAdminBuilding | null>(null);
  const [ownerNotifications, setOwnerNotifications] = useState<ApiOwnerNotification[]>([]);
  const [ownerUnreadNotifications, setOwnerUnreadNotifications] = useState(0);
  const [adminFilter, setAdminFilter] = useState<'PENDING' | 'PAID' | 'REJECTED' | 'ALL'>(params.status === 'ALL' || params.status === 'PAID' || params.status === 'REJECTED' ? params.status : 'PENDING');
  const [adminOffset, setAdminOffset] = useState(0);
  const [managementOffset, setManagementOffset] = useState(0);
  const [adminBuildingStatus, setAdminBuildingStatus] = useState<'ALL' | 'ACTIVE' | 'PENDING_ACTIVATION' | 'INACTIVE'>('ALL');
  const [adminSearchInput, setAdminSearchInput] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminTotal, setAdminTotal] = useState(0);
  const [noticeIsError, setNoticeIsError] = useState(false);
  const submitting = useRef(false);
  const buildingIdempotency = useRef<{ signature: string; key: string } | null>(null);
  const inputRegistry = useRef<React.ComponentRef<typeof TextInput>[]>([]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const registerInput = useCallback((input: React.ComponentRef<typeof TextInput> | null) => {
    if (!input || inputRegistry.current.includes(input)) return;
    inputRegistry.current.push(input);
    return () => { inputRegistry.current = inputRegistry.current.filter(item => item !== input); };
  }, []);
  const focusNextInput = useCallback((input: React.ComponentRef<typeof TextInput> | null) => {
    if (!input) { Keyboard.dismiss(); return; }
    const index = inputRegistry.current.indexOf(input);
    const nextInput = index >= 0 ? inputRegistry.current[index + 1] : undefined;
    if (nextInput) nextInput.focus();
    else Keyboard.dismiss();
  }, []);
  const scrollInputIntoView = useCallback((input: React.ComponentRef<typeof TextInput> | null) => {
    if (Platform.OS === 'web') return;
    const nativeHandle = input ? findNodeHandle(input) : null;
    if (nativeHandle != null) scrollRef.current?.scrollResponderScrollNativeHandleToKeyboard(nativeHandle, 24, true);
  }, []);
  const { user: owner, acceptLogin, updateUser, clearSession } = useAuthSession();
  const go = (path: string) => router.push(path as never);
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (owner?.role === 'OWNER' && kind === 'edit-profile') {
      router.replace('/profile' as never);
      return;
    }
    if (owner?.role === 'OWNER' && ['buildings', 'building', 'add-building', 'building-payment'].includes(kind)) {
      router.replace('/buildings' as never);
      return;
    }
    if (owner?.role === 'ADMIN') {
      if (kind !== 'admin') router.replace('/admin' as never);
      return;
    }
    if (owner) {
      const homePath = owner.role === 'OWNER' ? '/owner' : '/tenant-home';
      if ((owner.role === 'OWNER' && kind === 'owner') || (owner.role === 'TENANT' && kind === 'tenant-home')) return;
      router.replace(homePath as never);
      return;
    }
    const parentPath = parentRoutes[kind];
    if (parentPath) router.replace(parentPath as never);
  };
  useEffect(() => {
    let active = true;
    const loadScreenData = async () => {
      const isOwnerScreen = ['owner', 'buildings', 'building', 'building-payment', 'notifications'].includes(kind);
      const isAdminScreen = ['admin', 'admin-payments', 'admin-payment', 'admin-owners', 'admin-owner', 'admin-buildings', 'admin-building'].includes(kind);
      if (!owner || (!isOwnerScreen && !isAdminScreen)) return;
      if (isOwnerScreen && owner.role !== 'OWNER') return;
      if (isAdminScreen && owner.role !== 'ADMIN') return;
      const token = await readAuthToken();
      if (!token) return;
      setLoading(true);
      try {
        if (kind === 'building' || kind === 'building-payment') {
          if (!params.id) return;
          if (kind === 'building-payment') {
            const [buildingResult, configResult, paymentsResult] = await Promise.all([
              getBuildingStatus(token, String(params.id)), getOwnerPaymentConfig(token, String(params.id)), getBuildingPayments(token, String(params.id)),
            ]);
            if (active) { setSelectedBuilding(buildingResult.building); setOwnerPaymentConfig(configResult.payment); setOwnerPayments(paymentsResult.payments); }
          } else {
            const result = await getBuilding(token, String(params.id));
            if (active) setSelectedBuilding(result.building);
          }
        } else if (kind === 'notifications') {
          const result = await getOwnerNotifications(token);
          if (active) { setOwnerNotifications(result.notifications); setOwnerUnreadNotifications(result.unread); }
        } else if (kind === 'admin') {
          const result = await getAdminDashboard(token);
          if (active) setAdminDashboard(result.dashboard);
        } else if (kind === 'admin-payments') {
          const result = await getAdminPayments(token, adminFilter, 50, adminOffset, adminSearch);
          if (active) {
            setAdminTotal(result.total);
            setAdminPayments(previous => adminOffset === 0 ? result.payments : [...previous, ...result.payments]);
          }
        } else if (kind === 'admin-payment') {
          if (!params.id) return;
          const result = await getAdminPayment(token, String(params.id));
          const proof = result.payment.has_payment_proof ? await getAdminPaymentProof(token, result.payment.id) : null;
          if (active) { setAdminPayment(result.payment); setAdminProofUri(proof); }
        } else if (kind === 'admin-owners') {
          const result = await getAdminOwners(token, adminSearch, 50, managementOffset);
          if (active) { setAdminTotal(result.total); setAdminOwners(previous => managementOffset === 0 ? result.owners : [...previous, ...result.owners]); }
        } else if (kind === 'admin-owner') {
          if (!params.id) return;
          const result = await getAdminOwner(token, String(params.id));
          if (active) setAdminOwner(result.owner);
        } else if (kind === 'admin-buildings') {
          const result = await getAdminBuildings(token, adminSearch, adminBuildingStatus, 50, managementOffset);
          if (active) { setAdminTotal(result.total); setAdminBuildings(previous => managementOffset === 0 ? result.buildings : [...previous, ...result.buildings]); }
        } else if (kind === 'admin-building') {
          if (!params.id) return;
          const result = await getAdminBuilding(token, String(params.id));
          if (active) setAdminBuilding(result.building);
        } else {
          const result = await getBuildings(token);
          if (active) setBuildingRecords(result.buildings);
          if (kind === 'owner') {
            const notifications = await getOwnerNotifications(token, 1, 0);
            if (active) setOwnerUnreadNotifications(notifications.unread);
          }
        }
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          await clearSession();
          router.replace('/' as never);
        } else if (active) {
          setNoticeIsError(true);
          setNotice(error instanceof Error ? error.message : 'Could not load buildings.');
        }
      } finally { if (active) setLoading(false); }
    };
    void loadScreenData();
    return () => { active = false; };
  }, [kind, params.id, owner?.id, clearSession, router, adminFilter, adminOffset, adminSearch, adminBuildingStatus, managementOffset]);
  const action = (label: string, path?: string) => path ? go(path) : setNotice('Saved in this demo. No payment or account data was sent.');
  const heading = titleFor(kind);
  const Button = ({ label, path, secondary=false }: {label:string;path?:string;secondary?:boolean}) => <TouchableOpacity onPress={()=>action(label,path)} style={[s.button, secondary && s.buttonSecondary]}><Text style={[s.buttonText,secondary&&s.buttonTextSecondary]}>{label}</Text></TouchableOpacity>;
  const Card = ({ children, style }: {children:React.ReactNode;style?:object}) => <View style={[s.card,style]}>{children}</View>;
  const Label = ({ children }: {children:React.ReactNode}) => <Text style={s.sectionTitle}>{children}</Text>;
  const Line = ({ label, value, strong=false }: {label:string;value:string;strong?:boolean}) => <View style={[s.line, label === 'Owner ID' && s.lineStack]}><Text numberOfLines={label === 'Owner ID' ? 1 : undefined} style={[s.lineLabel,strong&&s.strong]}>{label}</Text><Text selectable={label === 'Owner ID'} style={[s.lineValue,strong&&s.strong,label === 'Owner ID' && s.lineValueWrap]}>{value}</Text></View>;

  const submitRegistration = async () => {
    const full_name = (values['Full name'] || '').trim();
    const email = (values['Email address'] || '').trim();
    const mobile_number = (values['Phone number'] || '').trim();
    const password = values.Password || '';
    if (!full_name || !email || !mobile_number || !password || !values['Confirm password']) { setNoticeIsError(true); setNotice('Please complete all required fields.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setNoticeIsError(true); setNotice('Enter a valid email address.'); return; }
    if (!/^\+?[1-9]\d{7,14}$/.test(mobile_number)) { setNoticeIsError(true); setNotice('Enter a valid mobile number.'); return; }
    if (password.length < 8) { setNoticeIsError(true); setNotice('Password must contain at least 8 characters.'); return; }
    if (password !== values['Confirm password']) { setNoticeIsError(true); setNotice('Passwords do not match.'); return; }
    if (submitting.current) return;
    submitting.current = true; setLoading(true); setNoticeIsError(false); setNotice('');
    try {
      await registerOwner({ full_name, email, mobile_number, password });
      if (Platform.OS === 'web') {
        window.alert('Registration successful. Your owner account is ready. You can now log in.');
        router.replace('/owner-login' as never);
      } else {
        Alert.alert('Registration successful', 'Your owner account is ready. You can now log in.', [{ text: 'Continue', onPress: () => router.replace('/owner-login' as never) }]);
      }
    } catch (error) { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Registration failed. Please try again.'); }
    finally { submitting.current = false; setLoading(false); }
  };

  const submitLogin = async () => {
    if (kind === 'admin-login') Keyboard.dismiss();
    const loginIdentifier = (values[kind === 'admin-login' ? 'Email or mobile number' : 'Mobile number'] || '').trim();
    const password = values.Password || '';
    if (!loginIdentifier || !password) { setNoticeIsError(true); setNotice('Enter your login ID and password.'); return; }
    if (kind === 'admin-login' && loginIdentifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginIdentifier)) {
      setNoticeIsError(true); setNotice('Enter a valid email address or mobile number.'); return;
    }
    if (kind === 'admin-login' && !loginIdentifier.includes('@') && !/^\+?[1-9]\d{7,14}$/.test(loginIdentifier)) {
      setNoticeIsError(true); setNotice('Enter a valid email address or mobile number.'); return;
    }
    if (submitting.current) return;
    submitting.current = true; setLoading(true); setNoticeIsError(false); setNotice('');
    try {
      const result = await login({ ...(kind === 'admin-login' && loginIdentifier.includes('@') ? { email: loginIdentifier } : { mobile_number: loginIdentifier }), password });
      if (!result.token || !result.user) throw new Error('The server returned an incomplete login response.');
      if (kind === 'owner-login' && result.user.role !== 'OWNER') throw new Error('This account is not an owner account.');
      if (kind === 'tenant-login' && result.user.role !== 'TENANT') throw new Error('This account is not a tenant account.');
      if (kind === 'admin-login' && result.user.role !== 'ADMIN') throw new Error('This account is not an admin account.');
      await acceptLogin(result.token, result.user);
      router.replace((kind === 'owner-login' ? '/owner' : kind === 'admin-login' ? '/admin' : '/tenant-home') as never);
    } catch (error) {
      setNoticeIsError(true);
      setNotice(kind === 'admin-login' && error instanceof ApiError && error.status === 401
        ? 'Invalid email/mobile number or password.'
        : error instanceof Error ? error.message : 'Login failed. Please try again.');
    }
    finally { submitting.current = false; setLoading(false); }
  };

  const submitProfile = async () => {
    const full_name = (values['Full name'] ?? owner?.full_name ?? '').trim();
    const email = (values['Email address'] ?? owner?.email ?? '').trim();
    const mobile_number = (values['Mobile number'] ?? owner?.mobile_number ?? '').trim();
    if (!full_name || !email || !mobile_number) { setNoticeIsError(true); setNotice('Full name, email, and mobile number are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setNoticeIsError(true); setNotice('Enter a valid email address.'); return; }
    if (!/^\+?[1-9]\d{7,14}$/.test(mobile_number)) { setNoticeIsError(true); setNotice('Enter a valid mobile number.'); return; }
    if (submitting.current) return;
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      const result = await updateProfile(token, { full_name, email, mobile_number });
      if (!result.user) throw new Error('The server did not return the updated profile.');
      updateUser(result.user);
      setValues({});
      router.replace('/profile' as never);
      if (Platform.OS === 'web') window.alert('Your profile has been updated.');
      else Alert.alert('Profile updated', 'Your profile has been updated.');
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not update your profile.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const submitBuilding = async () => {
    const input = {
      building_name: (values['Building name'] || '').trim(),
      property_type: values['Property type'] === 'COMMERCIAL' ? 'COMMERCIAL' as const : 'RESIDENTIAL' as const,
      address: (values['Complete address'] || '').trim(),
      city: (values.City || '').trim(),
      state: (values.State || '').trim(),
      pincode: (values['PIN code'] || '').trim(),
      total_floors: Number(values['Total floors']),
      total_units: Number(values['Total units / rooms']),
    };
    if (!input.building_name || !input.address || !input.city || !input.state || !input.pincode || !values['Total floors'] || !values['Total units / rooms']) { setNoticeIsError(true); setNotice('Complete all building details before continuing.'); return; }
    if (!['RESIDENTIAL', 'COMMERCIAL'].includes(input.property_type)) { setNoticeIsError(true); setNotice('Select a property type.'); return; }
    if (!/^\d{6}$/.test(input.pincode)) { setNoticeIsError(true); setNotice('PIN code must contain exactly 6 digits.'); return; }
    if (![input.total_floors, input.total_units].every(value => Number.isSafeInteger(value) && value > 0)) { setNoticeIsError(true); setNotice('Floors and units must be positive whole numbers.'); return; }
    if (submitting.current) return;
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      const signature = JSON.stringify(input);
      if (buildingIdempotency.current?.signature !== signature) {
        const key = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => { const random = Math.floor(Math.random() * 16); return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16); });
        buildingIdempotency.current = { signature, key };
      }
      const requestKey = buildingIdempotency.current.key;
      const result = await createBuilding(token, input, requestKey);
      buildingIdempotency.current = null;
      setValues({});
      router.replace(`/building-payment?id=${result.building.id}` as never);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not save building details.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const submitOwnerPayment = async () => {
    const buildingId = String(params.id || '');
    const utr = (values['UTR number'] || '').trim();
    const transactionId = (values['Transaction ID'] || '').trim();
    const transactionDate = (values['Transaction date'] || '').trim();
    const latest = ownerPayments[0];
    if (!/^[A-Za-z0-9/-]{6,30}$/.test(utr)) { setNoticeIsError(true); setNotice('Enter a valid UTR with 6-30 letters, digits, slashes, or hyphens.'); return; }
    if (!/^[A-Za-z0-9/-]{6,100}$/.test(transactionId)) { setNoticeIsError(true); setNotice('Enter a valid transaction ID.'); return; }
    const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(transactionDate) ? new Date(`${transactionDate}T00:00:00.000Z`) : null;
    if (!dateValue || Number.isNaN(dateValue.getTime()) || dateValue.toISOString().slice(0, 10) !== transactionDate || transactionDate > new Date().toISOString().slice(0, 10)) {
      setNoticeIsError(true); setNotice('Enter the actual payment date as YYYY-MM-DD; future dates are not allowed.'); return;
    }
    if (!paymentProof) { setNoticeIsError(true); setNotice('Choose a payment screenshot before submitting.'); return; }
    if (!ownerPaymentConfig?.configured) { setNoticeIsError(true); setNotice('UPI payment details have not been configured yet.'); return; }
    if (latest?.payment_status === 'PAID' || (latest?.payment_status === 'PENDING' && Boolean(latest.utr_number))) { setNoticeIsError(true); setNotice('This building already has a payment submission being reviewed or approved.'); return; }
    if (submitting.current) return;
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      const result = await submitBuildingPayment(token, buildingId, {
        utr_number: utr, transaction_id: transactionId, transaction_date: transactionDate,
        proof_base64: paymentProof.base64, proof_mime_type: paymentProof.mimeType,
      });
      setOwnerPayments(previous => [result.payment, ...previous.filter(payment => payment.id !== result.payment.id)]);
      setPaymentProof(null);
      setValues(previous => ({ ...previous, 'UTR number': '', 'Transaction ID': '', 'Transaction date': '' }));
      setNotice(result.message); setNoticeIsError(false);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not submit payment for review.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const choosePaymentProof = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.75, base64: true, exif: false });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const mime = asset.mimeType || (asset.fileName?.toLowerCase().endsWith('.png') ? 'image/png' : asset.fileName?.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) { setNoticeIsError(true); setNotice('Choose a JPEG, PNG, or WebP payment screenshot.'); return; }
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) { setNoticeIsError(true); setNotice('Payment screenshot must be 5 MB or smaller.'); return; }
      if (!asset.base64 || asset.base64.length > 6990508) { setNoticeIsError(true); setNotice('Could not read this image or it exceeds the 5 MB limit. Choose another image.'); return; }
      setPaymentProof({ uri: asset.uri, base64: asset.base64, mimeType: mime as 'image/jpeg' | 'image/png' | 'image/webp' });
      setNotice(''); setNoticeIsError(false);
    } catch (error) {
      setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not select the payment screenshot.');
    }
  };

  const runAdminDecision = async (decision: 'approve' | 'reject') => {
    if (!adminPayment || submitting.current) return;
    const rejectionReason = (values['Rejection reason'] || '').trim();
    if (decision === 'reject' && (!rejectionReason || rejectionReason.length > 500)) {
      setNoticeIsError(true); setNotice('Enter a rejection reason of at most 500 characters.'); return;
    }
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      if (decision === 'approve') await approveAdminPayment(token, adminPayment.id);
      else await rejectAdminPayment(token, adminPayment.id, rejectionReason);
      const [updated, dashboard, list] = await Promise.all([
        getAdminPayment(token, adminPayment.id), getAdminDashboard(token), getAdminPayments(token, adminFilter, 50, 0, adminSearch),
      ]);
      setAdminPayment(updated.payment); setAdminDashboard(dashboard.dashboard); setAdminPayments(list.payments); setAdminTotal(list.total); setAdminOffset(0);
      setNotice(decision === 'approve' ? 'Payment approved and building activated.' : 'Payment rejected. Owner can submit a new payment attempt.');
      setNoticeIsError(false);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not review this payment.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const confirmAdminDecision = (decision: 'approve' | 'reject') => {
    const action = () => { void runAdminDecision(decision); };
    const title = decision === 'approve' ? 'Approve payment?' : 'Reject payment?';
    const message = decision === 'approve' ? 'This verifies the payment and activates the building.' : 'This records the rejection. The owner may submit a new UTR.';
    if (Platform.OS === 'web') { if (window.confirm(`${title}\n${message}`)) action(); return; }
    Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: decision === 'approve' ? 'Approve' : 'Reject', style: decision === 'approve' ? 'default' : 'destructive', onPress: action }]);
  };

  const markNotificationRead = async (notification: ApiOwnerNotification) => {
    if (notification.is_read || submitting.current) return;
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      const result = await markOwnerNotificationRead(token, notification.id);
      setOwnerNotifications(previous => previous.map(item => item.id === notification.id ? result.notification : item));
      setOwnerUnreadNotifications(count => Math.max(0, count - 1));
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not update this notification.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const changeAdminBuildingStatus = async (action: 'disable' | 'reenable') => {
    if (!adminBuilding || submitting.current) return;
    const reason = (values['Building status reason'] || '').trim();
    if (!reason || reason.length > 500) { setNoticeIsError(true); setNotice('Enter a status-change reason of at most 500 characters.'); return; }
    submitting.current = true; setLoading(true); setNotice(''); setNoticeIsError(false);
    try {
      const token = await readAuthToken();
      if (!token) throw new ApiError('Your session has expired. Please log in again.', 401);
      const result = action === 'disable'
        ? await disableAdminBuilding(token, adminBuilding.id, reason)
        : await reenableAdminBuilding(token, adminBuilding.id, reason);
      const [detail, dashboard] = await Promise.all([getAdminBuilding(token, adminBuilding.id), getAdminDashboard(token)]);
      setAdminBuilding(detail.building); setAdminDashboard(dashboard.dashboard);
      setValues(previous => ({ ...previous, 'Building status reason': '' }));
      setNotice(result.message); setNoticeIsError(false);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) { await clearSession(); router.replace('/' as never); }
      else { setNoticeIsError(true); setNotice(error instanceof Error ? error.message : 'Could not change the building status.'); }
    } finally { submitting.current = false; setLoading(false); }
  };

  const confirmBuildingStatusChange = (action: 'disable' | 'reenable') => {
    const title = action === 'disable' ? 'Disable this building?' : 'Re-enable this building?';
    const message = action === 'disable' ? 'The building will become inactive. Its approved payment history remains unchanged.' : 'The paid building will become active again.';
    const run = () => { void changeAdminBuildingStatus(action); };
    if (Platform.OS === 'web') { if (window.confirm(`${title}\n${message}`)) run(); return; }
    Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action === 'disable' ? 'Disable' : 'Re-enable', style: action === 'disable' ? 'destructive' : 'default', onPress: run }]);
  };

  const openConfiguredUpi = async () => {
    const link = ownerPaymentConfig?.payment_link;
    if (!link || !link.toLowerCase().startsWith('upi://pay?')) return;
    try { await Linking.openURL(link); }
    catch { setNoticeIsError(true); setNotice('Could not open a UPI app on this device. You can use the configured UPI ID or QR instead.'); }
  };

  const performSignOut = async () => {
    setLoading(true);
    let logoutRequestFailed = false;
    let tokenClearFailed = false;
    try { const token = await readAuthToken(); if (token) await logout(token); }
    catch { logoutRequestFailed = true; }
    try { await clearSession(); }
    catch { tokenClearFailed = true; }
    setLoading(false);
    const finish = () => router.replace('/' as never);
    if (tokenClearFailed) {
      const message = 'The app has locked this session, but secure storage could not remove the saved token. Retry logout when storage is available; this token may be restored if you reopen the app.';
      if (Platform.OS === 'web') { window.alert(message); finish(); }
      else Alert.alert('Session locked', message, [{ text: 'Continue', onPress: finish }], { cancelable: false });
    } else if (logoutRequestFailed) {
      const message = 'You are signed out on this device because the saved token was cleared. The server could not be reached, so its stateless JWT remains usable until it expires if copied elsewhere.';
      if (Platform.OS === 'web') { window.alert(message); finish(); }
      else Alert.alert('Signed out on this device', message, [{ text: 'Continue', onPress: finish }], { cancelable: false });
    } else finish();
  };

  const confirmSignOut = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to logout?')) void performSignOut();
      return;
    }
    Alert.alert('Confirm logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { void performSignOut(); } },
    ]);
  };

  const AuthButton = ({ label, onPress }: { label: string; onPress: () => void }) => <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: loading, busy: loading }} disabled={loading} onPress={onPress} style={[s.button, loading && { opacity: 0.65 }]}>{loading ? <ActivityIndicator color={c.white}/> : <Text style={s.buttonText}>{label}</Text>}</TouchableOpacity>;

  const content = useMemo(() => {
    if (kind === 'welcome') return <ImageBackground source={require('../assets/splash-gradient.png')} resizeMode="stretch" style={s.splashPage}>
      <View style={s.splashBrand} accessibilityLabel="RentEase">
        <View style={s.splashHouse}><View style={s.splashRoofLeft}/><View style={s.splashRoofRight}/><View style={s.splashHouseBody}><View style={s.splashWindows}><View style={s.splashWindow}/><View style={s.splashWindow}/><View style={s.splashWindow}/><View style={s.splashWindow}/></View><View style={s.splashDoor}/></View></View>
        <Text style={s.splashWordmark}>RentEase</Text>
        <Text style={s.splashTagline}>Property • Tenants • Rent • Utilities • Billing • Invoices</Text>
      </View>
      <View style={s.splashActions}>
        <TouchableOpacity accessibilityRole="button" onPress={() => go('/role')} style={s.splashPrimary}><Text style={s.splashPrimaryText}>Get Started</Text></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => go('/login-roles')} style={s.splashLogin}><Text style={s.splashLoginText}>I Already Have an Account</Text></TouchableOpacity>
      </View>
      <Image source={require('../assets/splash-city.png')} resizeMode="contain" accessibilityLabel="Residential buildings with trees and greenery" style={s.splashBuilding}/>
    </ImageBackground>;
    if (kind === 'role') return <View style={s.roleScreen}>
      <View style={s.roleHeader}><BrandLockup compact/><Text style={s.screenTitle}>Welcome to RentEase</Text><Text style={s.subtitle}>Choose how you want to continue.</Text></View>
      <TouchableOpacity accessibilityRole="button" onPress={() => go('/register')} activeOpacity={0.86} style={s.roleOption}>
        <View style={s.roleOptionIcon}><MaterialCommunityIcons name="office-building-outline" size={25} color={c.purple}/></View><View style={s.roleOptionCopy}><Text style={s.roleOptionTitle}>Property Owner</Text><Text style={s.roleOptionDescription}>Manage buildings, rooms, tenants and rent.</Text><Text style={s.roleOptionAction}>Continue as Owner</Text></View><MaterialCommunityIcons name="chevron-right" size={22} color={c.purple}/>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={() => go('/tenant-login')} activeOpacity={0.86} style={s.roleOption}>
        <View style={[s.roleOptionIcon,s.roleTenantIcon]}><MaterialCommunityIcons name="home-account" size={25} color={c.purple}/></View><View style={s.roleOptionCopy}><Text style={s.roleOptionTitle}>Tenant</Text><Text style={s.roleOptionDescription}>View rent, electricity bills and payment details.</Text><Text style={s.roleOptionAction}>Continue as Tenant</Text></View><MaterialCommunityIcons name="chevron-right" size={22} color={c.purple}/>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={() => go('/admin-login')} activeOpacity={0.86} style={[s.roleOption,s.roleAdminOption]}>
        <View style={s.roleOptionIcon}><MaterialCommunityIcons name="shield-crown-outline" size={25} color={c.purple}/></View><View style={s.roleOptionCopy}><Text style={s.roleOptionTitle}>Admin</Text><Text style={s.roleOptionDescription}>Manage owners, buildings and payment verification.</Text><Text style={s.adminAccessLabel}>Admin Access · Sign in</Text></View><MaterialCommunityIcons name="chevron-right" size={22} color={c.purple}/>
      </TouchableOpacity>
    </View>;
    if(kind==='login-roles') return <><Text style={s.screenTitle}>Choose Your Role</Text><Text style={s.subtitle}>Select an account to continue</Text><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="owner" style={s.rolePerson}/><PropertyArtwork variant="hero" style={s.roleBuilding}/></View><Text style={s.cardTitle}>Property Owner</Text><Text style={s.muted}>Sign in to manage your properties</Text><Button label="Owner Login" path="/owner-login"/></Card><Card style={s.roleCard}><View style={s.roleArtwork}><PersonPortrait role="tenant" style={s.rolePerson}/><View style={s.keyBadge}><MaterialCommunityIcons name="key-outline" size={21} color={c.purple}/></View></View><Text style={s.cardTitle}>Tenant</Text><Text style={s.muted}>Sign in to see your bills and payment history</Text><Button label="Tenant Login" path="/tenant-login" secondary/></Card><Button label="Admin Login" path="/admin-login" secondary/></>;
    if (kind === 'admin-login') return <View style={s.adminLoginPage}>
      <View style={s.authBrand}><BrandLockup/><View style={s.adminLoginBadge}><MaterialCommunityIcons name="shield-lock-outline" size={15} color={c.purple}/><Text style={s.adminLoginBadgeText}>ADMIN PORTAL</Text></View></View>
      <Text style={s.screenTitle}>RentEase Admin Portal</Text><Text style={s.subtitle}>Manage your property management platform</Text>
      <View style={[s.card,s.adminLoginCard]}><Text style={s.adminLoginWelcome}>Welcome Back, Admin</Text><Text style={s.adminLoginHint}>Sign in with your administrator account.</Text>
        <Field label="Email or mobile number" placeholder="Enter email or mobile number" returnKeyType="next"/><Field label="Password" placeholder="Enter your password" showPasswordToggle returnKeyType="done" onSubmitEditing={submitLogin}/>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: loading, busy: loading }} disabled={loading} onPress={submitLogin} style={[s.button,loading&&{opacity:0.65}]}>{loading?<ActivityIndicator color={c.white}/>:<Text style={s.buttonText}>Sign In</Text>}</TouchableOpacity>
        <View style={s.secureAccess}><MaterialCommunityIcons name="lock-check-outline" size={17} color={c.green}/><Text style={s.secureAccessText}>Secure Admin Access</Text></View>
      </View>
      <Text style={s.adminLoginFoot}>Admin accounts are provisioned by an authorized administrator. Public Admin registration is unavailable.</Text>
    </View>;
    if(kind==='owner-login'||kind==='tenant-login') return <><View style={s.authBrand}><BrandLockup/></View><Text style={s.screenTitle}>{kind==='owner-login'?'Owner Login':'Tenant Login'}</Text><Text style={s.subtitle}>Log in to your RentEase account</Text><Field label="Mobile number" returnKeyType="next"/><Field label="Password" showPasswordToggle returnKeyType="done" onSubmitEditing={submitLogin}/><TouchableOpacity onPress={()=>go('/forgot')}><Text style={s.link}>Forgot Password?</Text></TouchableOpacity><AuthButton label="Login" onPress={submitLogin}/><Text style={s.helper}>{kind==='owner-login'?'Use the mobile number and password registered to your owner account.':'Tenant login requires an existing account. Tenant registration is not available yet.'}</Text></>;

    if(kind==='register') return <><View style={s.screenIllustration}><View style={s.buildingGlyph}><MaterialCommunityIcons name="office-building-outline" size={42} color="#8455E9"/></View></View><Text style={s.screenTitle}>Owner Registration</Text><Text style={s.subtitle}>Set up your owner account</Text><Field label="Full name"/><Field label="Email address"/><Field label="Phone number"/><Field label="Password" showPasswordToggle returnKeyType="next"/><Field label="Confirm password" showPasswordToggle returnKeyType="done" onSubmitEditing={submitRegistration}/><AuthButton label="Create Account" onPress={submitRegistration}/><Text style={s.helper}>OTP verification is pending and is not part of this registration.</Text></>
    if (kind==='forgot') return <><Text style={s.subtitle}>Enter your email or phone and we’ll show a demo confirmation.</Text><Field label="Email or phone"/><Button label="Send reset link"/><Button label="Back to login" path="/owner-login" secondary/></>;
    if (kind==='owner') {
      const totalBuildings = buildingRecords.length;
      const totalUnits = buildingRecords.reduce((sum, building) => sum + Number(building.total_units), 0);
      const activeTenants = '—';
      const vacatedTenants = '—';
      const metrics = [
        ['home-city-outline', totalBuildings, 'Buildings'],
        ['door', totalUnits, 'Total Units'],
        ['account-group-outline', activeTenants, 'Active Tenants'],
        ['account-arrow-left-outline', vacatedTenants, 'Vacated Tenants'],
      ];
      const quickActions = [
        ['office-building-plus-outline', 'Add Building', '/add-building'],
        ['account-plus-outline', 'Add Tenant', '/add-tenant'],
        ['file-document-edit-outline', 'Generate Bill', '/generate-bill'],
        ['file-document-outline', 'Invoices', '/invoices'],
      ];
      return <>
        <View style={s.dashboardHeading}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Good Morning, {owner?.full_name?.split(' ')[0]}</Text>
            <Text style={s.muted}>Property Owner</Text>
            <Text style={s.profileEmail}>{owner?.email}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open owner profile" onPress={() => go('/profile')}>
            <PersonPortrait role="owner" style={s.profilePortrait}/>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => go('/buildings')}>
          <Card style={s.propertyBanner}>
            <PropertyArtwork variant="hero" style={s.bannerBuilding}/>
            <View style={s.bannerCopy}><Text style={s.bannerTitle}>My Properties</Text><Text style={s.bannerSub}>{totalBuildings} Buildings</Text></View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={c.white} style={s.bannerArrow}/>
          </Card>
        </TouchableOpacity>
        <View style={s.grid}>{metrics.map(([icon, value, label]) => <Card key={label} style={s.metric}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={20} color={c.purple}/><Text style={s.metricValue}>{value}</Text><Text style={s.metricLabel}>{label}</Text></Card>)}</View>
        <Card style={s.feature}><Text style={s.featureLabel}>RENT COLLECTION</Text><Text style={s.featureFoot}>Rent collection data is not connected yet.</Text></Card>
        <Card style={s.pendingCard}><View><Text style={s.cardTitle}>Pending Rent</Text><Text style={s.muted}>Rent data is not connected yet.</Text></View></Card>
        <Label>Quick Actions</Label>
        <View style={s.quickActions}>{quickActions.map(([icon, label, path]) => <TouchableOpacity key={label} style={s.quickAction} onPress={() => go(path)}><View style={s.quickActionIcon}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={20} color={c.purple}/></View><Text style={s.quickActionLabel}>{label}</Text></TouchableOpacity>)}</View>
        <Button label={ownerUnreadNotifications ? `Notifications (${ownerUnreadNotifications} unread)` : 'Notifications'} path="/notifications" secondary/><Card><Text style={s.cardTitle}>Recent Activities</Text><Text style={s.muted}>Activity data is not connected yet.</Text></Card>
      </>;
    }
    if (kind==='tenant-home') return <><View style={s.dashboardHeading}><View><Text style={s.title}>Hi, Rahul </Text><Text style={s.muted}>Tenant · Green Valley, Room 101</Text></View><PersonPortrait role="tenant" style={s.profilePortrait}/></View><Card style={s.dueCard}><View style={s.sectionRow}><Text style={s.cardTitle}>Total Due · May 2026</Text><MaterialCommunityIcons name="file-document-outline" size={20} color={c.purple}/></View><Text style={s.dueAmount}>₹10,140</Text><Text style={s.muted}>Due on 10 Jun 2026</Text></Card><Label>Bill Summary</Label><Card><Line label="Monthly Rent" value="₹10,000"/><Line label="Electricity (14 units)" value="₹140"/><Line label="Amount Paid" value="₹0"/><Line label="Outstanding" value="₹10,140" strong/></Card><Label>Quick Access</Label><View style={s.quickActions}>{[['receipt-text-outline','My Bills','/tenant-bills'],['history','Payment History','/history'],['file-document-outline','Invoices','/invoices'],['account-circle-outline','Profile','/profile']].map(([icon,label,path])=><TouchableOpacity key={label} style={s.quickAction} onPress={()=>go(path)}><View style={s.quickActionIcon}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={20} color={c.purple}/></View><Text style={s.quickActionLabel}>{label}</Text></TouchableOpacity>)}</View></>;
    if(kind==='buildings') return <><View style={s.sectionHeader}><View><Text style={s.screenTitle}>My Buildings</Text><Text style={s.muted}>Manage your registered properties</Text></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Add building" onPress={() => go('/add-building')} style={s.addCircle}><MaterialCommunityIcons name="plus" size={24} color={c.white}/></TouchableOpacity></View>{loading ? <ActivityIndicator color={c.purple}/> : buildingRecords.length === 0 ? <Card><Text style={s.cardTitle}>No buildings yet</Text><Text style={s.muted}>Add a building to start your property list.</Text><Button label="Add Building" path="/add-building"/></Card> : buildingRecords.map(building => <TouchableOpacity key={building.id} onPress={() => go('/building/' + building.id)}><Card style={s.buildingCard}><PropertyArtwork style={s.buildingImage}/><Text style={s.cardTitle}>{building.building_name}</Text><View style={s.inlineMeta}><MaterialCommunityIcons name="map-marker-outline" size={14} color={c.muted}/><Text style={s.muted}>{building.address}, {building.city}, {building.state} {building.pincode}</Text></View><Text style={s.buildingMeta}>{building.total_floors} Floors  ·  {building.total_units} Units</Text><Text style={building.building_status === 'ACTIVE' ? s.greenText : s.orangeText}>{building.building_status === 'PENDING_ACTIVATION' ? 'Pending Activation' : building.building_status}</Text></Card></TouchableOpacity>)}</>;
    if(kind==='building') return loading && !selectedBuilding ? <ActivityIndicator color={c.purple}/> : selectedBuilding ? <><PropertyArtwork style={s.detailImage}/><Text style={s.screenTitle}>{selectedBuilding.building_name}</Text><Text style={s.subtitle}>{selectedBuilding.address}, {selectedBuilding.city}, {selectedBuilding.state} {selectedBuilding.pincode}</Text><Card><Line label="Property type" value={selectedBuilding.property_type === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}/><Line label="Total floors" value={String(selectedBuilding.total_floors)}/><Line label="Total units / rooms" value={String(selectedBuilding.total_units)}/><Line label="Registration charge" value={`₹${selectedBuilding.registration_charge.toLocaleString('en-IN')} (one-time)`}/><Line label="Payment status" value={selectedBuilding.payment_status}/><Line label="Building status" value={selectedBuilding.building_status === 'PENDING_ACTIVATION' ? 'Pending Activation' : selectedBuilding.building_status}/></Card></> : <Card><Text style={s.muted}>Building was not found.</Text></Card>;
    if(kind==='add-building') return <><View style={s.screenIllustration}><PropertyArtwork variant="hero" style={s.paymentBuilding}/></View><Text style={s.screenTitle}>Add Building</Text><Text style={s.subtitle}>Add your property details</Text><Field label="Building name" returnKeyType="next"/><Text style={s.cardTitle}>Property type</Text><View style={s.tabs}>{[['RESIDENTIAL','Residential'],['COMMERCIAL','Commercial']].map(([value,label])=><TouchableOpacity key={value} style={[s.tab,(values['Property type'] || 'RESIDENTIAL')===value&&s.tabActive]} onPress={()=>setValues(previous=>({...previous,'Property type':value}))}><Text style={[s.tabText,(values['Property type'] || 'RESIDENTIAL')===value&&s.tabTextActive]}>{label}</Text></TouchableOpacity>)}</View><Field label="Complete address"/><Field label="City"/><Field label="State"/><Field label="PIN code"/><Field label="Total floors"/><Field label="Total units / rooms" returnKeyType="done" onSubmitEditing={submitBuilding}/><AuthButton label="Save and Continue" onPress={submitBuilding}/></>;
    if(kind==='building-payment') {
      const latestPayment = ownerPayments[0];
      const hasSubmittedPendingPayment = latestPayment?.payment_status === 'PENDING' && Boolean(latestPayment.utr_number);
      const canSubmit = selectedBuilding?.building_status !== 'ACTIVE' && ownerPaymentConfig?.configured && !hasSubmittedPendingPayment && latestPayment?.payment_status !== 'PAID';
      return loading && !selectedBuilding ? <ActivityIndicator color={c.purple}/> : selectedBuilding ? <><View style={s.screenIllustration}><PropertyArtwork variant="hero" style={s.paymentBuilding}/></View><Text style={s.screenTitle}>Building Registration</Text><Text style={s.subtitle}>Registration charge: ₹{ownerPaymentConfig?.amount?.toLocaleString('en-IN') || selectedBuilding.registration_charge.toLocaleString('en-IN')} · One-time per building</Text><Card><Text style={s.cardTitle}>{selectedBuilding.building_name}</Text><Text style={s.muted}>{selectedBuilding.address}, {selectedBuilding.city}, {selectedBuilding.state} {selectedBuilding.pincode}</Text><Line label="Property type" value={selectedBuilding.property_type === 'RESIDENTIAL' ? 'Residential' : 'Commercial'}/><Line label="Floors / units" value={`${selectedBuilding.total_floors} / ${selectedBuilding.total_units}`}/><Line label="Payment status" value={latestPayment ? (latestPayment.submitted_at ? latestPayment.payment_status : 'Awaiting payment') : 'Not submitted'}/><Line label="Building status" value={selectedBuilding.building_status === 'ACTIVE' ? 'Active' : 'Pending Activation'}/></Card>{selectedBuilding.building_status === 'INACTIVE' ? <Card><Text style={s.orangeText}>Building Disabled</Text><Text style={s.muted}>The registration payment remains approved. An administrator disabled this building; no new payment is required.</Text></Card> : selectedBuilding.building_status === 'ACTIVE' || latestPayment?.payment_status === 'PAID' ? <Card><Text style={s.greenText}>Payment Approved</Text><Text style={s.muted}>The building is active. No further payment is needed.</Text></Card> : ownerPaymentConfig?.configured ? <Card><Text style={s.cardTitle}>UPI payment instructions</Text><Text style={s.muted}>{ownerPaymentConfig.instructions || 'Pay the displayed one-time amount using the configured UPI details. Then submit the transaction reference below. A UTR is reviewed by an admin; it does not itself verify payment.'}</Text>{ownerPaymentConfig.upi_id ? <Line label="UPI ID" value={ownerPaymentConfig.upi_id}/> : null}{ownerPaymentConfig.qr_image_url ? <Image source={{ uri: ownerPaymentConfig.qr_image_url }} resizeMode="contain" accessibilityLabel="Configured UPI payment QR" style={s.qr}/> : null}{ownerPaymentConfig.payment_link ? <TouchableOpacity accessibilityRole="button" disabled={loading} onPress={() => void openConfiguredUpi()} style={s.button}><Text style={s.buttonText}>Open UPI App</Text></TouchableOpacity> : null}</Card> : <Card><Text style={s.cardTitle}>UPI payment details are not configured</Text><Text style={s.muted}>The administrator must set a verified UPI ID, QR image URL, or UPI payment link on the backend. No payment destination or QR code is being shown.</Text></Card>}{ownerPayments.length ? <><Text style={s.sectionTitle}>Payment History</Text>{ownerPayments.map(payment=><Card key={payment.id}><Line label="Status" value={payment.payment_status === 'PAID' ? 'Approved' : payment.payment_status === 'REJECTED' ? 'Rejected' : payment.submitted_at ? 'Pending Verification' : 'Awaiting payment'}/>{payment.utr_number ? <Line label="UTR" value={payment.utr_number}/> : null}{payment.transaction_id ? <Line label="Transaction ID" value={payment.transaction_id}/> : null}{payment.transaction_date ? <Line label="Transaction date" value={payment.transaction_date}/> : null}{payment.submitted_at ? <Line label="Submitted" value={new Date(payment.submitted_at).toLocaleString()}/> : null}{payment.rejection_reason ? <Line label="Rejection reason" value={payment.rejection_reason}/> : null}</Card>)}</> : null}{hasSubmittedPendingPayment ? <Card><Text style={s.orangeText}>Payment Pending Verification</Text><Text style={s.helper}>Building activation remains pending until an admin verifies this payment.</Text></Card> : null}{canSubmit ? <><Card><Text style={s.cardTitle}>Payment screenshot</Text><Text style={s.muted}>Choose a clear JPEG, PNG, or WebP image up to 5 MB. An admin will review it with your UTR.</Text><AuthButton label={paymentProof?'Change Screenshot':'Choose Screenshot'} onPress={choosePaymentProof}/>{paymentProof ? <><Image source={{uri:paymentProof.uri}} resizeMode="contain" accessibilityLabel="Selected payment screenshot preview" style={s.proofImage}/><TouchableOpacity onPress={()=>setPaymentProof(null)}><Text style={s.link}>Remove screenshot</Text></TouchableOpacity></> : null}</Card><Field label="UTR number" placeholder="Enter transaction reference"/><Field label="Transaction ID" placeholder="Bank / UPI transaction ID"/><Field label="Transaction date" placeholder="YYYY-MM-DD" returnKeyType="done" onSubmitEditing={submitOwnerPayment}/><AuthButton label="Submit for Verification" onPress={submitOwnerPayment}/></> : null}<Button label="View My Buildings" path="/buildings" secondary/></> : <Card><Text style={s.muted}>Building was not found.</Text></Card>;
    }if(kind==='upi-payment') return <><Text style={s.screenTitle}>Building Activation</Text><Text style={s.subtitle}>Payment integration is pending and is not connected. No payment can be made or confirmed here.</Text><Card><Text style={s.cardTitle}>Building activation is not available yet</Text><Text style={s.muted}>This screen is informational only. RentEase has not received a payment.</Text></Card><Button label="Back" path="/building-payment" secondary/></>
    if(kind==='upi-tenant-payment') return <><Text style={s.screenTitle}>Tenant Registration Payment</Text><Text style={s.subtitle}>Payment integration is pending and is not connected. No payment can be made or confirmed here.</Text><Button label="Back" path="/tenant-payment" secondary/></>
    if(kind==='receipt') return <><View style={s.successPanel}><Text style={s.screenTitle}>Tenant Registration Pending</Text><Text style={s.subtitle}>Tenant registration and payment are not integrated. No account or payment was created.</Text></View><Button label="Back" path="/tenant-payment" secondary/></>
    if(kind==='payment-result') return <><View style={s.successPanel}><Text style={s.screenTitle}>Building Activation Pending</Text><Text style={s.subtitle}>Payment integration is not implemented. No payment was processed and the building is not activated.</Text></View><Button label="Back to activation" path="/building-payment" secondary/></>
    if(kind==='tenants') return <><Text style={s.subtitle}>Keep track of current and previous residents</Text><Button label="+  Add tenant" path="/add-tenant"/><View style={s.tabs}>{['Active','Vacated'].map(x=><TouchableOpacity key={x} onPress={()=>setTab(x)} style={[s.tab,tab===x&&s.tabActive]}><Text style={[s.tabText,tab===x&&s.tabTextActive]}>{x}</Text></TouchableOpacity>)}</View>{tenants.filter(t=>t.status===tab).map((t,i)=><TouchableOpacity key={t.name} onPress={()=>go(`/tenant/${i+1}`)}><Card style={s.roomRow}><View style={s.avatarSmall}><Text style={s.avatarText}>{t.name[0]}</Text></View><View style={{flex:1}}><Text style={s.cardTitle}>{t.name}</Text><Text style={s.muted}>{t.room} · {t.building}</Text></View><Text style={t.status==='Active'?s.greenText:s.muted}>{t.status} ›</Text></Card></TouchableOpacity>)}</>;
    if(kind==='add-tenant') return <><View style={s.screenIllustration}><PersonPortrait role="tenant" style={s.formPortrait}/></View><Text style={s.screenTitle}>Add Tenant</Text><Text style={s.subtitle}>Register a new tenant for your building</Text><Field label="Building" placeholder="Green Valley"/><Field label="Room / unit" placeholder="Room 101"/><Field label="Tenant full name"/><Field label="Phone number"/><Field label="Email (optional)"/><Field label="Move-in date" placeholder="DD / MM / YYYY"/><Button label="Continue to Payment" path="/tenant-payment"/></>;
    if(kind==='tenant-payment') return <><View style={s.screenIllustration}><PersonPortrait role="tenant" style={s.formPortrait}/></View><Text style={s.screenTitle}>Register Tenant</Text><Text style={s.subtitle}>One-time tenant registration charge</Text><Text style={s.price}>{'₹'}200</Text><Text style={s.muted}>Per tenant</Text><View style={s.checkList}><View style={s.checkRowWrap}><MaterialCommunityIcons name="check-circle-outline" size={17} color={c.green}/><Text style={s.checkRow}>Create tenant login access</Text></View><View style={s.checkRowWrap}><MaterialCommunityIcons name="check-circle-outline" size={17} color={c.green}/><Text style={s.checkRow}>Manage rent and electricity bills</Text></View><View style={s.checkRowWrap}><MaterialCommunityIcons name="check-circle-outline" size={17} color={c.green}/><Text style={s.checkRow}>Keep payment and invoice history</Text></View></View><Button label={'Pay ₹200'} path="/upi-tenant-payment"/></>
    if(kind==='tenant') {let t=tenants.find(tenant => tenant.room.includes(String(params.id))) || tenants[Math.max(0,Number(params.id||1)-1)] || tenants[0]; const tUnits=Math.max(0,t.current-t.previous);return <><Text style={s.subtitle}>{t.building} · {t.room}</Text><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{t.name}</Text><Text style={t.status==='Active'?s.greenText:s.muted}>{t.status}</Text></View><Line label="Phone" value={t.phone}/><Line label={t.status==='Active'?'Move-in date':'Move-in date'} value={t.since}/><Line label="Monthly rent" value={`₹${t.rent.toLocaleString('en-IN')}`}/><Line label="Move-out details" value={t.status==='Vacated'?'30 Sep 2026 · History retained':'Not moved out'}/></Card><Label>Rental & billing history</Label><Card><Line label="Dec 2026 · electricity" value={`${tUnits} units · ₹${tUnits*10}`}/><Line label="Dec 2026 · rent" value={`₹${t.rent.toLocaleString('en-IN')}`}/><Line label="Previous bills" value="View invoices →"/></Card><Button label="View tenant invoices" path="/invoices"/><Button label="Record move-out" secondary/></>}
    if(kind==='rent-settings') return <><Text style={s.subtitle}>Set the monthly rent and electricity rate</Text><Field label="Monthly rent" placeholder="₹10,000"/><Field label="Electricity rate per unit" placeholder="₹10"/><Button label="Save settings"/></>;
    if(kind==='meter') return <><Text style={s.subtitle}>Enter the tenant's meter readings</Text><Field label="Tenant / room" placeholder="Aarav Sharma · Room 101"/><Field label="Previous reading" placeholder="1250"/><Field label="Current reading" placeholder="1264"/><Field label="Price per unit" placeholder="₹10"/><Field label="Billing month" placeholder="December 2026"/><Text style={s.helper}>Units consumed = current reading − previous reading</Text><Button label="Continue to bill" path="/generate-bill"/></>;
    if(kind==='generate-bill') return <><Text style={s.screenTitle}>Generate Monthly Bill</Text><Text style={s.subtitle}>Enter meter readings and review charges</Text><Field label="Billing month" placeholder="May 2026"/><Field label="Previous reading (units)" placeholder="1,250" value={values['Previous reading (units)'] ?? String(bill.previous)}/><Field label="Current reading (units)" placeholder="1,264" value={values['Current reading (units)'] ?? String(bill.current)}/><Field label="Electricity rate (₹ / unit)" placeholder="10" value={values['Electricity rate (₹ / unit)'] ?? String(bill.rate)}/><Field label="Monthly rent (₹)" placeholder="10,000" value={values['Monthly rent (₹)'] ?? String(bill.rent)}/><Field label="Due date" placeholder="10 Jun 2026"/><Card><Text style={s.billMonth}>Billing Month: May 2026</Text><Line label="Units Consumed" value="14 units"/><Line label="Rate per Unit" value="₹10"/><Line label="Electricity Charges" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Bill" value="₹10,140" strong/></Card><Button label="Generate Bill" path="/bill/1"/></>;
    if(kind==='bill'||kind==='tenant-bills') return <><Text style={s.screenTitle}>Bill Details</Text><Card style={s.billTenant}><View style={s.avatarInitial}><Text style={s.avatarText}>RS</Text></View><View><Text style={s.cardTitle}>Rahul Sharma</Text><Text style={s.muted}>Green Valley · Room 101</Text></View></Card><Text style={s.billMonth}>Billing Month: May 2026</Text><Card><Line label="Previous Reading" value="1,250 units"/><Line label="Current Reading" value="1,264 units"/><Line label="Units Consumed" value="14 units" strong/><Line label="Rate per Unit" value="₹10"/><Line label="Electricity Charges" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Bill" value="₹10,140" strong/><Line label="Amount Paid" value="₹0"/><Line label="Outstanding" value="₹10,140" strong/><Line label="Due Date" value="10 Jun 2026"/></Card><Button label="Download Invoice" path="/invoice/1"/></>;
    if(kind==='invoices') return <><Text style={s.subtitle}>Bills and receipts in one place</Text>{['December 2026 · Aarav Sharma','November 2026 · Meera Iyer','October 2026 · Kabir Patel'].map((x,i)=><TouchableOpacity key={x} onPress={()=>go(`/invoice/${i+1}`)}><Card style={s.roomRow}><View><Text style={s.cardTitle}>{x}</Text><Text style={s.muted}>Invoice RE-2026-12{i+1} · {i?'Paid':'Due'}</Text></View><Text style={s.purpleText}>₹{[10140,12190,11170][i].toLocaleString('en-IN')} ›</Text></Card></TouchableOpacity>)}</>;
    if(kind==='invoice') return <><View style={s.invoiceHead}><BrandLockup compact/><Text style={s.invoicePill}>INVOICE</Text></View><Card style={s.invoice}><Text style={s.invoiceNo}>Invoice No: RE-INV-2026-0052</Text><Text style={s.muted}>Billing Month: May 2026</Text><View style={s.divider}/><Text style={s.eyebrow}>OWNER: RAJ SHARMA</Text><Text style={s.cardTitle}>Green Valley · Room 101</Text><Text style={s.muted}>Tenant: Rahul Sharma</Text><View style={s.billMonth}><Text style={s.cardTitle}>Description                 Units     Rate      Amount</Text></View><Line label="Electricity (14 units)" value="₹140"/><Line label="Monthly Rent" value="₹10,000"/><Line label="Total Amount" value="₹10,140" strong/><Line label="Due Date" value="10 Jun 2026"/></Card><Button label="Download Invoice"/><Button label="Share Invoice" secondary/><Text style={s.helper}>Preview only · no PDF is generated in this demo.</Text></>;
    if(kind==='history') return <><Text style={s.subtitle}>Payments and receipts</Text>{['Aarav Sharma · November rent','Meera Iyer · October rent','Kabir Patel · September rent'].map((x,i)=><Card key={x} style={s.roomRow}><View><Text style={s.cardTitle}>{x}</Text><Text style={s.muted}>{['28 Nov 2026 · UPI','05 Oct 2026 · Cash','06 Sep 2026 · UPI'][i]}</Text></View><Text style={s.greenText}>+ ₹{[10140,12000,11000][i].toLocaleString('en-IN')}</Text></Card>)}</>;
    if(kind==='admin') return loading && !adminDashboard ? <ActivityIndicator color={c.purple}/> : adminDashboard ? <>
      <View style={s.adminDashboardHeader}><View style={s.adminDashboardBrand}><BrandLockup compact/><Text style={s.adminDashboardCaption}>ADMIN CONSOLE</Text></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Open admin profile and settings" style={s.adminProfileButton} onPress={()=>go('/profile')}><MaterialCommunityIcons name="account-cog-outline" size={22} color={c.purple}/></TouchableOpacity></View>
      <Text style={s.adminWelcome}>Welcome back, Admin</Text><Text style={s.adminDashboardSubtitle}>Here is your RentEase platform overview.</Text>
      <View style={s.grid}>{[['account-group-outline',adminDashboard.total_registered_owners,'Total Owners'],['office-building-outline',adminDashboard.total_buildings,'Total Buildings'],['check-circle-outline',adminDashboard.total_active_buildings,'Live Buildings'],['cancel',adminDashboard.total_disabled_buildings,'Disabled Buildings'],['clock-outline',adminDashboard.total_pending_activation_buildings,'Pending Activation'],['timer-sand',adminDashboard.pending_payment_submissions,'Pending Payments'],['check-decagram-outline',adminDashboard.approved_payments,'Approved Payments'],['close-circle-outline',adminDashboard.rejected_payments,'Rejected Payments']].map(([icon,value,label])=><Card key={String(label)} style={s.adminMetric}><View style={s.adminMetricIcon}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={19} color={c.purple}/></View><Text style={s.adminMetricValue}>{value}</Text><Text style={s.adminMetricLabel}>{label}</Text></Card>)}</View>
      <Card style={s.collectionCard}><Text style={s.collectionEyebrow}>COLLECTION SUMMARY</Text><View style={s.collectionLine}><View style={s.collectionIcon}><MaterialCommunityIcons name="cash-check" size={19} color={c.white}/></View><View style={s.collectionCopy}><Text style={s.collectionLabel}>Total Verified Collections</Text><Text style={s.collectionAmount}>{'₹'}{adminDashboard.verified_registration_collections.toLocaleString('en-IN')}</Text></View></View><View style={s.collectionDivider}/><View style={s.collectionLine}><View style={s.collectionPendingIcon}><MaterialCommunityIcons name="clock-outline" size={18} color={c.purple}/></View><View style={s.collectionCopy}><Text style={s.collectionLabel}>Pending Payment Amount</Text><Text style={s.collectionPendingAmount}>{'₹'}{adminDashboard.pending_payment_amount.toLocaleString('en-IN')}</Text></View></View></Card>
      <View style={s.adminQuickHeader}><Text style={s.sectionTitle}>Quick Actions</Text></View><View style={s.adminQuickGrid}>{[['account-group-outline','Manage Owners','/admin-owners'],['office-building-outline','Manage Buildings','/admin-buildings'],['clipboard-check-outline','Review Pending Payments','/admin-payments'],['history','Payment History','/admin-payments?status=ALL']].map(([icon,label,path])=><TouchableOpacity key={label} accessibilityRole="button" style={s.adminQuickAction} onPress={()=>go(path)}><View style={s.adminQuickIcon}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={19} color={c.purple}/></View><Text style={s.adminQuickLabel}>{label}</Text><MaterialCommunityIcons name="chevron-right" size={17} color={c.purple}/></TouchableOpacity>)}</View>
    </> : <Card><Text style={s.muted}>Admin dashboard data could not be loaded.</Text><Button label="Retry" path="/admin" secondary/></Card>;

    if(kind==='admin-owners') return <><Text style={s.screenTitle}>Registered Owners</Text><Field label="Search owners" placeholder="Name, email, or mobile" value={adminSearchInput} onChangeText={setAdminSearchInput} returnKeyType="search" onSubmitEditing={()=>{setAdminOwners([]);setManagementOffset(0);setAdminSearch(adminSearchInput.trim());}}/><AuthButton label="Search" onPress={()=>{setAdminOwners([]);setManagementOffset(0);setAdminSearch(adminSearchInput.trim());}}/>{loading && !adminOwners.length ? <ActivityIndicator color={c.purple}/> : adminOwners.length ? adminOwners.map(item=><TouchableOpacity key={item.id} onPress={()=>go(`/admin-owner/${item.id}`)}><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{item.full_name}</Text><MaterialCommunityIcons name="chevron-right" size={22} color={c.purple}/></View><Text style={s.muted}>{item.email} · {item.mobile_number}</Text><Text style={s.helper}>ID {item.id} · Registered {new Date(item.created_at).toLocaleDateString()}</Text><Line label="Buildings / active / disabled / pending" value={`${item.total_buildings} / ${item.active_buildings} / ${item.disabled_buildings} / ${item.pending_activation_buildings}`}/><Line label="Verified amount paid" value={`₹${item.total_verified_amount_paid.toLocaleString('en-IN')}`} strong/></Card></TouchableOpacity>) : <Card><Text style={s.muted}>No registered owners found.</Text></Card>}{adminOwners.length<adminTotal?<AuthButton label="Load More Owners" onPress={()=>setManagementOffset(x=>x+50)}/>:null}</>;
    if(kind==='admin-owner') return loading && !adminOwner ? <ActivityIndicator color={c.purple}/> : adminOwner ? <><Card><Text style={s.cardTitle}>{adminOwner.full_name}</Text><Line label="Owner ID" value={adminOwner.id}/><Line label="Email" value={adminOwner.email}/><Line label="Mobile" value={adminOwner.mobile_number}/><Line label="Registered" value={new Date(adminOwner.created_at).toLocaleString()}/><Line label="Account status" value={adminOwner.is_active?'Active':'Inactive'}/><Line label="Total buildings" value={String(adminOwner.total_buildings)}/><Line label="Active buildings" value={String(adminOwner.active_buildings)}/><Line label="Disabled buildings" value={String(adminOwner.disabled_buildings)}/><Line label="Pending activation" value={String(adminOwner.pending_activation_buildings)}/><Line label="Verified amount paid" value={`₹${adminOwner.total_verified_amount_paid.toLocaleString('en-IN')}`} strong/></Card><Label>Registered Buildings and Payment History</Label>{adminOwner.buildings.length ? adminOwner.buildings.map(building=><Card key={building.id}><Text style={s.cardTitle}>{building.building_name}</Text><Line label="Building ID" value={building.id}/><Text style={s.muted}>{building.address}, {building.city}, {building.state} {building.pincode}</Text><Line label="Registered" value={new Date(building.created_at).toLocaleDateString()}/><Line label="Registration charge" value={`₹${building.registration_charge.toLocaleString('en-IN')}`}/><Line label="Payment status" value={building.latest_payment_status || (building.payments?.length ? 'Pending' : building.building_payment_status)}/><Line label="Activation status" value={building.building_status}/><Line label="Verified amount" value={`₹${building.verified_amount_paid.toLocaleString('en-IN')}`}/>{building.payments?.length ? <><Text style={s.sectionTitle}>Payment attempts</Text>{building.payments.map(payment=><View key={payment.id} style={s.paymentHistoryRow}><Line label="Payment status" value={payment.payment_status}/><Line label="Amount" value={`₹${payment.amount.toLocaleString('en-IN')}`}/>{payment.utr_number ? <Line label="UTR" value={payment.utr_number}/> : null}{payment.transaction_id ? <Line label="Transaction ID" value={payment.transaction_id}/> : null}{payment.transaction_date ? <Line label="Transaction date" value={payment.transaction_date}/> : null}{payment.submitted_at ? <Line label="Submitted" value={new Date(payment.submitted_at).toLocaleString()}/> : null}{payment.verified_by_name ? <Line label="Verified by" value={payment.verified_by_name}/> : null}{payment.verified_at ? <Line label="Verified at" value={new Date(payment.verified_at).toLocaleString()}/> : null}{payment.rejection_reason ? <Line label="Rejection reason" value={payment.rejection_reason}/> : null}<TouchableOpacity onPress={()=>go(`/admin-payment/${payment.id}`)}><Text style={s.link}>Open payment details</Text></TouchableOpacity></View>)}</> : <Text style={s.muted}>No payment attempts recorded.</Text>}</Card>) : <Card><Text style={s.muted}>No buildings registered.</Text></Card>}</> : <Card><Text style={s.muted}>Owner was not found.</Text></Card>;
    if(kind==='admin-buildings') return <><Text style={s.screenTitle}>Buildings</Text><Field label="Search buildings" placeholder="Building, address, owner, or mobile" value={adminSearchInput} onChangeText={setAdminSearchInput} returnKeyType="search" onSubmitEditing={()=>{setAdminBuildings([]);setManagementOffset(0);setAdminSearch(adminSearchInput.trim());}}/><View style={s.tabs}>{(['ALL','ACTIVE','PENDING_ACTIVATION','INACTIVE'] as const).map(status=><TouchableOpacity key={status} style={[s.tab,adminBuildingStatus===status&&s.tabActive]} onPress={()=>{setAdminBuildings([]);setManagementOffset(0);setAdminBuildingStatus(status);}}><Text style={[s.tabText,adminBuildingStatus===status&&s.tabTextActive]}>{status==='PENDING_ACTIVATION'?'Pending':status}</Text></TouchableOpacity>)}</View><AuthButton label="Search" onPress={()=>{setAdminBuildings([]);setManagementOffset(0);setAdminSearch(adminSearchInput.trim());}}/>{loading && !adminBuildings.length ? <ActivityIndicator color={c.purple}/> : adminBuildings.length ? adminBuildings.map(building=><TouchableOpacity key={building.id} onPress={()=>go(`/admin-building/${building.id}`)}><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{building.building_name}</Text><MaterialCommunityIcons name="chevron-right" size={22} color={c.purple}/></View><Text style={s.muted}>{building.owner_name} · {building.owner_mobile_number}</Text><Text style={s.muted}>{building.address}, {building.city}, {building.state} {building.pincode}</Text><Text style={s.helper}>ID {building.id} · Registered {new Date(building.created_at).toLocaleDateString()}</Text><Line label="Charge" value={`₹${building.registration_charge.toLocaleString('en-IN')}`}/><Line label="Payment" value={building.latest_payment_status || building.building_payment_status}/><Line label="Activation" value={building.building_status}/></Card></TouchableOpacity>) : <Card><Text style={s.muted}>No buildings found.</Text></Card>}{adminBuildings.length<adminTotal?<AuthButton label="Load More Buildings" onPress={()=>setManagementOffset(x=>x+50)}/>:null}</>;
    if(kind==='admin-building') return loading && !adminBuilding ? <ActivityIndicator color={c.purple}/> : adminBuilding ? <><Card><Text style={s.cardTitle}>{adminBuilding.building_name}</Text><Line label="Building ID" value={adminBuilding.id}/><Line label="Owner" value={adminBuilding.owner_name}/><Line label="Owner email" value={adminBuilding.owner_email}/><Line label="Owner mobile" value={adminBuilding.owner_mobile_number}/><Line label="Address" value={`${adminBuilding.address}, ${adminBuilding.city}, ${adminBuilding.state} ${adminBuilding.pincode}`}/><Line label="Registered" value={new Date(adminBuilding.created_at).toLocaleString()}/><Line label="Registration charge" value={`₹${adminBuilding.registration_charge.toLocaleString('en-IN')}`}/><Line label="Payment status" value={adminBuilding.latest_payment_status || adminBuilding.building_payment_status}/><Line label="Activation status" value={adminBuilding.building_status}/><Line label="Verified amount" value={`₹${adminBuilding.verified_amount_paid.toLocaleString('en-IN')}`}/></Card>{adminBuilding.building_status === 'ACTIVE' || adminBuilding.building_status === 'INACTIVE' ? <><Field label="Building status reason" placeholder="Required audit reason"/><AuthButton label={adminBuilding.building_status === 'ACTIVE' ? 'Disable Building' : 'Re-enable Building'} onPress={()=>confirmBuildingStatusChange(adminBuilding.building_status === 'ACTIVE' ? 'disable' : 'reenable')}/></> : null}<Label>Payment Records</Label>{adminBuilding.payments?.length ? adminBuilding.payments.map(payment=><TouchableOpacity key={payment.id} onPress={()=>go(`/admin-payment/${payment.id}`)}><Card><Line label="Amount" value={`₹${payment.amount.toLocaleString('en-IN')}`}/><Line label="Status" value={payment.payment_status}/>{payment.utr_number ? <Line label="UTR" value={payment.utr_number}/> : null}{payment.transaction_id ? <Line label="Transaction ID" value={payment.transaction_id}/> : null}{payment.transaction_date ? <Line label="Transaction date" value={payment.transaction_date}/> : null}{payment.submitted_at ? <Line label="Submitted" value={new Date(payment.submitted_at).toLocaleString()}/> : null}<Text style={s.link}>Open payment record</Text></Card></TouchableOpacity>) : <Card><Text style={s.muted}>No payment submissions.</Text></Card>}<Label>Status Audit History</Label>{adminBuilding.status_audits?.length ? adminBuilding.status_audits.map(audit=><Card key={audit.id}><Line label="Action" value={audit.action}/><Line label="Admin" value={audit.admin_name}/><Line label="Date" value={new Date(audit.created_at).toLocaleString()}/><Line label="Reason" value={audit.reason}/></Card>) : <Card><Text style={s.muted}>No status changes recorded.</Text></Card>}</> : <Card><Text style={s.muted}>Building was not found.</Text></Card>;
    if(kind==='admin-payments') return <><Text style={s.screenTitle}>Payment Submissions</Text><Field label="Search payments" placeholder="Owner, building, email, or UTR" value={adminSearchInput} onChangeText={setAdminSearchInput} returnKeyType="search" onSubmitEditing={()=>{setAdminPayments([]);setAdminOffset(0);setAdminSearch(adminSearchInput.trim());}}/><AuthButton label="Search" onPress={()=>{setAdminPayments([]);setAdminOffset(0);setAdminSearch(adminSearchInput.trim());}}/><View style={s.tabs}>{(['PENDING','PAID','REJECTED','ALL'] as const).map(status=><TouchableOpacity key={status} style={[s.tab,adminFilter===status&&s.tabActive]} onPress={()=>{setAdminPayments([]);setAdminOffset(0);setAdminFilter(status);}}><Text style={[s.tabText,adminFilter===status&&s.tabTextActive]}>{status==='PAID'?'Approved':status==='ALL'?'All':status}</Text></TouchableOpacity>)}</View>{loading && adminPayments.length===0 ? <ActivityIndicator color={c.purple}/> : adminPayments.length===0 ? <Card><Text style={s.cardTitle}>No payment submissions</Text><Text style={s.muted}>There are no records in this status.</Text></Card> : adminPayments.map(payment=><TouchableOpacity key={payment.id} onPress={()=>go(`/admin-payment/${payment.id}`)}><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{payment.building_name}</Text><Text style={payment.payment_status==='PAID'?s.greenText:payment.payment_status==='REJECTED'?s.redText:s.orangeText}>{payment.payment_status==='PAID'?'APPROVED':payment.payment_status}</Text></View><Text style={s.muted}>{payment.owner_name} · {payment.owner_email} · {payment.owner_mobile_number}</Text><Text style={s.muted}>{payment.building_address}, {payment.building_city}</Text><Line label="Amount" value={`₹${payment.amount.toLocaleString('en-IN')}`}/><Line label="UTR" value={payment.utr_number || 'Unavailable'}/>{payment.transaction_id ? <Line label="Transaction ID" value={payment.transaction_id}/> : null}{payment.transaction_date ? <Line label="Transaction date" value={payment.transaction_date}/> : null}<Text style={s.helper}>Submitted {payment.submitted_at ? new Date(payment.submitted_at).toLocaleString() : 'Not submitted'}</Text></Card></TouchableOpacity>)}{adminPayments.length<adminTotal?<AuthButton label="Load More" onPress={()=>setAdminOffset(offset=>offset+50)}/>:null}</>;
    if(kind==='admin-payment') return loading && !adminPayment ? <ActivityIndicator color={c.purple}/> : adminPayment ? <><Card><View style={s.sectionRow}><Text style={s.cardTitle}>{adminPayment.building_name}</Text><Text style={adminPayment.payment_status==='PAID'?s.greenText:adminPayment.payment_status==='REJECTED'?s.redText:s.orangeText}>{adminPayment.payment_status==='PAID'?'APPROVED':adminPayment.payment_status}</Text></View><Line label="Owner" value={adminPayment.owner_name}/><Line label="Email" value={adminPayment.owner_email}/><Line label="Mobile" value={adminPayment.owner_mobile_number}/><Line label="Building ID" value={adminPayment.building_id}/><Line label="Building address" value={`${adminPayment.building_address}, ${adminPayment.building_city}, ${adminPayment.building_state} ${adminPayment.building_pincode}`}/><Line label="Registration charge" value={`₹${adminPayment.amount.toLocaleString('en-IN')}`}/><Line label="Payment method" value="Manual UPI"/>{adminPayment.utr_number ? <Line label="UTR" value={adminPayment.utr_number}/> : null}{adminPayment.transaction_id ? <Line label="Transaction ID" value={adminPayment.transaction_id}/> : null}{adminPayment.transaction_date ? <Line label="Transaction date" value={adminPayment.transaction_date}/> : null}<Line label="Payment status" value={adminPayment.utr_number ? adminPayment.payment_status : 'Awaiting owner payment'}/>{adminPayment.submitted_at ? <Line label="Submitted" value={new Date(adminPayment.submitted_at).toLocaleString()}/> : null}{adminPayment.verified_by_name ? <Line label="Reviewed by" value={`${adminPayment.verified_by_name} · ${adminPayment.verified_at ? new Date(adminPayment.verified_at).toLocaleString() : ''}`}/> : null}{adminPayment.rejection_reason ? <Line label="Rejection reason" value={adminPayment.rejection_reason}/> : null}</Card>{adminPayment.utr_number ? <><Label>Payment Screenshot</Label>{adminProofUri ? <Image source={{uri:adminProofUri}} resizeMode="contain" accessibilityLabel="Private owner payment screenshot" style={s.proofImage}/> : <Card><Text style={s.muted}>{adminPayment.has_payment_proof?'Could not load the protected proof image.':'No screenshot was submitted.'}</Text></Card>}</> : null}{adminPayment.payment_status==='PENDING' && adminPayment.utr_number ? <><Text style={s.helper}>Confirm actual credit in the bank or UPI account before approving.</Text><Field label="Rejection reason" placeholder="Required when rejecting"/><AuthButton label="Approve and Activate" onPress={()=>confirmAdminDecision('approve')}/><AuthButton label="Reject Payment" onPress={()=>confirmAdminDecision('reject')}/></>:null}<Text style={s.sectionTitle}>Decision History</Text>{adminPayment.audit_history?.length ? adminPayment.audit_history.map(audit=><Card key={audit.id}><Line label="Decision" value={audit.decision}/><Line label="Admin" value={audit.admin_name}/><Line label="Date" value={new Date(audit.created_at).toLocaleString()}/>{audit.rejection_reason?<Line label="Reason" value={audit.rejection_reason}/>:null}</Card>) : <Card><Text style={s.muted}>No admin decisions recorded.</Text></Card>}</> : <Card><Text style={s.muted}>Payment submission was not found.</Text></Card>;
    if(kind==='notifications') return <><Text style={s.screenTitle}>Notifications</Text><Text style={s.subtitle}>Payment and building status updates</Text>{loading && !ownerNotifications.length ? <ActivityIndicator color={c.purple}/> : ownerNotifications.length ? ownerNotifications.map(notification=><Card key={notification.id} style={!notification.is_read ? s.unreadNotification : undefined}><View style={s.sectionRow}><Text style={s.cardTitle}>{notification.title}</Text><Text style={notification.is_read ? s.muted : s.purpleText}>{notification.is_read ? 'Read' : 'New'}</Text></View><Text style={s.muted}>{notification.message}</Text><Text style={s.helper}>{new Date(notification.created_at).toLocaleString()}</Text>{!notification.is_read ? <TouchableOpacity disabled={loading} onPress={()=>void markNotificationRead(notification)}><Text style={s.link}>Mark as read</Text></TouchableOpacity> : null}{notification.payment_id ? <TouchableOpacity onPress={()=>go(`/building-payment?id=${notification.building_id}`)}><Text style={s.link}>View building payment</Text></TouchableOpacity> : null}</Card>) : <Card><Text style={s.cardTitle}>No notifications</Text><Text style={s.muted}>Payment and building updates will appear here.</Text></Card>}</>;
    if(kind==='profile' && owner?.role === 'ADMIN') return <><Card style={s.adminProfileCard}><View style={s.avatarLarge}><Text style={s.avatarText}>{owner.full_name?.[0] || 'A'}</Text></View><Text style={s.adminProfileName}>{owner.full_name}</Text><Text style={s.adminProfileRole}>ADMINISTRATOR</Text></Card><Card><Text style={s.adminProfileSection}>Account details</Text><View style={s.adminProfileRow}><Text style={s.adminProfileLabel}>Email</Text><Text selectable style={s.adminProfileEmail}>{owner.email || 'Unavailable'}</Text></View><View style={s.adminProfileRow}><Text style={s.adminProfileLabel}>Mobile</Text><Text style={s.adminProfileValue}>{owner.mobile_number || 'Unavailable'}</Text></View><View style={s.adminProfileRow}><Text style={s.adminProfileLabel}>Account status</Text><Text style={s.adminProfileValue}>{owner.is_active ? 'Active' : 'Inactive'}</Text></View></Card><AuthButton label="Sign out" onPress={confirmSignOut}/><Text style={s.helper}>Sign out clears the token stored on this device. The backend uses stateless JWT authentication.</Text></>;
    if(kind==='profile') return <><Card style={s.profileCard}><View style={s.avatarLarge}><Text style={s.avatarText}>{owner?.full_name?.[0] || '?'}</Text></View><Text style={s.cardTitle}>{owner?.full_name || 'Unavailable'}</Text></Card><Card><Line label="Full Name" value={owner?.full_name || 'Unavailable'}/><Line label="Email" value={owner?.email || 'Unavailable'}/><Line label="Phone" value={owner?.mobile_number || 'Unavailable'}/><Line label="Account Type" value={owner?.role === 'OWNER' ? 'Property Owner' : owner?.role === 'TENANT' ? 'Tenant' : owner?.role === 'ADMIN' ? 'Administrator' : 'Unavailable'}/><Line label="Account Status" value={owner?.is_active === true ? 'Active' : owner?.is_active === false ? 'Inactive' : 'Unavailable'}/></Card>{owner?.role === 'OWNER' ? <Button label="Edit profile" path="/edit-profile" secondary/> : null}<AuthButton label="Sign out" onPress={confirmSignOut}/><Text style={s.helper}>Sign out clears the token stored on this device. The backend uses stateless JWT authentication.</Text></>
    if(kind==='edit-profile') return <><Text style={s.subtitle}>Update the information on your owner account.</Text><Field label="Full name" value={values['Full name'] ?? owner?.full_name ?? ''}/><Field label="Email address" value={values['Email address'] ?? owner?.email ?? ''}/><Field label="Mobile number" value={values['Mobile number'] ?? owner?.mobile_number ?? ''} returnKeyType="done" onSubmitEditing={submitProfile}/><AuthButton label="Save Changes" onPress={submitProfile}/><Button label="Cancel" path="/profile" secondary/></>;
    return <Text>Screen coming soon</Text>;
  }, [kind,tab,values,params.id,owner,notice,noticeIsError,loading,buildingRecords,selectedBuilding,ownerPaymentConfig,ownerPayments,paymentProof,adminDashboard,adminPayments,adminPayment,adminProofUri,adminFilter,adminTotal,adminOffset,adminOwners,adminOwner,adminBuildings,adminBuilding,adminSearchInput,adminSearch,adminBuildingStatus,managementOffset,ownerNotifications,ownerUnreadNotifications]);

  const screenScroll = <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={[s.container, kind === "welcome" && s.welcomeContainer]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
    <FormContext.Provider value={{ values, setValues, registerInput, focusNextInput, scrollInputIntoView }}>{content}</FormContext.Provider>
    {notice ? <Text style={[s.notice, noticeIsError && { color: c.red }]}>{notice}</Text> : null}
    <View style={{ height: kind === "welcome" ? 0 : 28 }} />
  </ScrollView>;
  const keyboardSafeScroll = <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' || kind === 'admin-login' ? 'padding' : undefined} keyboardVerticalOffset={0}>{screenScroll}</KeyboardAvoidingView>;

  return (
    <AppFrame backgroundColor={kind === 'welcome' ? '#27145B' : undefined}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={kind === 'welcome' ? 'light-content' : 'dark-content'} />
      {kind !== "welcome" && (
        <View style={s.pageHeader}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={handleBack} style={s.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={c.purple}/>
          </TouchableOpacity>
          <Text style={s.pageHeaderTitle}>{heading}</Text>
          <View style={s.backSpacer} />
        </View>
      )}
      {kind === 'admin-login' ? keyboardSafeScroll : <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>{keyboardSafeScroll}</TouchableWithoutFeedback>}
      {kind === "owner" || kind === "tenant-home" || (['admin','admin-owners','admin-buildings','admin-payments'].includes(kind) || (kind === 'profile' && owner?.role === 'ADMIN')) ? (
        <View style={s.bottomNav}>
          {(kind === "owner" ? [["home-outline", "Home", "/owner"], ["home-city-outline", "Buildings", "/buildings"], ["account-group-outline", "Tenants", "/tenants"], ["receipt-text-outline", "Bills", "/generate-bill"], ["account-circle-outline", "Profile", "/profile"]] : kind === "tenant-home" ? [["receipt-text-outline", "My Bills", "/tenant-bills"], ["history", "Payment History", "/history"], ["file-document-outline", "Invoices", "/invoices"], ["account-circle-outline", "Profile", "/profile"]] : [["view-dashboard-outline", "Dashboard", "/admin"], ["account-group-outline", "Owners", "/admin-owners"], ["office-building-outline", "Buildings", "/admin-buildings"], ["cash-check", "Payments", "/admin-payments"], ["account-circle-outline", "Profile", "/profile"]]).map(([icon,label,path]) => <TouchableOpacity key={label} style={[s.bottomItem, ((kind === 'admin' && path === '/admin') || (kind === 'admin-owners' && path === '/admin-owners') || (kind === 'admin-buildings' && path === '/admin-buildings') || (kind === 'admin-payments' && path === '/admin-payments') || (kind === 'profile' && path === '/profile')) && s.bottomItemActive]} onPress={() => go(path)}><MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={20} color={((kind === 'admin' && path === '/admin') || (kind === 'admin-owners' && path === '/admin-owners') || (kind === 'admin-buildings' && path === '/admin-buildings') || (kind === 'admin-payments' && path === '/admin-payments') || (kind === 'profile' && path === '/profile')) ? c.purple : c.muted}/><Text style={[s.bottomLabel, ((kind === 'admin' && path === '/admin') || (kind === 'admin-owners' && path === '/admin-owners') || (kind === 'admin-buildings' && path === '/admin-buildings') || (kind === 'admin-payments' && path === '/admin-payments') || (kind === 'profile' && path === '/profile')) && s.bottomLabelActive]}>{label}</Text></TouchableOpacity>)}
        </View>
      ) : null}
    </AppFrame>
  );
}

function titleFor(kind:Kind) { const names:Record<Kind,string>={welcome:'',role:'Choose your role','login-roles':'Choose login type','owner-login':'Owner login','tenant-login':'Tenant login','admin-login':'Admin login',register:'Owner registration',forgot:'Reset password',owner:'Overview','tenant-home':'My home',buildings:'My buildings',building:'Building details','add-building':'Add building','building-payment':'Building registration','upi-payment':'Pay via UPI','upi-tenant-payment':'Pay via UPI', 'payment-result':'Payment status',tenants:'Tenants','add-tenant':'Add tenant','tenant-payment':'Tenant registration',receipt:'Registration receipt',tenant:'Tenant details','rent-settings':'Rent settings',meter:'Meter reading','generate-bill':'Generate monthly bill',bill:'Bill details',invoices:'Invoices',invoice:'Invoice details',history:'Payment history',profile:'My profile','edit-profile':'Edit profile','tenant-bills':'My bills',admin:'Admin Dashboard',notifications:'Notifications','admin-payments':'Payment Submissions','admin-payment':'Payment Details','admin-owners':'Owner Management','admin-owner':'Owner Details','admin-buildings':'Building Management','admin-building':'Building Details'}; return names[kind]; }

const s=StyleSheet.create({
  splashPage:{flex:1,minHeight:'100%',alignItems:'center',justifyContent:'center',overflow:'hidden'},
  splashBrand:{position:'absolute',top:'20%',left:12,right:12,alignItems:'center'},
  splashHouse:{width:112,height:88,alignItems:'center',justifyContent:'center',marginBottom:8},
  splashRoofLeft:{position:'absolute',top:19,left:14,width:44,height:4,borderTopWidth:4,borderColor:c.white,transform:[{rotate:'-45deg'}]},
  splashRoofRight:{position:'absolute',top:19,right:14,width:44,height:4,borderTopWidth:4,borderColor:c.white,transform:[{rotate:'45deg'}]},
  splashHouseBody:{position:'absolute',top:34,width:59,height:44,borderWidth:3,borderColor:c.white,borderTopWidth:0,flexDirection:'row',alignItems:'flex-start'},
  splashWindows:{marginTop:6,marginLeft:6,width:22,height:22,flexDirection:'row',flexWrap:'wrap',gap:3},
  splashWindow:{width:8,height:8,borderWidth:1.5,borderColor:c.white},
  splashDoor:{position:'absolute',right:7,bottom:0,width:11,height:23,backgroundColor:c.white,borderTopLeftRadius:3,borderTopRightRadius:3},
  splashWordmark:{fontSize:42,fontWeight:'800',letterSpacing:-1.1,color:c.white},
  splashTagline:{maxWidth:300,fontSize:11,color:'#F1EAFE',fontWeight:'500',textAlign:'center',marginTop:9,letterSpacing:0.05,lineHeight:16},
  splashActions:{position:'absolute',bottom:'37%',left:0,right:0,alignItems:'center',zIndex:2},
  splashPrimary:{width:210,height:46,borderRadius:15,backgroundColor:c.white,alignItems:'center',justifyContent:'center'},
  splashPrimaryText:{fontSize:14,fontWeight:'800',color:'#5031A8'},
  splashLogin:{paddingVertical:12,paddingHorizontal:16},
  splashLoginText:{fontSize:12,fontWeight:'700',color:c.white},
  splashBuilding:{position:'absolute',left:'-5%',bottom:-12,width:'110%',height:'40%'},
  welcomePage:{flexGrow:1,backgroundColor:c.white},
  welcomeHero:{height:455,backgroundColor:c.purple,alignItems:'center',paddingTop:26,paddingHorizontal:22,borderBottomLeftRadius:30,borderBottomRightRadius:30,overflow:'hidden'},
  welcomeKicker:{color:c.white,fontSize:14,fontWeight:'700',marginTop:16},
  welcomeSubtitle:{color:'#EEE8FF',fontSize:12,marginTop:4},
  welcomeHeroArt:{position:'absolute',left:12,right:12,bottom:-5,height:235,alignItems:'center',justifyContent:'center'},
  welcomeBuilding:{width:'100%',height:'100%'},
  welcomeFeatures:{paddingHorizontal:23,paddingTop:18,paddingBottom:16,marginTop:-1,backgroundColor:c.white},
  featureRow:{height:31,flexDirection:'row',alignItems:'center',gap:11},
  featureIcon:{width:23,fontSize:17,color:c.purple,textAlign:'center'},
  featureText:{fontSize:12,color:c.ink,fontWeight:'600'},
  screenTitle:{fontSize:22,fontWeight:'800',color:c.ink,textAlign:'center',marginTop:3,marginBottom:6},
  authBrand:{alignItems:'center',marginTop:10,marginBottom:17},
  roleArtwork:{height:128,backgroundColor:'#EAE3FF',borderRadius:15,marginBottom:13,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-around',overflow:'hidden'},
  rolePerson:{width:112,height:124},
  roleBuilding:{width:128,height:90},
  keyBadge:{width:38,height:38,borderRadius:19,backgroundColor:'#E6F7CB',alignItems:'center',justifyContent:'center',marginBottom:19,marginLeft:-12},
  keyBadgeText:{fontSize:20,color:c.purple,fontWeight:'800'},
  dashboardHeading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:13},
  profileEmail:{fontSize:10,color:c.muted,marginTop:2},
  profilePortrait:{width:58,height:66},
  pendingCard:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14,marginTop:-2,marginBottom:12,backgroundColor:c.white},
  pendingAmount:{fontSize:17,fontWeight:'900',color:c.purple},
  propertyBanner:{backgroundColor:c.purple,borderColor:c.purple,borderRadius:16,padding:10,flexDirection:'row',alignItems:'center',marginBottom:11},
  bannerBuilding:{width:92,height:75},
  bannerCopy:{flex:1,paddingLeft:8},
  bannerTitle:{color:c.white,fontSize:14,fontWeight:'800'},
  bannerSub:{color:'#E6DCFF',fontSize:11,marginTop:4},
  bannerArrow:{fontSize:25,color:c.white,paddingHorizontal:7},
  quickActions:{flexDirection:'row',justifyContent:'space-between',gap:7,marginBottom:12},
  quickAction:{flex:1,alignItems:'center'},
  quickActionIcon:{width:'100%',height:52,borderRadius:14,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  quickActionLabel:{fontSize:9,color:c.ink,fontWeight:'600',textAlign:'center',marginTop:6},
  sectionHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},
  addCircle:{width:40,height:40,borderRadius:20,backgroundColor:c.purple,alignItems:'center',justifyContent:'center'},
  addCircleText:{fontSize:24,color:c.white,lineHeight:28},
  buildingCard:{padding:12,borderRadius:17},
  buildingMeta:{fontSize:11,color:c.muted,marginTop:10,marginBottom:4},
  gridSummary:{flexDirection:'row',justifyContent:'space-around',alignItems:'center'},
  roomGlyph:{width:38,height:38,borderRadius:13,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginRight:10},
  screenIllustration:{height:104,alignItems:'center',justifyContent:'center',marginBottom:7},
  buildingGlyph:{width:68,height:68,borderRadius:24,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  buildingGlyphText:{fontSize:37,color:'#8455E9'},
  paymentBuilding:{width:180,height:105},
  formPortrait:{width:112,height:104},
  inlineMeta:{flexDirection:'row',alignItems:'center',gap:4},checkRowWrap:{flexDirection:'row',alignItems:'center',gap:8},checkList:{marginVertical:14,gap:8},
  checkRow:{fontSize:12,color:c.ink,fontWeight:'600'},
  successPanel:{alignItems:'center',paddingVertical:17,backgroundColor:'#F1FAF0',borderRadius:20,marginBottom:15},
  upiLogo:{alignSelf:'center',paddingHorizontal:18,paddingVertical:5,marginTop:5,marginBottom:10,borderRadius:9,backgroundColor:'#F6F3FF'},
  upiWord:{fontSize:20,fontWeight:'900',color:c.ink,letterSpacing:1},
  dueCard:{backgroundColor:c.lavender,borderColor:'#E5DBFF',padding:17},
  dueAmount:{fontSize:28,fontWeight:'900',color:c.purple,marginTop:6},
  invoiceIcon:{width:34,height:34,textAlign:'center',textAlignVertical:'center',fontSize:21,color:c.purple,backgroundColor:c.white,borderRadius:11,overflow:'hidden'},
  billTenant:{flexDirection:'row',alignItems:'center',gap:11},
  avatarInitial:{width:42,height:42,borderRadius:21,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  billMonth:{backgroundColor:c.lavender,borderRadius:10,padding:10,marginVertical:10},
  invoiceHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:12,backgroundColor:c.white,borderRadius:14,marginBottom:8},
  invoicePill:{backgroundColor:c.purple,color:c.white,borderRadius:7,overflow:'hidden',paddingHorizontal:9,paddingVertical:5,fontSize:10,fontWeight:'800'},
  invoiceNo:{fontSize:10,color:c.muted,textAlign:'right'},

  pageHeader:{height:56,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:18,backgroundColor:c.white,borderBottomWidth:1,borderColor:c.line},
  backButton:{width:38,height:38,borderRadius:13,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center'},
  backText:{fontSize:26,color:c.purple,fontWeight:'600',lineHeight:30},
  pageHeaderTitle:{fontSize:16,fontWeight:'800',color:c.ink},
  backSpacer:{width:38},
  heroImageFrame:{width:'100%',height:178,borderRadius:24,overflow:'hidden',marginTop:25,marginBottom:12,backgroundColor:c.lavender},
  heroImage:{width:'100%',height:'100%'},
  roleScreen:{paddingTop:5},
  roleHeader:{alignItems:'center',marginBottom:9},
  roleOption:{minHeight:114,flexDirection:'row',alignItems:'center',gap:12,padding:15,marginBottom:12,backgroundColor:c.white,borderRadius:19,borderWidth:1,borderColor:'#E9E4F2',shadowColor:'#35205D',shadowOpacity:0.05,shadowRadius:9,elevation:2},
  roleOptionIcon:{width:48,height:48,borderRadius:16,backgroundColor:'#EEE8FF',alignItems:'center',justifyContent:'center'},
  roleTenantIcon:{backgroundColor:'#F1EDFF'},
  roleOptionCopy:{flex:1,minWidth:0},
  roleOptionTitle:{fontSize:15,fontWeight:'800',color:c.ink},
  roleOptionDescription:{fontSize:11,lineHeight:16,color:c.muted,marginTop:4},
  roleOptionAction:{fontSize:11,fontWeight:'800',color:c.purple,marginTop:8},
  roleAdminOption:{backgroundColor:'#FCFBFF',borderColor:'#D8C9F4',shadowOpacity:0.05},
  adminAccessLabel:{alignSelf:'flex-start',fontSize:10,fontWeight:'800',color:c.purple,marginTop:8,paddingHorizontal:8,paddingVertical:4,borderRadius:8,overflow:'hidden',backgroundColor:'#EEE8FF'},
  adminLoginPage:{paddingTop:2},
  adminLoginBadge:{flexDirection:'row',alignItems:'center',gap:5,marginTop:9,paddingHorizontal:10,paddingVertical:5,borderRadius:99,backgroundColor:'#F0EBFF'},
  adminLoginBadgeText:{fontSize:9,fontWeight:'800',letterSpacing:0.8,color:c.purple},
  adminLoginCard:{padding:17,borderRadius:17,borderColor:'#E9E4F2'},
  adminLoginWelcome:{fontSize:17,fontWeight:'800',color:c.ink},
  adminLoginHint:{fontSize:12,color:c.muted,marginTop:4,marginBottom:14},
  secureAccess:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,marginTop:11},
  secureAccessText:{fontSize:11,color:c.green,fontWeight:'700'},
  adminLoginFoot:{fontSize:11,lineHeight:16,color:c.muted,textAlign:'center',marginTop:13,paddingHorizontal:12},
  adminDashboardHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:17,minHeight:48},
  adminDashboardBrand:{gap:2,flex:1,minWidth:0},
  adminDashboardCaption:{fontSize:9,letterSpacing:1.3,fontWeight:'800',color:c.muted,marginLeft:47,marginTop:-3},
  adminProfileButton:{width:43,height:43,borderRadius:15,backgroundColor:c.white,borderWidth:1,borderColor:'#E8E1F1',alignItems:'center',justifyContent:'center',flexShrink:0,marginLeft:10},
  adminProfileCard:{alignItems:'center',paddingVertical:22,paddingHorizontal:18,borderColor:'#E5DDF4'},
  adminProfileName:{fontSize:18,fontWeight:'800',color:c.ink,textAlign:'center',maxWidth:'100%'},
  adminProfileRole:{fontSize:10,fontWeight:'800',letterSpacing:1.1,color:c.purple,marginTop:6},
  adminProfileSection:{fontSize:14,fontWeight:'800',color:c.ink,marginBottom:5},
  adminProfileRow:{paddingVertical:10,borderTopWidth:1,borderTopColor:'#F0EDF5'},
  adminProfileLabel:{fontSize:11,color:c.muted,marginBottom:4},
  adminProfileEmail:{fontSize:13,lineHeight:19,color:c.ink,fontWeight:'600',flexShrink:1},
  adminProfileValue:{fontSize:13,color:c.ink,fontWeight:'600'},
  adminWelcome:{fontSize:22,lineHeight:28,fontWeight:'900',color:c.ink},
  adminDashboardSubtitle:{fontSize:12,color:c.muted,marginTop:3,marginBottom:16},
  adminMetric:{width:'47%',flexGrow:1,minHeight:103,padding:12,marginBottom:0,borderRadius:17},
  adminMetricIcon:{width:34,height:34,borderRadius:12,backgroundColor:'#F0EBFF',alignItems:'center',justifyContent:'center'},
  adminMetricValue:{fontSize:22,fontWeight:'900',color:c.ink,marginTop:7},
  adminMetricLabel:{fontSize:10,lineHeight:13,color:c.muted,marginTop:2},
  collectionCard:{backgroundColor:'#4D2A91',borderColor:'#4D2A91',borderRadius:19,padding:16,marginTop:15},
  collectionEyebrow:{fontSize:10,letterSpacing:1,fontWeight:'800',color:'#E8DEFF',marginBottom:11},
  collectionLine:{flexDirection:'row',alignItems:'center',gap:11},
  collectionIcon:{width:37,height:37,borderRadius:13,backgroundColor:'#704FC0',alignItems:'center',justifyContent:'center'},
  collectionPendingIcon:{width:37,height:37,borderRadius:13,backgroundColor:'#EEE8FF',alignItems:'center',justifyContent:'center'},
  collectionCopy:{flex:1},
  collectionLabel:{fontSize:11,fontWeight:'600',color:'#F0E9FF'},
  collectionAmount:{fontSize:22,fontWeight:'900',color:c.white,marginTop:3},
  collectionPendingAmount:{fontSize:17,fontWeight:'800',color:c.white,marginTop:3},
  collectionDivider:{height:1,backgroundColor:'#7356AE',marginVertical:13},
  adminQuickHeader:{marginTop:3},
  adminQuickGrid:{flexDirection:'row',flexWrap:'wrap',gap:9},
  adminQuickAction:{width:'48%',minHeight:96,flexGrow:1,flexDirection:'row',alignItems:'center',gap:8,padding:11,backgroundColor:c.white,borderRadius:16,borderWidth:1,borderColor:'#EAE5F1'},
  adminQuickIcon:{width:33,height:33,borderRadius:11,backgroundColor:'#F0EBFF',alignItems:'center',justifyContent:'center'},
  adminQuickLabel:{flex:1,fontSize:11,lineHeight:15,fontWeight:'700',color:c.ink},
  roleCard:{padding:18,borderRadius:22},
  roleIcon:{width:48,height:48,borderRadius:17,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginBottom:12},
  tenantRoleIcon:{backgroundColor:'#EEEAFE'},
  roleIconText:{fontSize:25,color:c.purple,fontWeight:'700'},
  propertyPreview:{padding:12,borderRadius:22},
  dashboardImage:{width:'100%',height:128,borderRadius:15,marginBottom:8},
  buildingImage:{width:'100%',height:150,borderRadius:15,marginBottom:14},
  detailImage:{width:'100%',height:190,borderRadius:20,marginBottom:16},proofImage:{width:'100%',height:320,borderRadius:14,backgroundColor:'#F5F2FA',marginVertical:8},
  root:{flex:1,backgroundColor:c.bg},container:{padding:20,paddingTop:16,paddingBottom:26},welcomeContainer:{flexGrow:1,padding:0},hero:{alignItems:'center',marginBottom:20},logo:{width:70,height:70,borderRadius:23,backgroundColor:c.purple,alignItems:'center',justifyContent:'center',marginBottom:12},logoText:{fontSize:36,color:c.white,fontWeight:'800'},brand:{fontSize:32,fontWeight:'800',color:c.ink,letterSpacing:-1},brandSmall:{fontSize:21,fontWeight:'800',color:c.purple},tagline:{fontSize:15,color:c.muted,marginTop:5},heroArt:{width:'100%',height:190,borderRadius:24,backgroundColor:c.lavender,marginTop:34,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:13},artTitle:{fontSize:16,color:c.ink,fontWeight:'700'},artSub:{fontSize:12,color:c.muted,marginTop:5},title:{fontSize:24,fontWeight:'800',color:c.ink,marginTop:5,marginBottom:14},subtitle:{fontSize:14,color:c.muted,lineHeight:21,marginBottom:18},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:c.muted},welcomeRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:14},avatar:{width:44,height:44,borderRadius:16,backgroundColor:'#DED5FF',alignItems:'center',justifyContent:'center'},avatarSmall:{width:38,height:38,borderRadius:14,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginRight:11},avatarLarge:{width:72,height:72,borderRadius:25,backgroundColor:c.lavender,alignItems:'center',justifyContent:'center',marginBottom:12},avatarText:{color:c.purple,fontSize:18,fontWeight:'800'},card:{backgroundColor:c.white,borderRadius:16,padding:15,marginBottom:12,borderWidth:1,borderColor:'#EEEAF4',shadowColor:'#35205D',shadowOpacity:0.04,shadowRadius:8,elevation:1},feature:{backgroundColor:c.purple,padding:20,borderColor:c.purple},featureLabel:{fontSize:10,letterSpacing:1,color:'#E6DFFF',fontWeight:'700'},featureAmount:{fontSize:32,color:c.white,fontWeight:'800',marginVertical:8},featureFoot:{fontSize:12,color:'#E6DFFF'},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:4},metric:{width:'48%',flexGrow:1,marginBottom:0,padding:14},metricIcon:{fontSize:17,color:c.purple},metricValue:{fontSize:23,color:c.ink,fontWeight:'800',marginTop:9},metricLabel:{fontSize:11,color:c.muted,marginTop:3},sectionTitle:{fontSize:16,fontWeight:'800',color:c.ink,marginTop:10,marginBottom:11},paymentHistoryRow:{borderTopWidth:1,borderColor:c.line,paddingTop:8,marginTop:6},unreadNotification:{borderColor:'#B9A4F2',backgroundColor:'#FBF9FF'},sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:3},cardTitle:{fontSize:14,fontWeight:'700',color:c.ink},muted:{fontSize:12,color:c.muted,marginTop:4},line:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',gap:10,paddingVertical:8},lineStack:{flexDirection:'column',alignItems:'stretch',gap:2},lineLabel:{fontSize:13,color:c.muted,flex:1,minWidth:0},lineValue:{fontSize:13,color:c.ink,fontWeight:'600',textAlign:'right',flex:1,minWidth:0,flexShrink:1},lineValueWrap:{flex:0,width:'100%',textAlign:'left'},strong:{fontWeight:'800',color:c.ink},divider:{height:1,backgroundColor:c.line,marginVertical:11},activity:{flexDirection:'row',alignItems:'center',gap:11},dot:{width:8,height:8,borderRadius:5},navGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:8},navItem:{width:'31%',backgroundColor:c.white,borderRadius:14,paddingVertical:14,alignItems:'center'},navIcon:{fontSize:20,color:c.purple},navText:{fontSize:11,color:c.ink,fontWeight:'600',marginTop:7},bottomNav:{height:68,backgroundColor:c.white,borderTopWidth:1,borderColor:c.line,flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:5},bottomItem:{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:5,marginHorizontal:2,borderRadius:12},bottomItemActive:{backgroundColor:'#F0EBFF'},bottomIcon:{fontSize:18,color:c.purple,fontWeight:'700'},bottomLabel:{fontSize:9,color:c.ink,fontWeight:'600',marginTop:3,textAlign:'center'},bottomLabelActive:{color:c.purple,fontWeight:'800'},button:{height:50,borderRadius:15,backgroundColor:c.purple,alignItems:'center',justifyContent:'center',marginTop:8,marginBottom:8},buttonText:{fontSize:14,color:c.white,fontWeight:'700'},buttonSecondary:{backgroundColor:c.lavender},buttonTextSecondary:{color:c.purple},fieldWrap:{marginBottom:11},inputShell:{height:50,borderWidth:1,borderColor:'#DED9E8',borderRadius:12,backgroundColor:c.white,paddingHorizontal:12,flexDirection:'row',alignItems:'center'},fieldIcon:{width:25,fontSize:16,color:c.muted,textAlign:'center'},passwordToggle:{width:36,height:42,alignItems:'center',justifyContent:'center'},input:{height:48,flex:1,paddingHorizontal:8,fontSize:13,color:c.ink},link:{fontSize:13,color:c.purple,fontWeight:'700',marginVertical:10},helper:{fontSize:11,color:c.muted,textAlign:'center',lineHeight:17,marginTop:5},notice:{textAlign:'center',color:c.green,marginVertical:8,fontSize:12},buildingEmoji:{fontSize:20,color:c.purple,marginBottom:10},rowBetween:{flexDirection:'row',justifyContent:'space-between',marginTop:5},purpleText:{color:c.purple,fontWeight:'700',fontSize:12},greenText:{color:c.green,fontWeight:'700',fontSize:12},redText:{color:c.red,fontWeight:'700',fontSize:12},orangeText:{color:c.orange,fontWeight:'700',fontSize:12},roomRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},tabs:{flexDirection:'row',backgroundColor:'#EFEDF4',padding:4,borderRadius:13,marginBottom:14},tab:{flex:1,padding:10,alignItems:'center',borderRadius:10},tabActive:{backgroundColor:c.white},tabText:{fontSize:12,color:c.muted,fontWeight:'600'},tabTextActive:{color:c.purple},priceCard:{alignItems:'center',paddingVertical:24,backgroundColor:c.lavender},price:{fontSize:35,color:c.purple,fontWeight:'800',marginVertical:8},qr:{height:145,width:145,borderWidth:1,borderColor:c.line,borderRadius:15,alignSelf:'center',alignItems:'center',justifyContent:'center',marginVertical:18,backgroundColor:'#FAF9FC'},qrMark:{fontSize:48,color:c.purple},successCard:{alignItems:'center',padding:25},successIcon:{width:54,height:54,borderRadius:18,backgroundColor:c.greenBg,color:c.green,textAlign:'center',textAlignVertical:'center',fontSize:30,overflow:'hidden',marginBottom:12},invoice:{padding:22,minHeight:320},profileCard:{alignItems:'center',padding:24},noticeText:{color:c.green}});
