/**
 * FirebaseAuthAdapter
 *
 * Infrastructure Layer - Firebase Auth implementation of IAuthPort
 */

import { auth } from '@config/firebase.config';
import { IAuthPort, TokenPayload } from '@domain/ports/IAuthPort';

export class FirebaseAuthAdapter implements IAuthPort {
  async verifyIdToken(token: string): Promise<TokenPayload | null> {
    try {
      const decodedToken = await auth.verifyIdToken(token);
      return {
        uid: decodedToken.uid,
        email: decodedToken.email,
        name: decodedToken.name,
        picture: decodedToken.picture,
      };
    } catch (error) {
      return null;
    }
  }

  async revokeRefreshTokens(userId: string): Promise<void> {
    await auth.revokeRefreshTokens(userId);
  }

  async getUser(uid: string): Promise<{
    uid: string;
    email?: string;
    displayName?: string;
    photoURL?: string;
    disabled: boolean;
  } | null> {
    try {
      const userRecord = await auth.getUser(uid);
      return {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        photoURL: userRecord.photoURL,
        disabled: userRecord.disabled,
      };
    } catch (error) {
      return null;
    }
  }

  async userExists(uid: string): Promise<boolean> {
    try {
      await auth.getUser(uid);
      return true;
    } catch (error) {
      return false;
    }
  }
}
