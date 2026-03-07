// Shared types and constants for AI use cases
import { BusinessContext, AIOptions } from '../../../domain/constants/ai.constants';

export interface AIConfig {
  provider: string;
  model?: string;
  temperature?: number;
  defaultOptions?: AIOptions;
}

export const SUPPORTED_PLATFORMS = ['facebook', 'instagram', 'tiktok', 'google', 'linkedin'];

export function isValidPlatform(platform: string): boolean {
  return SUPPORTED_PLATFORMS.includes(platform.toLowerCase());
}

// Intent detection and rules
export const INTENT_RULES: Record<string, any> = {
  // Will be populated based on domain constants
};

export function detectIntent(text: string): string | undefined {
  // Simple intent detection logic
  return undefined;
}
