
export const META_ERROR_CODES = {
    RATE_LIMIT: 'RATE_LIMIT',
    INVALID_TOKEN: 'INVALID_TOKEN',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    DUPLICATE_POST: 'DUPLICATE_POST',
    UNKNOWN: 'UNKNOWN'
};

export const detectMetaErrorType = (error: any): { code: string; friendlyMessage: string } => {
    const errorMessage = (error.response?.data?.error?.message || error.message || '').toLowerCase();
    const errorCode = error.response?.data?.error?.code;
    const errorSubcode = error.response?.data?.error?.error_subcode;

    // --- 1. Rate Limit & Spam (Codes 4, 17, 9, 32, 613) ---
    // Code 4: Application request limit reached
    // Code 17: User request limit reached
    // Code 9: Application request limit reached (deprecated but possible)
    // Code 32: Page request limit reached
    // Code 613: Calls to this API have exceeded the rate limit
    if (errorCode === 4 || errorCode === 17 || errorCode === 9 || errorCode === 32 || errorCode === 613 ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('spam') ||
        errorMessage.includes('too many calls')) {
        return {
            code: META_ERROR_CODES.RATE_LIMIT,
            friendlyMessage: 'System is busy or sending too many requests. Please try again in 10-15 minutes.'
        };
    }

    // --- 2. Auth, Session & Token (Codes 190, 102, 104, 463, 467) ---
    // Code 190: Invalid OAuth 2.0 Access Token (expired, revoked, user changed password)
    // Code 102: API session, invalid login parameters
    // Code 104: Incorrect signature, invalid access token definition
    // Code 463: Expiration of session key
    // Code 467: Access to this Media is not allowed (often related to token scope)
    if (errorCode === 190 || errorCode === 102 || errorCode === 104 || errorCode === 463 || errorCode === 467 ||
        errorMessage.includes('access token') ||
        errorMessage.includes('session invalid') ||
        errorMessage.includes('validate') ||
        errorSubcode === 463 || errorSubcode === 467 || errorSubcode === 490) { // 490: User is checkpointed

        let msg = 'Session expired or invalid.';
        if (errorSubcode === 460) msg = 'Session invalid. Password may have changed.';
        if (errorSubcode === 463) msg = 'Session expired.';

        return {
            code: META_ERROR_CODES.INVALID_TOKEN,
            friendlyMessage: `${msg} Please reconnect your social account.`
        };
    }

    // --- 3. Permissions & Scope (Codes 10, 200 - 299) ---
    // Code 10: Application does not have permission for this action
    // Code 200: Permissions error (User has not authorized application to perform this action)
    if (errorCode === 10 || (errorCode >= 200 && errorCode <= 299) ||
        errorMessage.includes('permission') ||
        errorMessage.includes('authorization') ||
        errorMessage.includes('insufficient scope')) {
        return {
            code: META_ERROR_CODES.PERMISSION_DENIED,
            friendlyMessage: 'Permission denied. The account does not have sufficient rights (e.g., Pages Show List, Publish Video). Please check app settings on Facebook.'
        };
    }

    // --- 4. Content & Duplication (Codes 506) ---
    // Code 506: Duplicate Post
    if (errorCode === 506 || errorMessage.includes('duplicate')) {
        return {
            code: META_ERROR_CODES.DUPLICATE_POST,
            friendlyMessage: 'This content has been posted recently. Facebook prevents duplicate posts.'
        };
    }

    // --- 5. Media & Upload Constraints (Codes 100 subcodes, 1363xxx Video API) ---
    // Error 100 usually means invalid parameter, but combined with specific messages means file issues
    // Code 1363030: Video Upload Timeout
    // Code 1363042: No permission to upload video
    // Code 1363127: Video Story Requirements (Height/Width)
    if (errorCode === 1363030) {
        return {
            code: 'MEDIA_TIMEOUT',
            friendlyMessage: 'Video upload timed out. The file might be too large or connection is slow.'
        };
    }

    // General Media Params Check
    if (errorCode === 1363127 ||
        errorMessage.includes('height') ||
        errorMessage.includes('width') ||
        errorMessage.includes('aspect ratio') ||
        errorMessage.includes('resolution') ||
        errorMessage.includes('media file') ||
        (errorCode === 100 && errorMessage.includes('image'))) {

        let detail = 'Media file does not meet platform requirements.';

        if (errorMessage.includes('height')) {
            const heightMatch = errorMessage.match(/height of (\d+)/);
            const reqMatch = errorMessage.match(/required of (\d+)/);
            if (heightMatch && reqMatch) {
                detail = `Video height (${heightMatch[1]}px) is too low. Required minimum is ${reqMatch[1]}px.`;
            } else {
                detail = 'Video height is too small for this placement (e.g. Story requires 960px+).';
            }
        }
        else if (errorMessage.includes('aspect ratio')) detail = 'Invalid aspect ratio. Stories/Reels recommend 9:16.';
        else if (errorMessage.includes('duration')) detail = 'Video duration is invalid (too short or too long).';
        else if (errorMessage.includes('size')) detail = 'File size is too large or too small.';
        else if (errorMessage.includes('format')) detail = 'Unsupported file format.';

        return {
            code: 'MEDIA_CONSTRAINT',
            friendlyMessage: detail
        };
    }

    // --- 6. Temporary / Service Issues (Code 1, 2) ---
    if (errorCode === 1 || errorCode === 2 || errorMessage.includes('unexpected error')) {
        return {
            code: 'PLATFORM_ERROR',
            friendlyMessage: 'Facebook platform specific error. Please try again later.'
        };
    }

    // Fallback
    return {
        code: META_ERROR_CODES.UNKNOWN,
        friendlyMessage: error.response?.data?.error?.message || error.message || 'Unknown error from Meta Platform'
    };
};

export const handleMetaError = (error: any, context: string) => {
    const { code, friendlyMessage } = detectMetaErrorType(error);
    console.error(`[Meta Service] ${context} failed:`, error.response?.data || error.message);

    const customError = new Error(friendlyMessage);
    (customError as any).errorCode = code;
    (customError as any).originalError = error.response?.data?.error || error.message;
    throw customError;
};
