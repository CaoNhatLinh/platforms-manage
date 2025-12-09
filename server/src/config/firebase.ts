import admin from 'firebase-admin';
import { ServiceAccount } from 'firebase-admin/app';
import serviceAccount from './serviceAccountKey.json';

const serviceAccountParams = {
  ...serviceAccount,
  private_key: serviceAccount.private_key.replace(/\\n/g, '\n')
} as ServiceAccount;

admin.initializeApp({
  credential: admin.credential.cert(serviceAccountParams),
  databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`,
  storageBucket: `${serviceAccount.project_id}.firebasestorage.app`
});

import { getFirestore } from 'firebase-admin/firestore';



export const db = getFirestore(admin.app(), 'gocres');
db.settings({ ignoreUndefinedProperties: true });
export const auth = admin.auth();
export default admin;
