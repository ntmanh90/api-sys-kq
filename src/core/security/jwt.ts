import { AppError, ERROR_CODES } from '../http/errors';

export type JwtPayload = {
  sub?: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
  [key: string]: unknown;
};

type JwtHeader = {
  alg: 'HS256';
  typ: 'JWT';
};

export type SignJwtOptions = {
  expiresInSeconds?: number;
  issuer?: string;
  audience?: string | string[];
  subject?: string;
  notBeforeSeconds?: number;
};

export type VerifyJwtOptions = {
  issuer?: string;
  audience?: string | string[];
  clockToleranceSeconds?: number;
};

const JWT_HEADER: JwtHeader = {
  alg: 'HS256',
  typ: 'JWT',
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const toBase64Url = (input: string | Uint8Array): string => {
  const bytes = typeof input === 'string' ? encoder.encode(input) : input;
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

const fromBase64Url = (input: string): Uint8Array => {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
};

const importSecretKey = async (secret: string): Promise<CryptoKey> => {
  if (secret.trim().length === 0) {
    throw new AppError({
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'JWT secret is not configured.',
      status: 500,
    });
  }

  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
};

const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

const audienceMatches = (
  expected: string | string[],
  actual: string | string[]
): boolean => {
  const expectedList = Array.isArray(expected) ? expected : [expected];
  const actualList = Array.isArray(actual) ? actual : [actual];
  return expectedList.some((item) => actualList.includes(item));
};

const parseJson = <T>(value: string): T => {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token payload.',
      status: 401,
    });
  }
};

const decodeJwtPart = (encodedPart: string): string => {
  try {
    return decoder.decode(fromBase64Url(encodedPart));
  } catch {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token encoding.',
      status: 401,
    });
  }
};

const validateRegisteredClaims = (
  payload: JwtPayload,
  options: VerifyJwtOptions
): void => {
  const tolerance = options.clockToleranceSeconds ?? 0;
  const now = nowInSeconds();

  if (typeof payload.exp === 'number' && now - tolerance >= payload.exp) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Token has expired.',
      status: 401,
    });
  }

  if (typeof payload.nbf === 'number' && now + tolerance < payload.nbf) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Token is not active yet.',
      status: 401,
    });
  }

  if (options.issuer && payload.iss !== options.issuer) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token issuer.',
      status: 401,
    });
  }

  if (options.audience) {
    if (!payload.aud || !audienceMatches(options.audience, payload.aud)) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Invalid token audience.',
        status: 401,
      });
    }
  }
};

export const signJwt = async (
  payload: JwtPayload,
  secret: string,
  options: SignJwtOptions = {}
): Promise<string> => {
  const now = nowInSeconds();

  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
  };

  if (options.expiresInSeconds !== undefined) {
    fullPayload.exp = now + options.expiresInSeconds;
  }

  if (options.notBeforeSeconds !== undefined) {
    fullPayload.nbf = now + options.notBeforeSeconds;
  }

  if (options.issuer) {
    fullPayload.iss = options.issuer;
  }

  if (options.audience) {
    fullPayload.aud = options.audience;
  }

  if (options.subject) {
    fullPayload.sub = options.subject;
  }

  const encodedHeader = toBase64Url(JSON.stringify(JWT_HEADER));
  const encodedPayload = toBase64Url(JSON.stringify(fullPayload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await importSecretKey(secret);
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(signingInput)
  );

  return `${signingInput}.${toBase64Url(new Uint8Array(signature))}`;
};

export const verifyJwt = async (
  token: string,
  secret: string,
  options: VerifyJwtOptions = {}
): Promise<JwtPayload> => {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token format.',
      status: 401,
    });
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const headerJson = decodeJwtPart(encodedHeader);
  const payloadJson = decodeJwtPart(encodedPayload);

  const header = parseJson<JwtHeader>(headerJson);
  if (header.alg !== 'HS256' || header.typ !== 'JWT') {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Unsupported token type.',
      status: 401,
    });
  }

  const key = await importSecretKey(secret);
  let signatureBytes: Uint8Array;
  try {
    signatureBytes = fromBase64Url(encodedSignature);
  } catch {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token signature encoding.',
      status: 401,
    });
  }

  const isValidSignature = await crypto.subtle.verify(
    'HMAC',
    key,
    signatureBytes as BufferSource,
    encoder.encode(`${encodedHeader}.${encodedPayload}`)
  );

  if (!isValidSignature) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid token signature.',
      status: 401,
    });
  }

  const payload = parseJson<JwtPayload>(payloadJson);
  validateRegisteredClaims(payload, options);

  return payload;
};
