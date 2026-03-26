import { randomBytes } from 'crypto';

const nanoid = (size: number = 21): string =>
  randomBytes(size).toString('base64url').slice(0, size);

class IdGenerator {
  public static generatePostId = (): string => `post_${nanoid(21)}`;

  public static generateGroupId = (): string => `grp_${nanoid(21)}`;

  public static generateMediaId = (): string => `media_${nanoid(21)}`;

  public static generateTaskId = (): string => `task_${nanoid(21)}`;

  public static generateLockId = (): string => `lock_${nanoid(21)}`;

  public static generateMediaAssetId = (): string => `asset_${nanoid(21)}`;

  public static generateAssetId = (): string => this.generateMediaAssetId();

  public static generateFolderId = (): string => `folder_${nanoid(21)}`;

  public static generateCaptionTemplateId = (): string => `caption_${nanoid(21)}`;

  public static generateTagId = (): string => `tag_${nanoid(21)}`;

  public static generateAccountGroupId = (): string => `agrp_${nanoid(21)}`;

  public static generatePlaceholderPresetId = (): string => `preset_${nanoid(21)}`;

  public static generateCommentId = (): string => `cmt_${nanoid(21)}`;

  public static generateReactionId = (): string => `rxn_${nanoid(21)}`;

  public static generateVersionId = (): string => `ver_${nanoid(21)}`;

  public static generateDeadlineId = (): string => `ddln_${nanoid(21)}`;

  public static generateTemplateId = (): string => `tmpl_${nanoid(21)}`;

  public static generateReadReceiptId = (): string => `rcpt_${nanoid(21)}`;

  public static generateFileSuffix = (): string => nanoid(21);
}

export { IdGenerator };
