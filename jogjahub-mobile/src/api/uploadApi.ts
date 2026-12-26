// Upload generik: dokumen verifikasi vendor, foto layanan, dsb.
import { Platform } from 'react-native';
import { apiClient } from './client';

export const uploadApi = {
  uploadFile: (formData: FormData) =>
    apiClient.post(
      '/uploads',
      formData,
      Platform.OS === 'web' ? undefined : { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
};
