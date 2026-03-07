class CaptionTemplateCategoryId {
  private constructor(private readonly _value: string) { }

  public static generate = (): CaptionTemplateCategoryId =>
    new CaptionTemplateCategoryId(`cat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);

  public static fromString = (value: string): CaptionTemplateCategoryId => {
    if (!value?.trim()) throw new Error('CaptionTemplateCategoryId cannot be empty');
    return new CaptionTemplateCategoryId(value);
  };

  get value() { return this._value; }

  public equals = (other: CaptionTemplateCategoryId): boolean => this._value === other._value;
  public toString = (): string => this._value;
}

export { CaptionTemplateCategoryId };