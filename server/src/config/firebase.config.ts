import admin from 'firebase-admin';
import { ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import serviceAccount from './serviceAccountKey.json';
class FirebaseManager {
  private static instance: FirebaseManager;
  private initialized = false;
  public settingsSet = false;

  private constructor() {}

  static getInstance(): FirebaseManager {
    if (!FirebaseManager.instance) {
      FirebaseManager.instance = new FirebaseManager();
    }
    return FirebaseManager.instance;
  }

  initialize(): void {
    if (this.initialized) {
      return;
    }
    if (admin.apps.length > 0) {
      this.initialized = true;
      return;
    }

    const serviceAccountParams = {
      ...serviceAccount,
      private_key: serviceAccount.private_key.replace(/\\n/g, '\n'),
    } as ServiceAccount;

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccountParams),
      databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`,
      storageBucket: `${serviceAccount.project_id}.firebasestorage.app`,
    });

    this.initialized = true;
  }

  getDb() {
    return getFirestore(admin.app(), 'gocres');
  }

  getAuth() {
    return admin.auth();
  }

  getAdmin() {
    return admin;
  }

  isSettingsSet(): boolean {
    return this.settingsSet;
  }

  setSettingsSet(value: boolean): void {
    this.settingsSet = value;
  }
}
const firebaseManager = FirebaseManager.getInstance();
firebaseManager.initialize();

export const db = firebaseManager.getDb();
try {
  db.settings({ ignoreUndefinedProperties: true });
} catch (error) {
}
export const auth = firebaseManager.getAuth();
export default firebaseManager.getAdmin();
