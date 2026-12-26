// Nama file & export tetap "vendorApi" (konsisten dengan penamaan role di app kita),
// TAPI semua path di dalamnya WAJIB pakai "tenant" — itu istilah asli di backend Laravel.
// Endpoint publik (dilihat customer): GET /tenants/map
// Endpoint role tenant (perlu login + approved): PUT /tenant/profile, GET/POST/PUT/DELETE /tenant/services
import { Platform } from 'react-native';
import { apiClient } from './client';
import type { TenantProfileUpdatePayload } from '../types/vendor';

const multipartConfig = Platform.OS === 'web'
  ? undefined
  : { headers: { 'Content-Type': 'multipart/form-data' } };

export const vendorApi = {
  // ─── CUSTOMER (public) ────────────────────────────────────────────────────
listTenantsOnMap: () => apiClient.get('/tenants/map'),
  searchTenants: (params: { category_id?: number; q?: string; page: number }) => apiClient.get('/tenants', { params }),
  getTenantProfile: (uuid: string) => apiClient.get(`/tenants/${uuid}`),
  listServices: (params?: { category_id?: number; subcategory_id?: number; q?: string; page?: number; accommodation?: boolean;
    sort?: 'popular' | 'rating' | 'nearby'; latitude?: number; longitude?: number }) =>
    apiClient.get('/services', { params }),
  getServiceReviews: (serviceId: string | number) =>
    apiClient.get(`/services/${serviceId}/reviews`),

  // ─── TENANT (butuh login + approved) ─────────────────────────────────────

  updateMyProfile: (payload: TenantProfileUpdatePayload) =>
    apiClient.put('/tenant/profile', payload),

  listMyServices: () => apiClient.get('/tenant/services'),

  getServiceDetail: (serviceId: string | number) => apiClient.get('/services/' + serviceId),
  getMyServiceDetail: (serviceId: string | number) => apiClient.get('/tenant/services/' + serviceId),

  getMyProfile: () => apiClient.get('/tenant/profile'),

  // Pengajuan ulang khusus tenant berstatus rejected (issue #59) — HANYA mengirim
  // file dokumen baru. Backend mempertahankan data profil lama dan mengubah
  // status rejected → pending (memakai POST, bukan PUT, karena Laravel sulit
  // membaca multipart pada PUT).
  resubmitProfile: (payload: FormData) =>
    apiClient.post('/tenant/profile/resubmit', payload, multipartConfig),

  createService: (payload: FormData | Record<string, unknown>) => {
    if (payload instanceof FormData) {
      return apiClient.post('/tenant/services', payload, multipartConfig);
    }
    return apiClient.post('/tenant/services', payload);
  },

  // ⚠️ Laravel tidak baca file dari method PUT multipart secara native — kalau ada file baru,
  // kirim via POST dengan field `_method: 'PUT'` (method spoofing), pola standar Laravel.
  updateService: (serviceId: string | number, payload: FormData | Record<string, unknown>) => {
    if (payload instanceof FormData) {
      payload.append('_method', 'PUT');
      return apiClient.post(`/tenant/services/${serviceId}`, payload, multipartConfig);
    }
    return apiClient.put(`/tenant/services/${serviceId}`, payload);
  },

  deleteService: (serviceId: string | number) => apiClient.delete(`/tenant/services/${serviceId}`),
};
