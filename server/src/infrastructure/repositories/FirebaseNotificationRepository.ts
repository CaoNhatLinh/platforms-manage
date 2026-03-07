import * as admin from 'firebase-admin';
import { INotificationRepository, Notification } from '../../domain/ports/INotificationRepository';

class FirebaseNotificationRepository implements INotificationRepository {
  constructor(private readonly firestore: admin.firestore.Firestore) { }

  public create = async (notification: Omit<Notification, 'id' | 'createdAt'>): Promise<Notification> => {
    const docRef = this.firestore.collection('notifications').doc();
    const now = admin.firestore.Timestamp.now();
    const newNotif = {
      ...notification,
      createdAt: now,
      readAt: null,
    };

    await docRef.set(newNotif);

    return {
      id: docRef.id,
      ...notification,
      createdAt: now.toDate(),
    };
  };

  public findUnreadByUserId = async (userId: string): Promise<Notification[]> => {
    const snapshot = await this.firestore
      .collection('notifications')
      .where('userId', '==', userId)
      .where('readAt', '==', null)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        userId: data.userId,
        type: data.type,
        postId: data.postId,
        platform: data.platform,
        accountName: data.accountName,
        message: data.message,
        readAt: data.readAt ? data.readAt.toDate() : undefined,
        createdAt: data.createdAt.toDate(),
      } as Notification;
    });
  };

  public markAsRead = async (id: string): Promise<void> => {
    await this.firestore.collection('notifications').doc(id).update({
      readAt: admin.firestore.Timestamp.now(),
    });
  };

  public markAllAsRead = async (userId: string): Promise<void> => {
    const batch = this.firestore.batch();
    const snapshot = await this.firestore
      .collection('notifications')
      .where('userId', '==', userId)
      .where('readAt', '==', null)
      .get();

    if (snapshot.empty) return;

    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, { readAt: admin.firestore.Timestamp.now() });
    });

    await batch.commit();
  };
}

export { FirebaseNotificationRepository };
