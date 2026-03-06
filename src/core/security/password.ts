import { compare, hash } from 'bcryptjs';
import { AppError, ERROR_CODES } from '../http/errors';

export const DEFAULT_BCRYPT_ROUNDS = 12;

const assertNonEmptyPassword = (password: string): void => {
  if (password.trim().length === 0) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Password must not be empty.',
      status: 400,
    });
  }
};

export const hashPassword = async (
  plainPassword: string,
  rounds: number = DEFAULT_BCRYPT_ROUNDS
): Promise<string> => {
  assertNonEmptyPassword(plainPassword);
  return hash(plainPassword, rounds);
};

export const verifyPassword = async (
  plainPassword: string,
  passwordHash: string
): Promise<boolean> => {
  if (!passwordHash || passwordHash.trim().length === 0) {
    return false;
  }

  assertNonEmptyPassword(plainPassword);
  return compare(plainPassword, passwordHash);
};
