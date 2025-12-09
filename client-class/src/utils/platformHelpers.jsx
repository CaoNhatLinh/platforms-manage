
import React from 'react';
import { Facebook, Instagram, MapPin } from 'lucide-react';
import { getPlatformColor, getPlatformLabel } from './platformConstants';
export const PlatformIconBase = ({ platform, size = 14 }) => {
    const normalized = platform?.toLowerCase();
    if (normalized?.includes('facebook')) {
        return <Facebook size={size} />;
    }
    if (normalized?.includes('instagram')) {
        return <Instagram size={size} />;
    }
    if (normalized?.includes('google')) {
        return <MapPin size={size} />;
    }
    return null;
};
export const PlatformBadge = ({ platform, size = 14, showLabel = false, className = '' }) => {
    const colors = getPlatformColor(platform);
    return (
        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full ${colors.bg} ${colors.text} ${className}`}>
            <PlatformIconBase platform={platform} size={size} />
            {showLabel && <span className="text-xs font-medium">{getPlatformLabel(platform)}</span>}
        </div>
    );
};
export const PlatformIcon = ({ platform, size = 12 }) => {
    const colors = getPlatformColor(platform);
    return (
        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${colors.bg} ${colors.text}`}>
            <PlatformIconBase platform={platform} size={size} />
        </span>
    );
};
