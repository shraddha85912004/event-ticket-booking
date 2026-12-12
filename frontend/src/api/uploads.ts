import { apiClient } from './client';

/**
 * Uploads an image and returns its url ("/uploads/<file>" locally, an https URL on Cloudinary).
 * Content-Type is left to axios/browser so the multipart boundary is added automatically.
 */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('image', file);
  const { data } = await apiClient.post<{ url: string }>('/uploads', body, { timeout: 60_000 });
  return data.url;
}
