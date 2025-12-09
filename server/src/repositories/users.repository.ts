import { db } from '../config/firebase.config';
import { COLLECTIONS } from '../constants';

export interface UserData {
  email: string | null;
  displayName: string;
  photoURL: string | null;
  createdAt: Date;
  lastLogin: Date;
}

export class UsersRepository {
  private collection = db.collection(COLLECTIONS.USERS);

  async createOrUpdateUser(uid: string, userData: Partial<UserData>): Promise<void> {
    const userRef = this.collection.doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      await userRef.set({
        ...userData,
        createdAt: new Date(),
        lastLogin: new Date()
      });
    } else {
      await userRef.update({
        lastLogin: new Date()
      });
    }
  }

  async getUserById(uid: string): Promise<any | null> {
    const userDoc = await this.collection.doc(uid).get();
    return userDoc.exists ? userDoc.data() : null;
  }
}

export const usersRepository = new UsersRepository();