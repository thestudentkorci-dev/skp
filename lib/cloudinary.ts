import type { ApiConfig } from './types';

export const UNAVAILABLE_MESSAGE = 'This feature is temporarily unavailable. Please try again later.';

export class ServiceUnavailableError extends Error {
  constructor(message = UNAVAILABLE_MESSAGE) {
    super(message);
    this.name = 'ServiceUnavailableError';
  }
}

export const cloudinaryReady = (cfg: Partial<ApiConfig> | null | undefined) =>
  Boolean(cfg?.cloudinaryCloudName && cfg?.cloudinaryUploadPreset);

/** Uploads media to Cloudinary (Firebase Storage is never used). Throws a friendly error when unconfigured. */
export async function uploadMedia(file: File, cfg: Partial<ApiConfig> | null | undefined): Promise<string> {
  if (!cloudinaryReady(cfg)) throw new ServiceUnavailableError(UNAVAILABLE_MESSAGE);
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', String(cfg?.cloudinaryUploadPreset));
  if (cfg?.cloudinaryApiKey) form.append('api_key', String(cfg.cloudinaryApiKey));
  const folder = cfg?.cloudinaryApiSecret ? String(cfg.cloudinaryApiSecret) : '';
  if (folder.startsWith('folder:')) form.append('folder', folder.slice(7));

  let response: Response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cfg?.cloudinaryCloudName}/auto/upload`, {
      method: 'POST',
      body: form,
    });
  } catch {
    throw new ServiceUnavailableError(UNAVAILABLE_MESSAGE);
  }
  if (!response.ok) throw new ServiceUnavailableError(UNAVAILABLE_MESSAGE);
  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) throw new ServiceUnavailableError(UNAVAILABLE_MESSAGE);
  return json.secure_url;
}

export const agoraReady = (cfg: Partial<ApiConfig> | null | undefined) => Boolean(cfg?.agoraAppId && cfg?.agoraCertificate);
