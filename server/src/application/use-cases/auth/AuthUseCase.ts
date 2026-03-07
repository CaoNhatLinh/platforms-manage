/**
 * AuthUseCase - handles authentication logic using an abstracted auth port
 */

import { IAuthPort, TokenPayload } from '../../../domain/ports/IAuthPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface IAuthUseCase {
  verifyToken(token: string): Promise<TokenPayload | null>;
  refreshToken(refreshToken: string, requestId: string): Promise<TokenPair>;
  revokeToken(userId: string): Promise<void>;
}

export class AuthUseCase implements IAuthUseCase {
  constructor(
    private readonly authPort: IAuthPort, // Injected - no direct Firebase import
    private readonly logger: ILogger
  ) {}

  /**
   * Verify ID token using abstracted auth port
   */
  public async verifyToken(token: string): Promise<TokenPayload | null> {
    try {
      return await this.authPort.verifyIdToken(token);
    } catch (error) {
      this.logger.warn('Token verification failed', {
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      return null;
    }
  }

  /**
   * Refresh token - Firebase handles this client-side
   * Server chỉ validate token mới
   */
  public async refreshToken(refreshToken: string, requestId: string): Promise<TokenPair> {
    throw new DomainError({
      code: ErrorCode.OPERATION_NOT_SUPPORTED,
      severity: ErrorSeverity.MEDIUM,
      safeMessage: 'Token refresh should be handled client-side with Firebase SDK',
      context: {
        requestId,
        businessId: 'unknown', // no userId available
        platform: 'system',
        action: 'refresh_token',
        metadata: { refreshTokenProvided: !!refreshToken },
      },
      isRecoverable: false,
    });
  }

  /**
   * Revoke tất cả refresh tokens của user
   */
  public async revokeToken(userId: string): Promise<void> {
    try {
      await this.authPort.revokeRefreshTokens(userId);
      this.logger.info('Tokens revoked', { userId });
    } catch (error) {
      this.logger.error('Failed to revoke tokens', {
        userId,
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }
}
