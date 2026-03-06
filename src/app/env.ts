export type AppRuntime = 'development' | 'staging' | 'production';

export type AppEnv = {
  APP_NAME: string;
  APP_ENV: AppRuntime;
  JWT_SECRET: string;
  CORS_ALLOWED_ORIGINS: string;
};

export const ENV_SAMPLE: AppEnv = {
  APP_NAME: 'kq-api-code',
  APP_ENV: 'development',
  JWT_SECRET: 'kq_dev_jwt_secret_change_me',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000,http://localhost:5173',
};

export const REQUIRED_ENV_KEYS: ReadonlyArray<keyof AppEnv> = [
  'APP_NAME',
  'APP_ENV',
  'JWT_SECRET',
  'CORS_ALLOWED_ORIGINS',
];

const getString = (
  source: Partial<Record<keyof AppEnv, unknown>>,
  key: keyof AppEnv,
  fallback: string
): string => {
  const value = source[key];
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return fallback;
};

export const resolveEnv = (
  source: Partial<Record<keyof AppEnv, unknown>> = {}
): AppEnv => {
  const appEnv = getString(source, 'APP_ENV', ENV_SAMPLE.APP_ENV);
  const normalizedAppEnv: AppRuntime =
    appEnv === 'staging' || appEnv === 'production' ? appEnv : 'development';

  return {
    APP_NAME: getString(source, 'APP_NAME', ENV_SAMPLE.APP_NAME),
    APP_ENV: normalizedAppEnv,
    JWT_SECRET: getString(source, 'JWT_SECRET', ENV_SAMPLE.JWT_SECRET),
    CORS_ALLOWED_ORIGINS: getString(
      source,
      'CORS_ALLOWED_ORIGINS',
      ENV_SAMPLE.CORS_ALLOWED_ORIGINS
    ),
  };
};

export function loadEnv() {
  // Cloudflare Worker bindings are injected at request/runtime.
  // This function keeps startup env bootstrap in one place.
  return ENV_SAMPLE;
}
