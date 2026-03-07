import { Platform } from '../value-objects/Platform';
import { IPlatformAdapter } from './IPlatformAdapter';

interface IAdapterFactoryPort {
  getAdapter(platform: Platform): IPlatformAdapter;
  findAdapterForPostId(postId: string): IPlatformAdapter | null;
  getAllAdapters(): IPlatformAdapter[];
  isSupported(platform: Platform): boolean;
}

export { IAdapterFactoryPort };
