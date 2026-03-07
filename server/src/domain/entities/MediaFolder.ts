import { IdGenerator } from '../services/IdGenerator';

interface MediaFolderId {
  readonly value: string;
}

interface MediaFolderProps {
  id: MediaFolderId;
  userId: string;
  name: string;
  parentId: MediaFolderId | null;
  color: string | null;
  icon: string | null;
  assetCount: number;
  order: string;
  createdAt: Date;
  updatedAt: Date;
}

class MediaFolder {
  private constructor(private readonly props: MediaFolderProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get name() { return this.props.name; }
  get parentId() { return this.props.parentId; }
  get color() { return this.props.color; }
  get icon() { return this.props.icon; }
  get assetCount() { return this.props.assetCount; }
  get order() { return this.props.order; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  get isRoot(): boolean {
    return this.props.parentId === null;
  }

  public static create = (params: Pick<MediaFolderProps, 'userId' | 'name'> & Partial<MediaFolderProps>): MediaFolder => {
    const now = new Date();
    return new MediaFolder({
      id: params.id || { value: IdGenerator.generateFolderId() },
      userId: params.userId,
      name: params.name,
      parentId: params.parentId || null,
      color: params.color || null,
      icon: params.icon || null,
      assetCount: params.assetCount || 0,
      order: params.order || 'a0',
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
    });
  };

  public static fromPersistence = (props: MediaFolderProps): MediaFolder => new MediaFolder(props);

  public static reconstitute = (props: MediaFolderProps): MediaFolder => new MediaFolder(props);

  private copyWith = (updates: Partial<MediaFolderProps>): MediaFolder =>
    new MediaFolder({ ...this.props, ...updates, updatedAt: new Date() });

  public rename = (name: string): MediaFolder =>
    this.copyWith({ name });

  public moveToParent = (parentId: MediaFolderId | null): MediaFolder =>
    this.copyWith({ parentId });

  public updateAppearance = (color: string | null, icon: string | null): MediaFolder =>
    this.copyWith({ color, icon });

  public updateAssetCount = (count: number): MediaFolder =>
    this.copyWith({ assetCount: count });

  public incrementAssetCount = (): MediaFolder =>
    this.copyWith({ assetCount: this.props.assetCount + 1 });

  public decrementAssetCount = (): MediaFolder =>
    this.copyWith({ assetCount: Math.max(0, this.props.assetCount - 1) });

  public update = (params: { name?: string; color?: string | null; icon?: string | null; order?: string }): MediaFolder =>
    this.copyWith({
      name: params.name ?? this.props.name,
      color: params.color !== undefined ? params.color : this.props.color,
      icon: params.icon !== undefined ? params.icon : this.props.icon,
      order: params.order ?? this.props.order,
    });
}

export {
  MediaFolder,
  MediaFolderId,
  MediaFolderProps,
};
