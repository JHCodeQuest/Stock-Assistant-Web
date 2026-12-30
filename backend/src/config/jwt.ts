export const JWT_ALGORITHM = 'HS256' as const;
export const MIN_PRODUCTION_JWT_SECRET_LENGTH = 32;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.trim().length === 0) {
    throw new Error('JWT_SECRET environment variable is required and must be non-empty.');
  }

  if (process.env.NODE_ENV === 'production' && secret.length < MIN_PRODUCTION_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_PRODUCTION_JWT_SECRET_LENGTH} characters in production.`
    );
  }

  return secret;
}
