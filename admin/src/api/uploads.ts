import { apiClient } from './client';

export function uploadImage(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return apiClient
    .post<{ url: string }>('/admin/uploads/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data.url);
}
