/**
 * reelTabUtils.js
 * Pure utility functions for multi-tab reel state management.
 * Extracted from ReelEditor.jsx to eliminate repeated tab-spread patterns.
 */

const PLATFORM_SUFFIXES = {
  facebook: '_fb',
  instagram: '_ig',
  tiktok: '_tt',
};

export const DEFAULT_TIKTOK_OPTIONS = Object.freeze({
  privacyLevel: 'PUBLIC_TO_EVERYONE',
  disableComment: false,
  disableDuet: false,
  disableStitch: false,
});

export function normalizeFilenameToTitle(filename) {
  if (!filename) return '';
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
  return nameWithoutExt.replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function extractTitleFromUrl(url) {
  if (!url) return '';
  try {
    const pathname = new URL(url).pathname;
    const filename = pathname.split('/').pop() || '';
    return normalizeFilenameToTitle(filename) || 'New Video';
  } catch {
    const parts = url.split('/');
    const lastPart = parts[parts.length - 1] || '';
    return normalizeFilenameToTitle(lastPart) || 'New Video';
  }
}

export function getBaseId(platformId) {
  return String(platformId).replace(/_fb$|_ig$/, '');
}

export function isSameId(id1, id2) {
  return String(id1) === String(id2);
}

export function updateReelInTab(reels, reelId, updateFn) {
  return reels.map(function (r) {
    return isSameId(r.id, reelId) ? updateFn(r) : r;
  });
}

export function getVideoThumbnail(videoUrl) {
  if (!videoUrl) return null;
  if (videoUrl.includes('.jpg') || videoUrl.includes('.png')) return videoUrl;
  if (videoUrl.includes('cloudinary.com') && videoUrl.includes('/video/')) {
    return videoUrl
      .replace('/video/upload/', '/video/upload/so_auto,w_120,h_120,c_fill/')
      .replace(/\.(mp4|mov|webm|avi|mkv)$/i, '.jpg');
  }
  return null;
}

/**
 * Cross-tab sync: update a reel across all platform tabs when editing from 'original',
 * or update only the active tab otherwise.
 * Returns a new reelsByTab object.
 */
export function syncUpdateAcrossTabs(reelsByTab, reelId, activeTab, updateFn) {
  var newReelsByTab = Object.assign({}, reelsByTab);
  var baseId = getBaseId(reelId);

  if (activeTab === 'original') {
    newReelsByTab.original = updateReelInTab(newReelsByTab.original, baseId, updateFn);
    newReelsByTab.facebook = updateReelInTab(newReelsByTab.facebook, baseId + '_fb', updateFn);
    newReelsByTab.instagram = updateReelInTab(newReelsByTab.instagram, baseId + '_ig', updateFn);
    newReelsByTab.tiktok = updateReelInTab(newReelsByTab.tiktok, baseId + '_tt', updateFn);
  } else {
    newReelsByTab[activeTab] = updateReelInTab(
      newReelsByTab[activeTab] || [],
      reelId,
      updateFn,
    );
  }

  return newReelsByTab;
}

/**
 * Add an array of new reels to ALL platform tabs at once.
 * Each platform tab gets a copy with a suffixed ID.
 */
export function addReelsToAllTabs(reelsByTab, newReels) {
  return {
    original: [].concat(reelsByTab.original, newReels),
    facebook: [].concat(
      reelsByTab.facebook,
      newReels.map(function (r) { return Object.assign({}, r, { id: r.id + '_fb' }); }),
    ),
    instagram: [].concat(
      reelsByTab.instagram,
      newReels.map(function (r) { return Object.assign({}, r, { id: r.id + '_ig' }); }),
    ),
    tiktok: [].concat(
      reelsByTab.tiktok,
      newReels.map(function (r) { return Object.assign({}, r, { id: r.id + '_tt' }); }),
    ),
  };
}

/**
 * Add a single reel only to the currently active tab.
 */
export function addReelToActiveTab(reelsByTab, newReel, activeTab) {
  var result = Object.assign({}, reelsByTab);
  if (activeTab === 'original') {
    result.original = [].concat(result.original, [newReel]);
  } else {
    var suffix = PLATFORM_SUFFIXES[activeTab] || '';
    result[activeTab] = [].concat(
      result[activeTab],
      [Object.assign({}, newReel, { id: newReel.id + suffix })],
    );
  }
  return result;
}

/**
 * Delete a reel from tabs. If activeTab is 'original', deletes from all tabs.
 * Otherwise deletes only from the active tab.
 * Returns { reelsByTab, deletedIds }.
 */
export function deleteReelFromTabs(reelsByTab, reelId, activeTab) {
  var newReelsByTab = Object.assign({}, reelsByTab);

  if (activeTab === 'original') {
    var baseId = getBaseId(reelId);
    newReelsByTab.original = newReelsByTab.original.filter(
      function (r) { return r.id !== baseId && r.id !== reelId; },
    );
    newReelsByTab.facebook = newReelsByTab.facebook.filter(
      function (r) { return r.id !== baseId + '_fb'; },
    );
    newReelsByTab.instagram = newReelsByTab.instagram.filter(
      function (r) { return r.id !== baseId + '_ig'; },
    );
    newReelsByTab.tiktok = newReelsByTab.tiktok.filter(
      function (r) { return r.id !== baseId + '_tt'; },
    );
  } else {
    newReelsByTab[activeTab] = (newReelsByTab[activeTab] || []).filter(
      function (r) { return r.id !== reelId; },
    );
  }

  return newReelsByTab;
}

/**
 * Build media list from reels for syncing to parent props.
 */
export function buildMediaList(reelsByTab, activeTab) {
  var reels = reelsByTab[activeTab] || reelsByTab.original || [];
  return reels.map(function (reel) {
    return {
      file: reel.file,
      url: reel.url,
      thumbnailUrl: reel.thumbnailUrl,
      type: 'video',
      resource_type: 'video',
      title: reel.title,
      description: reel.description,
    };
  });
}
