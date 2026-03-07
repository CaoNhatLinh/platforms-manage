interface UpdatePostCommand {
  readonly platformPostId: string;
  readonly message?: string;
  readonly isHidden?: boolean;
  readonly isPinned?: boolean;
  readonly accessToken: string;
  readonly scheduledTime?: Date;
}

interface IPostManagerPort {
  deletePost(platformPostId: string, accessToken: string): Promise<void>;
  updatePost(command: UpdatePostCommand): Promise<void>;
}

export { IPostManagerPort, UpdatePostCommand };
