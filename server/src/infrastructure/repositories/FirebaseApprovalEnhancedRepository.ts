
import admin from 'firebase-admin';
import {
  CommentReaction,
  EmojiType,
  ReactionSummary,
  ALLOWED_EMOJIS,
} from '../../domain/entities/CommentReaction';
import { PostVersion, VersionChange } from '../../domain/entities/PostVersion';
import { ApprovalDeadline, UrgencyLevel, DeadlineReminder } from '../../domain/entities/ApprovalDeadline';
import { QuickReplyTemplate, TemplateCategory, DEFAULT_TEMPLATES } from '../../domain/entities/QuickReplyTemplate';
import { UserReadReceipt, CommentReadSummary } from '../../domain/entities/UserReadReceipt';
import {
  IReactionRepository,
  IVersionRepository,
  IDeadlineRepository,
  IQuickReplyTemplateRepository,
  IReadReceiptRepository,
} from '../../domain/ports/IApprovalEnhancedRepository';
import { IdGenerator } from '../../domain/services/IdGenerator';

interface FirebaseReaction {
  commentId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  emoji: string;
  createdAt: admin.firestore.Timestamp;
}

export class FirebaseReactionRepository implements IReactionRepository {
  private readonly collectionName = 'comment_reactions';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async addReaction(reaction: CommentReaction): Promise<CommentReaction> {
    const data: FirebaseReaction = {
      commentId: reaction.commentId,
      userId: reaction.userId,
      userName: reaction.userName,
      userAvatar: reaction.userAvatar,
      emoji: reaction.emoji,
      createdAt: admin.firestore.Timestamp.fromDate(reaction.createdAt),
    };
    await this.firestore.collection(this.collectionName).doc(reaction.id.value).set(data);
    return reaction;
  }

  async removeReaction(commentId: string, userId: string, emoji: EmojiType): Promise<void> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('commentId', '==', commentId)
      .where('userId', '==', userId)
      .where('emoji', '==', emoji)
      .limit(1)
      .get();

    if (!snapshot.empty) {
      await snapshot.docs[0].ref.delete();
    }
  }

  async findByCommentId(commentId: string): Promise<CommentReaction[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('commentId', '==', commentId)
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseReaction));
  }

  async getReactionSummaries(commentIds: string[], currentUserId: string): Promise<Map<string, ReactionSummary[]>> {
    const result = new Map<string, ReactionSummary[]>();
    if (commentIds.length === 0) return result;
    const chunks = this.chunkArray(commentIds, 10);
    const allReactions: CommentReaction[] = [];

    for (const chunk of chunks) {
      const snapshot = await this.firestore
        .collection(this.collectionName)
        .where('commentId', 'in', chunk)
        .get();
      allReactions.push(
        ...snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseReaction))
      );
    }
    for (const commentId of commentIds) {
      const commentReactions = allReactions.filter((r) => r.commentId === commentId);
      const emojiMap = new Map<EmojiType, CommentReaction[]>();

      for (const reaction of commentReactions) {
        const existing = emojiMap.get(reaction.emoji) || [];
        existing.push(reaction);
        emojiMap.set(reaction.emoji, existing);
      }

      const summaries: ReactionSummary[] = [];
      for (const [emoji, reactions] of emojiMap) {
        summaries.push({
          emoji,
          count: reactions.length,
          users: reactions.map((r) => ({
            userId: r.userId,
            userName: r.userName,
            userAvatar: r.userAvatar,
          })),
          hasReacted: reactions.some((r) => r.userId === currentUserId),
        });
      }

      result.set(commentId, summaries);
    }

    return result;
  }

  async toggleReaction(reaction: CommentReaction): Promise<{ added: boolean; reaction?: CommentReaction }> {
    return this.firestore.runTransaction(async (transaction) => {
      const existingSnapshot = await this.firestore
        .collection(this.collectionName)
        .where('commentId', '==', reaction.commentId)
        .where('userId', '==', reaction.userId)
        .where('emoji', '==', reaction.emoji)
        .limit(1)
        .get();

      if (!existingSnapshot.empty) {
        transaction.delete(existingSnapshot.docs[0].ref);
        return { added: false };
      }
      const data: FirebaseReaction = {
        commentId: reaction.commentId,
        userId: reaction.userId,
        userName: reaction.userName,
        userAvatar: reaction.userAvatar,
        emoji: reaction.emoji,
        createdAt: admin.firestore.Timestamp.fromDate(reaction.createdAt),
      };
      const newDocRef = this.firestore.collection(this.collectionName).doc(reaction.id.value);
      transaction.set(newDocRef, data);
      return { added: true, reaction };
    });
  }

  private mapToDomain(id: string, data: FirebaseReaction): CommentReaction {
    return CommentReaction.reconstitute({
      id: { value: id },
      commentId: data.commentId,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar,
      emoji: data.emoji as EmojiType,
      createdAt: data.createdAt.toDate(),
    });
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  async deleteByCommentIds(commentIds: string[]): Promise<number> {
    if (commentIds.length === 0) return 0;

    let totalDeleted = 0;
    const chunks = this.chunkArray(commentIds, 10);

    for (const chunk of chunks) {
      const snapshot = await this.firestore
        .collection(this.collectionName)
        .where('commentId', 'in', chunk)
        .get();

      if (!snapshot.empty) {
        const batch = this.firestore.batch();
        snapshot.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();
        totalDeleted += snapshot.size;
      }
    }

    return totalDeleted;
  }
}

interface FirebaseVersion {
  postId: string;
  version: number;
  content: string;
  media: Array<{ url: string; type: string; thumbnailUrl?: string }>;
  firstComment?: string;
  scheduledTime: admin.firestore.Timestamp | null;
  targetAccountIds: string[];
  userId: string;
  userName: string;
  userAvatar?: string;
  changes: VersionChange[];
  createdAt: admin.firestore.Timestamp;
}

export class FirebaseVersionRepository implements IVersionRepository {
  private readonly collectionName = 'post_versions';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async save(version: PostVersion): Promise<PostVersion> {
    const data: FirebaseVersion = {
      postId: version.postId,
      version: version.version,
      content: version.content,
      media: version.media.map((m) => ({ url: m.url, type: m.type, thumbnailUrl: m.thumbnailUrl })),
      firstComment: version.firstComment,
      scheduledTime: version.scheduledTime
        ? admin.firestore.Timestamp.fromDate(version.scheduledTime)
        : null,
      targetAccountIds: version.targetAccountIds,
      userId: version.userId,
      userName: version.userName,
      userAvatar: version.userAvatar,
      changes: version.changes,
      createdAt: admin.firestore.Timestamp.fromDate(version.createdAt),
    };
    await this.firestore.collection(this.collectionName).doc(version.id.value).set(data);
    return version;
  }

  async findByPostId(postId: string): Promise<PostVersion[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .orderBy('version', 'asc')
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseVersion));
  }

  async findByPostIdAndVersion(postId: string, version: number): Promise<PostVersion | null> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('version', '==', version)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    return this.mapToDomain(snapshot.docs[0].id, snapshot.docs[0].data() as FirebaseVersion);
  }

  async getLatestVersionNumber(postId: string): Promise<number> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .orderBy('version', 'desc')
      .limit(1)
      .get();

    if (snapshot.empty) return 0;
    return (snapshot.docs[0].data() as FirebaseVersion).version;
  }

  async compareVersions(postId: string, versionA: number, versionB: number): Promise<VersionChange[]> {
    const [a, b] = await Promise.all([
      this.findByPostIdAndVersion(postId, versionA),
      this.findByPostIdAndVersion(postId, versionB),
    ]);

    if (!a || !b) return [];
    return PostVersion.compareVersions(a, b);
  }

  private mapToDomain(id: string, data: FirebaseVersion): PostVersion {
    return PostVersion.reconstitute({
      id: { value: id },
      postId: data.postId,
      version: data.version,
      content: data.content,
      media: data.media.map((m) => ({
        url: m.url,
        type: m.type as 'image' | 'video',
        thumbnailUrl: m.thumbnailUrl,
      })),
      firstComment: data.firstComment,
      scheduledTime: data.scheduledTime?.toDate() || null,
      targetAccountIds: data.targetAccountIds,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar,
      changes: data.changes,
      createdAt: data.createdAt.toDate(),
    });
  }

  async deleteByPostId(postId: string): Promise<void> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .get();

    if (snapshot.empty) return;

    const batch = this.firestore.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

interface FirebaseDeadline {
  postId: string;
  deadline: admin.firestore.Timestamp;
  setBy: string;
  setByName: string;
  assignedTo: string | null;
  assignedToName: string | null;
  reminders: Array<{ sentAt: admin.firestore.Timestamp; type: string; recipientId: string }>;
  escalatedAt: admin.firestore.Timestamp | null;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseDeadlineRepository implements IDeadlineRepository {
  private readonly collectionName = 'approval_deadlines';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async save(deadline: ApprovalDeadline): Promise<ApprovalDeadline> {
    const data: FirebaseDeadline = {
      postId: deadline.postId,
      deadline: admin.firestore.Timestamp.fromDate(deadline.deadline),
      setBy: deadline.setBy,
      setByName: deadline.setByName,
      assignedTo: deadline.assignedTo,
      assignedToName: deadline.assignedToName,
      reminders: deadline.reminders.map((r) => ({
        sentAt: admin.firestore.Timestamp.fromDate(r.sentAt),
        type: r.type,
        recipientId: r.recipientId,
      })),
      escalatedAt: deadline.escalatedAt
        ? admin.firestore.Timestamp.fromDate(deadline.escalatedAt)
        : null,
      createdAt: admin.firestore.Timestamp.fromDate(deadline.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(deadline.updatedAt),
    };
    await this.firestore.collection(this.collectionName).doc(deadline.id.value).set(data);
    return deadline;
  }

  async findByPostId(postId: string): Promise<ApprovalDeadline | null> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    return this.mapToDomain(snapshot.docs[0].id, snapshot.docs[0].data() as FirebaseDeadline);
  }

  async findByDateRange(start: Date, end: Date): Promise<ApprovalDeadline[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('deadline', '>=', admin.firestore.Timestamp.fromDate(start))
      .where('deadline', '<=', admin.firestore.Timestamp.fromDate(end))
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseDeadline));
  }

  async findByUrgency(urgency: UrgencyLevel): Promise<ApprovalDeadline[]> {
    const now = new Date();
    let snapshot;

    if (urgency === 'overdue') {
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      snapshot = await this.firestore
        .collection(this.collectionName)
        .where('deadline', '<', admin.firestore.Timestamp.fromDate(now))
        .where('deadline', '>=', admin.firestore.Timestamp.fromDate(sevenDaysAgo))
        .get();
    } else if (urgency === 'critical') {
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      snapshot = await this.firestore
        .collection(this.collectionName)
        .where('deadline', '>=', admin.firestore.Timestamp.fromDate(now))
        .where('deadline', '<=', admin.firestore.Timestamp.fromDate(twoHoursFromNow))
        .get();
    } else if (urgency === 'warning') {
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      const eightHoursFromNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);
      snapshot = await this.firestore
        .collection(this.collectionName)
        .where('deadline', '>', admin.firestore.Timestamp.fromDate(twoHoursFromNow))
        .where('deadline', '<=', admin.firestore.Timestamp.fromDate(eightHoursFromNow))
        .get();
    } else {
      const eightHoursFromNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);
      snapshot = await this.firestore
        .collection(this.collectionName)
        .where('deadline', '>', admin.firestore.Timestamp.fromDate(eightHoursFromNow))
        .get();
    }

    return snapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseDeadline)
    );
  }

  async findNeedingReminders(): Promise<ApprovalDeadline[]> {
    const now = new Date();
    const twentyFiveHoursFromNow = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('deadline', '>=', admin.firestore.Timestamp.fromDate(now))
      .where('deadline', '<=', admin.firestore.Timestamp.fromDate(twentyFiveHoursFromNow))
      .get();

    const deadlines = snapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseDeadline)
    );
    return deadlines.filter((d) => d.needsReminder());
  }

  async deleteByPostId(postId: string): Promise<void> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .get();

    const batch = this.firestore.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  async recordReminder(postId: string, reminder: DeadlineReminder): Promise<void> {
    const deadline = await this.findByPostId(postId);
    if (deadline) {
      const updated = deadline.withReminder(reminder);
      await this.save(updated);
    }
  }

  private mapToDomain(id: string, data: FirebaseDeadline): ApprovalDeadline {
    return ApprovalDeadline.reconstitute({
      id: { value: id },
      postId: data.postId,
      deadline: data.deadline.toDate(),
      setBy: data.setBy,
      setByName: data.setByName,
      assignedTo: data.assignedTo,
      assignedToName: data.assignedToName,
      reminders: data.reminders.map((r) => ({
        sentAt: r.sentAt.toDate(),
        type: r.type as 'email' | 'push' | 'in_app',
        recipientId: r.recipientId,
      })),
      escalatedAt: data.escalatedAt?.toDate() || null,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    });
  }
}

interface FirebaseTemplate {
  userId: string | null;
  category: string;
  title: string;
  text: string;
  emoji?: string;
  usageCount: number;
  isSystem: boolean;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseQuickReplyTemplateRepository implements IQuickReplyTemplateRepository {
  private readonly collectionName = 'quick_reply_templates';
  private systemTemplatesInitialized = false;

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async findAll(userId: string): Promise<QuickReplyTemplate[]> {
    await this.ensureSystemTemplates();

    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('userId', 'in', [null, userId])
      .orderBy('usageCount', 'desc')
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseTemplate));
  }

  async findByCategory(userId: string, category: TemplateCategory): Promise<QuickReplyTemplate[]> {
    await this.ensureSystemTemplates();

    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('userId', 'in', [null, userId])
      .where('category', '==', category)
      .orderBy('usageCount', 'desc')
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseTemplate));
  }

  async save(template: QuickReplyTemplate): Promise<QuickReplyTemplate> {
    const data: FirebaseTemplate = {
      userId: template.userId,
      category: template.category,
      title: template.title,
      text: template.text,
      emoji: template.emoji,
      usageCount: template.usageCount,
      isSystem: template.isSystem,
      createdAt: admin.firestore.Timestamp.fromDate(template.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(template.updatedAt),
    };
    await this.firestore.collection(this.collectionName).doc(template.id.value).set(data);
    return template;
  }

  async delete(templateId: string, userId: string): Promise<void> {
    const doc = await this.firestore.collection(this.collectionName).doc(templateId).get();
    if (doc.exists) {
      const data = doc.data() as FirebaseTemplate;
      if (data.userId === userId && !data.isSystem) {
        await doc.ref.delete();
      }
    }
  }

  async incrementUsage(templateId: string): Promise<void> {
    await this.firestore
      .collection(this.collectionName)
      .doc(templateId)
      .update({
        usageCount: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.Timestamp.now(),
      });
  }

  async getMostUsed(userId: string, limit = 5): Promise<QuickReplyTemplate[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('userId', 'in', [null, userId])
      .orderBy('usageCount', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebaseTemplate));
  }

  private async ensureSystemTemplates(): Promise<void> {
    if (this.systemTemplatesInitialized) return;

    const existing = await this.firestore
      .collection(this.collectionName)
      .where('isSystem', '==', true)
      .limit(1)
      .get();

    if (existing.empty) {
      const batch = this.firestore.batch();
      for (const t of DEFAULT_TEMPLATES) {
        const id = IdGenerator.generateTemplateId();
        const ref = this.firestore.collection(this.collectionName).doc(id);
        batch.set(ref, {
          userId: null,
          category: t.category,
          title: t.title,
          text: t.text,
          emoji: t.emoji,
          usageCount: 0,
          isSystem: true,
          createdAt: admin.firestore.Timestamp.now(),
          updatedAt: admin.firestore.Timestamp.now(),
        });
      }
      await batch.commit();
    }

    this.systemTemplatesInitialized = true;
  }

  private mapToDomain(id: string, data: FirebaseTemplate): QuickReplyTemplate {
    return QuickReplyTemplate.reconstitute({
      id: { value: id },
      userId: data.userId,
      category: data.category as TemplateCategory,
      title: data.title,
      text: data.text,
      emoji: data.emoji,
      usageCount: data.usageCount,
      isSystem: data.isSystem,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    });
  }
}

interface FirebaseReadReceipt {
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  lastReadCommentId: string | null;
  lastReadAt: admin.firestore.Timestamp;
  unreadCount: number;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseReadReceiptRepository implements IReadReceiptRepository {
  private readonly collectionName = 'user_read_receipts';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async markAsRead(postId: string, userId: string, lastCommentId: string): Promise<UserReadReceipt> {
    const existing = await this.findByPostAndUser(postId, userId);
    const id = existing?.id.value || IdGenerator.generateReadReceiptId();

    const receipt = UserReadReceipt.create({
      id: { value: id },
      postId,
      userId,
      userName: existing?.userName || '',
      userAvatar: existing?.userAvatar,
      lastReadCommentId: lastCommentId,
      lastReadAt: new Date(),
      unreadCount: 0,
    });

    const data: FirebaseReadReceipt = {
      postId: receipt.postId,
      userId: receipt.userId,
      userName: receipt.userName,
      userAvatar: receipt.userAvatar,
      lastReadCommentId: receipt.lastReadCommentId,
      lastReadAt: admin.firestore.Timestamp.fromDate(receipt.lastReadAt),
      unreadCount: receipt.unreadCount,
      createdAt: admin.firestore.Timestamp.fromDate(receipt.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(receipt.updatedAt),
    };

    await this.firestore.collection(this.collectionName).doc(id).set(data, { merge: true });
    return receipt;
  }

  async findByPostAndUser(postId: string, userId: string): Promise<UserReadReceipt | null> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    return this.mapToDomain(snapshot.docs[0].id, snapshot.docs[0].data() as FirebaseReadReceipt);
  }

  async findByPostId(postId: string): Promise<UserReadReceipt[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .get();

    return snapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseReadReceipt)
    );
  }

  async getUnreadCountForUser(userId: string): Promise<number> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('userId', '==', userId)
      .where('unreadCount', '>', 0)
      .get();

    return snapshot.docs.reduce((sum, doc) => {
      const data = doc.data() as FirebaseReadReceipt;
      return sum + data.unreadCount;
    }, 0);
  }

  async getUnreadCountsByPost(userId: string): Promise<Map<string, number>> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('userId', '==', userId)
      .get();

    const result = new Map<string, number>();
    snapshot.docs.forEach((doc) => {
      const data = doc.data() as FirebaseReadReceipt;
      if (data.unreadCount > 0) {
        result.set(data.postId, data.unreadCount);
      }
    });

    return result;
  }

  async incrementUnreadForPost(postId: string, excludeUserId: string): Promise<void> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('userId', '!=', excludeUserId)
      .get();

    const batch = this.firestore.batch();
    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, {
        unreadCount: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });

    await batch.commit();
  }

  async getCommentReadSummary(commentId: string): Promise<CommentReadSummary> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('lastReadCommentId', '==', commentId)
      .get();

    const readers = snapshot.docs.map((doc) => {
      const data = doc.data() as FirebaseReadReceipt;
      return {
        userId: data.userId,
        userName: data.userName,
        userAvatar: data.userAvatar,
        readAt: data.lastReadAt.toDate(),
      };
    });

    return {
      commentId,
      readers,
      totalReaders: readers.length,
    };
  }

  private mapToDomain(id: string, data: FirebaseReadReceipt): UserReadReceipt {
    return UserReadReceipt.reconstitute({
      id: { value: id },
      postId: data.postId,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar,
      lastReadCommentId: data.lastReadCommentId,
      lastReadAt: data.lastReadAt.toDate(),
      unreadCount: data.unreadCount,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    });
  }

  async deleteByPostId(postId: string): Promise<void> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .get();

    if (snapshot.empty) return;

    const batch = this.firestore.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}
