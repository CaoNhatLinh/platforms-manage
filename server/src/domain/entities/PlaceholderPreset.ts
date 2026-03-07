import { IdGenerator } from '../services/IdGenerator';

class PlaceholderPresetId {
    constructor(public readonly value: string) {
        if (!value?.trim()) throw new Error('PlaceholderPresetId cannot be empty');
    }

    public static generate = (): PlaceholderPresetId =>
        new PlaceholderPresetId(IdGenerator.generatePlaceholderPresetId());

    public equals = (other: PlaceholderPresetId): boolean =>
        this.value === other.value;
}

type PlaceholderType = 'static' | 'dynamic';

interface PlaceholderPresetProps {
    id: PlaceholderPresetId;
    userId: string;
    key: string;
    label: string;
    category: string;
    type: PlaceholderType;
    sampleValue: string;
    description: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}

class PlaceholderPreset {
    private constructor(private readonly props: PlaceholderPresetProps) { }

    get id() { return this.props.id; }
    get userId() { return this.props.userId; }
    get key() { return this.props.key; }
    get label() { return this.props.label; }
    get category() { return this.props.category; }
    get type() { return this.props.type; }
    get sampleValue() { return this.props.sampleValue; }
    get description() { return this.props.description; }
    get isSystem() { return this.props.isSystem; }
    get createdAt() { return this.props.createdAt; }
    get updatedAt() { return this.props.updatedAt; }

    get isDynamic(): boolean { return this.props.type === 'dynamic'; }

    public toDTO() {
        return {
            id: this.id.value,
            key: this.key,
            label: this.label,
            category: this.category,
            type: this.type,
            sampleValue: this.sampleValue,
            description: this.description,
            isSystem: this.isSystem,
            createdAt: this.createdAt.toISOString(),
            updatedAt: this.updatedAt.toISOString(),
        };
    }
    get isStatic(): boolean { return this.props.type === 'static'; }

    public static create = (data: Pick<PlaceholderPresetProps, 'userId' | 'key' | 'label' | 'category' | 'type' | 'sampleValue'> & Partial<PlaceholderPresetProps>): PlaceholderPreset => {
        const now = new Date();
        return new PlaceholderPreset({
            id: data.id || PlaceholderPresetId.generate(),
            userId: data.userId,
            key: data.key,
            label: data.label,
            category: data.category,
            type: data.type,
            sampleValue: data.sampleValue,
            description: data.description ?? null,
            isSystem: data.isSystem ?? false,
            createdAt: data.createdAt || now,
            updatedAt: data.updatedAt || now,
        });
    };

    public static fromPersistence = (id: string, data: Omit<PlaceholderPresetProps, 'id'>): PlaceholderPreset =>
        new PlaceholderPreset({ id: new PlaceholderPresetId(id), ...data });

    private copyWith = (updates: Partial<PlaceholderPresetProps>): PlaceholderPreset =>
        new PlaceholderPreset({ ...this.props, ...updates, updatedAt: new Date() });

    public update = (data: { label?: string; sampleValue?: string; description?: string | null }): PlaceholderPreset =>
        this.copyWith({
            label: data.label ?? this.props.label,
            sampleValue: data.sampleValue ?? this.props.sampleValue,
            description: data.description !== undefined ? data.description : this.props.description,
        });
}

export {
    PlaceholderPreset,
    PlaceholderPresetId,
    PlaceholderPresetProps,
    PlaceholderType,
};
