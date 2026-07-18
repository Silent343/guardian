/**
 * El backend NUNCA manda el refresh token en el body: viaja solo en una
 * cookie HttpOnly + Secure + SameSite=Strict, scoped a /auth/refresh.
 * Por eso ninguna de estas formas tiene un campo refreshToken.
 */
export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  email: string;
  role: string;
  issuedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  passwordConfirmation: string;
}

/**
 * El backend no manda un campo 'type' para distinguir estos dos casos:
 * hay que inferirlo por la forma de la respuesta (AuthService lo hace).
 */
export type LoginResponse =
  | { kind: 'FULL_AUTH'; session: AuthSession }
  | { kind: 'MFA_REQUIRED'; mfaChallengeToken: string; expiresIn: number };

export interface MfaChallengeResponse {
  mfaChallengeToken: string;
  expiresIn: number;
  message: string;
}

export interface MfaVerifyRequest {
  mfaChallengeToken: string;
  totpCode: string;
}
