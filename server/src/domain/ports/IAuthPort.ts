interface TokenPayload {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

interface AuthUserInfo {
  uid: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  disabled: boolean;
}

interface IAuthPort {
  verifyIdToken(token: string): Promise<TokenPayload | null>;
  revokeRefreshTokens(userId: string): Promise<void>;
  getUser(uid: string): Promise<AuthUserInfo | null>;
  userExists(uid: string): Promise<boolean>;
}

export { AuthUserInfo, IAuthPort, TokenPayload };
