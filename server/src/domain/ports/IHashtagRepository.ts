interface HashtagGroup {
  id: string;
  userId: string;
  name: string;
  tags: string[];
  platform: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface IHashtagRepository {
  getByUser(userId: string, platform?: string): Promise<HashtagGroup[]>;
  getById(userId: string, id: string): Promise<HashtagGroup | null>;
  create(userId: string, data: Omit<HashtagGroup, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<HashtagGroup>;
  update(userId: string, id: string, data: Partial<Pick<HashtagGroup, 'name' | 'tags' | 'platform'>>): Promise<void>;
  delete(userId: string, id: string): Promise<void>;
}

export { HashtagGroup, IHashtagRepository };
