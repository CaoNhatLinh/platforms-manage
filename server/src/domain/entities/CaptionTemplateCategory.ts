import { CaptionTemplateCategoryId } from './CaptionTemplateCategoryId';

interface CaptionTemplateCategoryProps {
  id: CaptionTemplateCategoryId;
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
}

class CaptionTemplateCategory {
  private constructor(private readonly props: CaptionTemplateCategoryProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get name() { return this.props.name; }
  get description() { return this.props.description; }
  get color() { return this.props.color; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Pick<CaptionTemplateCategoryProps, 'userId' | 'name'> & Partial<Omit<CaptionTemplateCategoryProps, 'id' | 'userId' | 'name'>>): CaptionTemplateCategory => {
    const now = new Date();
    return new CaptionTemplateCategory({
      id: CaptionTemplateCategoryId.generate(),
      userId: params.userId,
      name: params.name,
      description: params.description || null,
      color: params.color || null,
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
    });
  };

  public static fromPersistence = (id: string, data: Omit<CaptionTemplateCategoryProps, 'id'>): CaptionTemplateCategory =>
    new CaptionTemplateCategory({
      id: CaptionTemplateCategoryId.fromString(id),
      ...data,
    });

  private copyWith = (updates: Partial<CaptionTemplateCategoryProps>): CaptionTemplateCategory =>
    new CaptionTemplateCategory({ ...this.props, ...updates, updatedAt: new Date() });

  public update = (params: { name?: string; description?: string | null; color?: string | null }): CaptionTemplateCategory =>
    this.copyWith({
      name: params.name ?? this.props.name,
      description: params.description !== undefined ? params.description : this.props.description,
      color: params.color !== undefined ? params.color : this.props.color,
    });
}

export {
  CaptionTemplateCategory,
  CaptionTemplateCategoryProps,
};
