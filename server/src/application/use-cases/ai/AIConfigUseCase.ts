import { ILogger } from '@domain/ports/ILogger';

import { AIConfig } from './AIUseCaseTypes';

export interface IAIConfigUseCase {
  getConfig(userId: string): Promise<AIConfig>;
  saveConfig(userId: string, config: Partial<AIConfig>): Promise<void>;
}

export class AIConfigUseCase implements IAIConfigUseCase {
  private readonly userConfigs: Map<string, AIConfig> = new Map();

  constructor(private readonly logger: ILogger) {}

  /**
   * Lấy AI config của user
   */
  public async getConfig(userId: string): Promise<AIConfig> {
    const cached = this.userConfigs.get(userId);
    if (cached) {
      return cached;
    }

    return {
      provider: 'gemini',
      model: 'gemini-2.5-flash-lite',
      temperature: 0.7,
    };
  }

  /**
   * Lưu AI config của user
   */
  public async saveConfig(userId: string, config: Partial<AIConfig>): Promise<void> {
    const current = await this.getConfig(userId);
    const updated = { ...current, ...config };

    this.userConfigs.set(userId, updated);
    this.logger.info('AI config saved', { userId, metadata: { config: updated } });
  }
}
