import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export const API_BASE_URL = configuredBaseUrl;
const AUTH_TOKEN_KEY = 'rentease_auth_token';

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type ApiUser = {
  id: string;
  full_name?: string | null;
  email?: string | null;
  mobile_number?: string | null;
  role: 'OWNER' | 'TENANT' | 'ADMIN';
  is_active?: boolean | null;
};

export type ApiBuilding = {
  id: string;
  building_name: string;
  property_type: 'RESIDENTIAL' | 'COMMERCIAL';
  address: string;
  city: string;
  state: string;
  pincode: string;
  total_floors: number;
  total_units: number;
  registration_charge: number;
  payment_status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  building_status: 'PENDING_ACTIVATION' | 'ACTIVE' | 'INACTIVE';
  created_at: string;
  updated_at: string;
};

export type ApiOwnerPayment = {
  id: string; building_id: string; amount: number; currency: 'INR'; payment_method: 'UPI_MANUAL';
  utr_number: string | null; transaction_id: string | null; transaction_date: string | null;
  payment_status: 'PENDING' | 'PAID' | 'REJECTED'; submitted_at: string | null;
  verified_at: string | null; rejection_reason: string | null; has_payment_proof?: boolean;
};

export type ApiAdminPayment = ApiOwnerPayment & {
  owner_id: string; verified_by: string | null; owner_name: string; owner_email: string;
  owner_mobile_number: string; building_name: string; building_address: string; building_city: string;
  building_state: string; building_pincode: string; building_status: string; verified_by_name: string | null;
  has_payment_proof: boolean;
  audit_history?: Array<{ id: string; decision: string; rejection_reason: string | null; created_at: string; admin_id: string; admin_name: string }>;
};

export type OwnerPaymentConfig = {
  building_id: string; building_name: string; amount: number; currency: 'INR'; configured: boolean;
  upi_id: string | null; qr_image_url: string | null; payment_link: string | null; instructions: string | null;
};

export type ApiAdminOwner = {
  id: string; full_name: string; email: string; mobile_number: string; is_active: boolean; created_at: string;
  total_buildings: number; active_buildings: number; disabled_buildings: number; pending_activation_buildings: number; total_verified_amount_paid: number;
};

export type ApiAdminBuilding = {
  id: string; owner_id: string; building_name: string; address: string; city: string; state: string; pincode: string;
  registration_charge: number; building_payment_status: string; building_status: string; created_at: string;
  owner_name: string; owner_email: string; owner_mobile_number: string; latest_payment_status: string | null;
  latest_utr_number: string | null; latest_transaction_id: string | null; latest_transaction_date: string | null;
  latest_payment_submitted_at: string | null; latest_payment_verified_at: string | null;
  verified_amount_paid: number;
  payments?: Array<ApiOwnerPayment & { verified_by: string | null; verified_by_name: string | null; has_payment_proof: boolean }>;
  status_audits?: Array<{ id: string; action: 'DISABLED' | 'REENABLED'; reason: string; created_at: string; admin_id: string; admin_name: string }>;
};

export type ApiAdminOwnerDetail = ApiAdminOwner & {
  buildings: Array<Pick<ApiAdminBuilding, 'id' | 'building_name' | 'address' | 'city' | 'state' | 'pincode' | 'registration_charge' | 'building_payment_status' | 'building_status' | 'created_at' | 'latest_payment_status' | 'latest_utr_number' | 'latest_transaction_id' | 'latest_transaction_date' | 'latest_payment_submitted_at' | 'latest_payment_verified_at' | 'verified_amount_paid'> & { payments: ApiAdminBuilding['payments'] }>;
};

export type ApiOwnerNotification = {
  id: string; building_id: string; payment_id: string | null;
  notification_type: 'PAYMENT_APPROVED' | 'PAYMENT_REJECTED' | 'BUILDING_DISABLED' | 'BUILDING_REENABLED';
  title: string; message: string; is_read: boolean; created_at: string;
};

type ApiResponse<T> = { status: string; message?: string; user?: ApiUser; token?: string } & T;

function apiUrl(path: string) {
  if (!API_BASE_URL) {
    throw new Error('API URL is not configured. Set EXPO_PUBLIC_API_URL and restart Expo.');
  }
  return `${API_BASE_URL}${path}`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new ApiError(`Cannot reach RentEase server at ${API_BASE_URL}. Check the API URL and that the backend is running.`);
  }

  let payload: any;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    throw new ApiError(payload?.message || `Request failed (${response.status}). Please try again.`, response.status);
  }
  return payload as T;
}

export async function registerOwner(input: { full_name: string; email: string; mobile_number: string; password: string }) {
  return request<ApiResponse<{}>>('/api/auth/register-owner', { method: 'POST', body: JSON.stringify(input) });
}

export async function login(input: { mobile_number?: string; email?: string; password: string }) {
  return request<ApiResponse<{}>>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) });
}

export async function getMe(token: string) {
  return request<ApiResponse<{}>>('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
}

export async function updateProfile(token: string, input: { full_name: string; email: string; mobile_number: string }) {
  return request<ApiResponse<{}>>('/api/auth/me', {
    method: 'PATCH', body: JSON.stringify(input), headers: { Authorization: `Bearer ${token}` },
  });
}

export async function createBuilding(token: string, input: Omit<ApiBuilding, 'id' | 'registration_charge' | 'payment_status' | 'building_status' | 'created_at' | 'updated_at'>, requestKey: string) {
  return request<{ status: string; building: ApiBuilding }>('/api/buildings', {
    method: 'POST', body: JSON.stringify(input), headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': requestKey },
  });
}

export async function getBuildings(token: string) {
  return request<{ status: string; buildings: ApiBuilding[] }>('/api/buildings', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getBuilding(token: string, id: string) {
  return request<{ status: string; building: ApiBuilding }>(`/api/buildings/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getBuildingStatus(token: string, id: string) {
  return request<{ status: string; building: ApiBuilding }>(`/api/buildings/${encodeURIComponent(id)}/status`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getOwnerPaymentConfig(token: string, buildingId: string) {
  return request<{ status: string; payment: OwnerPaymentConfig }>(`/api/buildings/${encodeURIComponent(buildingId)}/payment-config`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function submitBuildingPayment(token: string, buildingId: string, input: { utr_number: string; transaction_id: string; transaction_date: string; proof_base64: string; proof_mime_type: string }) {
  return request<{ status: string; message: string; payment: ApiOwnerPayment }>(`/api/buildings/${encodeURIComponent(buildingId)}/payments`, {
    method: 'POST', body: JSON.stringify(input), headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getBuildingPayments(token: string, buildingId: string) {
  return request<{ status: string; payments: ApiOwnerPayment[] }>(`/api/buildings/${encodeURIComponent(buildingId)}/payments`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminDashboard(token: string) {
  return request<{ status: string; dashboard: { total_registered_owners: number; total_buildings: number; total_active_buildings: number; total_disabled_buildings: number; total_pending_activation_buildings: number; pending_payment_submissions: number; approved_payments: number; rejected_payments: number; verified_registration_collections: number; pending_payment_amount: number } }>('/api/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminPayments(token: string, status: 'PENDING' | 'PAID' | 'REJECTED' | 'ALL', limit = 50, offset = 0, search = '') {
  const query = new URLSearchParams({ status, limit: String(limit), offset: String(offset), search });
  return request<{ status: string; payments: ApiAdminPayment[]; total: number; limit: number; offset: number }>(`/api/admin/payments?${query.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminOwners(token: string, search = '', limit = 50, offset = 0) {
  const query = new URLSearchParams({ search, limit: String(limit), offset: String(offset) });
  return request<{ status: string; owners: ApiAdminOwner[]; total: number; limit: number; offset: number }>(`/api/admin/owners?${query.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminOwner(token: string, id: string) {
  return request<{ status: string; owner: ApiAdminOwnerDetail }>(`/api/admin/owners/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminBuildings(token: string, search = '', status: 'ALL' | 'ACTIVE' | 'PENDING_ACTIVATION' | 'INACTIVE' = 'ALL', limit = 50, offset = 0) {
  const query = new URLSearchParams({ search, status, limit: String(limit), offset: String(offset) });
  return request<{ status: string; buildings: ApiAdminBuilding[]; total: number; limit: number; offset: number }>(`/api/admin/buildings?${query.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function getAdminBuilding(token: string, id: string) {
  return request<{ status: string; building: ApiAdminBuilding }>(`/api/admin/buildings/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function disableAdminBuilding(token: string, id: string, reason: string) {
  return request<{ status: string; message: string; building: ApiAdminBuilding }>(`/api/admin/buildings/${encodeURIComponent(id)}/disable`, {
    method: 'POST', body: JSON.stringify({ reason }), headers: { Authorization: `Bearer ${token}` },
  });
}

export async function reenableAdminBuilding(token: string, id: string, reason: string) {
  return request<{ status: string; message: string; building: ApiAdminBuilding }>(`/api/admin/buildings/${encodeURIComponent(id)}/reenable`, {
    method: 'POST', body: JSON.stringify({ reason }), headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getOwnerNotifications(token: string, limit = 50, offset = 0) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return request<{ status: string; notifications: ApiOwnerNotification[]; total: number; unread: number; limit: number; offset: number }>(`/api/notifications?${query.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function markOwnerNotificationRead(token: string, id: string) {
  return request<{ status: string; notification: ApiOwnerNotification }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getAdminPayment(token: string, id: string) {
  return request<{ status: string; payment: ApiAdminPayment }>(`/api/admin/payments/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
}

export async function approveAdminPayment(token: string, id: string) {
  return request<{ status: string; message: string; payment: ApiOwnerPayment; building_status: string }>(`/api/admin/payments/${encodeURIComponent(id)}/approve`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
}

export async function rejectAdminPayment(token: string, id: string, rejection_reason: string) {
  return request<{ status: string; message: string; payment: ApiOwnerPayment; building_status: string }>(`/api/admin/payments/${encodeURIComponent(id)}/reject`, {
    method: 'POST', body: JSON.stringify({ rejection_reason }), headers: { Authorization: `Bearer ${token}` },
  });
}

function arrayBufferToBase64(value: ArrayBuffer) {
  const bytes = new Uint8Array(value);
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, Math.min(start + 0x8000, bytes.length)));
  }
  return globalThis.btoa(binary);
}

async function getProtectedImage(token: string, path: string) {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), { headers: { Accept: 'image/jpeg, image/png, image/webp', Authorization: `Bearer ${token}` } });
  } catch { throw new ApiError(`Cannot reach RentEase server at ${API_BASE_URL}. Check the API URL and that the backend is running.`); }
  if (!response.ok) {
    let message = `Request failed (${response.status}). Please try again.`;
    try { message = (await response.json())?.message || message; } catch {}
    throw new ApiError(message, response.status);
  }
  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) throw new ApiError('The server returned an unsupported payment proof image.');
  return `data:${mimeType};base64,${arrayBufferToBase64(await response.arrayBuffer())}`;
}

export async function getOwnerPaymentProof(token: string, buildingId: string, paymentId: string) {
  return getProtectedImage(token, `/api/buildings/${encodeURIComponent(buildingId)}/payments/${encodeURIComponent(paymentId)}/proof`);
}

export async function getAdminPaymentProof(token: string, paymentId: string) {
  return getProtectedImage(token, `/api/admin/payments/${encodeURIComponent(paymentId)}/proof`);
}

export async function logout(token: string) {
  return request<ApiResponse<{}>>('/api/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
}

export async function readAuthToken() {
  if (Platform.OS === 'web') return typeof window !== 'undefined' ? window.sessionStorage.getItem(AUTH_TOKEN_KEY) : null;
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function saveAuthToken(token: string) {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') throw new Error('Secure token storage is unavailable.');
    window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}
