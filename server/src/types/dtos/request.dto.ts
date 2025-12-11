/**
 * Request DTOs
 */


export interface PlatformCreatePostRequestDTO {
    message: string;
    link?: string;
    mediaUrls?: string[];
    visible?: boolean;
    pageAccessToken: string;
}

export interface CreatePostRequestDTO {
    message: string;
    mediaUrls?: string[];
    link?: string;
    socialAccountIds: string[];
    scheduleTime?: string;
    platformSpecific?: any;
    isReel?: boolean;
    reelTitle?: string;
}

export interface UpdatePostRequestDTO {
    message?: string;
    is_hidden?: boolean;
    is_pinned?: boolean;
}

export interface PublishInstagramRequestDTO {
    pageId: string;
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'IMAGE' | 'VIDEO' | 'CAROUSEL';
    caption?: string;
    pageAccessToken: string;
}

export interface UploadPhotoRequestDTO {
    url?: string;
    caption?: string;
    pageAccessToken: string;
}

export interface InitVideoUploadRequestDTO {
    fileName: string;
    fileSize: number;
    title?: string;
    description?: string;
    pageAccessToken: string;
}

export interface FinishVideoUploadRequestDTO {
    uploadSessionId: string;
    pageAccessToken: string;
    pageId?: string;
}
