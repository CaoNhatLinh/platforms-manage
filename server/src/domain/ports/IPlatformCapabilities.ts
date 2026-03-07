interface IPlatformCapabilities {
  readonly platformName: string;
  supportsNativeScheduling(): boolean;
  supportsStories(): boolean;
  getMaxContentLength(): number;
  getMaxScheduleDays(): number;
  supportsFirstComment(postType?: string): boolean;
  getSupportedMediaTypes(): ('image' | 'video' | 'carousel' | 'link' | 'text')[];
  getMaxMediaCount(): number;
  getAIPlatformRules(): string;
}

export { IPlatformCapabilities };
