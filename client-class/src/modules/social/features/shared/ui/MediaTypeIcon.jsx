import React from "react";

import { HiFilm, HiLink as LinkIcon, HiVideoCamera } from "react-icons/hi2";
import { MdAutoAwesomeMotion, MdPhotoLibrary } from "react-icons/md";

/**
 * Shared media type icon component.
 * Renders the appropriate icon based on the media type.
 *
 * @param {string} type - Media type: video, carousel, link, text, story, reel, image
 * @param {number} size - Icon size in pixels (default: 14)
 * @param {string} className - Additional CSS classes for the icon
 */
const MediaTypeIcon = ({ type, size = 14, className = "text-white drop-shadow-md" }) => {
  const iconProps = { size, className };
  switch (type?.toLowerCase()) {
    case "video":
      return <HiVideoCamera {...iconProps} />;
    case "carousel":
      return <MdAutoAwesomeMotion {...iconProps} />;
    case "link":
      return <LinkIcon {...iconProps} />;
    case "text":
      return <span className="text-slate-400 font-bold text-xs">Aa</span>;
    case "story":
      return <span className="text-purple-300 font-bold text-xs">S</span>;
    case "reel":
      return <HiFilm {...iconProps} />;
    case "image":
    default:
      return <MdPhotoLibrary {...iconProps} />;
  }
};

export default MediaTypeIcon;
