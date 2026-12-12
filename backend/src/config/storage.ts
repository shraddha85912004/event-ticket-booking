import path from 'node:path';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

export type StorageConfig =
  | { driver: 'local'; uploadDir: string }
  | { driver: 'cloudinary'; cloudinary: CloudinaryConfig };

const DEFAULT_UPLOAD_DIR = 'uploads';
const DEFAULT_CLOUDINARY_FOLDER = 'eventora';

/** A setting's trimmed value, or undefined when it is missing or blank. */
function setting(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

function requiredSetting(env: NodeJS.ProcessEnv, name: string): string {
  const value = setting(env, name);
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name} (needed when STORAGE_DRIVER=cloudinary)`,
    );
  }
  return value;
}

/** Reads the image storage settings. Fails fast, so a bad deployment stops at startup. */
export function readStorageConfig(env: NodeJS.ProcessEnv): StorageConfig {
  const driver = (setting(env, 'STORAGE_DRIVER') ?? 'local').toLowerCase();

  if (driver === 'local') {
    return { driver, uploadDir: path.resolve(setting(env, 'UPLOAD_DIR') ?? DEFAULT_UPLOAD_DIR) };
  }
  if (driver === 'cloudinary') {
    return {
      driver,
      cloudinary: {
        cloudName: requiredSetting(env, 'CLOUDINARY_CLOUD_NAME'),
        apiKey: requiredSetting(env, 'CLOUDINARY_API_KEY'),
        apiSecret: requiredSetting(env, 'CLOUDINARY_API_SECRET'),
        folder: setting(env, 'CLOUDINARY_FOLDER') ?? DEFAULT_CLOUDINARY_FOLDER,
      },
    };
  }
  throw new Error(`STORAGE_DRIVER must be "local" or "cloudinary", but it is "${driver}"`);
}
