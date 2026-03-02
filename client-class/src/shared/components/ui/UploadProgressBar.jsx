import React from "react";
import { FaSpinner } from "react-icons/fa";

/**
 * UploadProgressBar - Hiển thị progress khi upload media
 *
 * Props:
 * - isVisible: boolean - Có hiển thị không
 * - current: number - Đang upload file thứ mấy
 * - total: number - Tổng số files
 * - percent: number - Phần trăm hoàn thành (0-100)
 */
const UploadProgressBar = ({
  isVisible,
  current = 0,
  total = 0,
  percent = 0,
}) => {
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[150] bg-zinc-900 border-t border-zinc-700 px-6 py-3">
      <div className="max-w-4xl mx-auto flex items-center gap-4">
        <FaSpinner className="w-4 h-4 text-white animate-spin" />
        <div className="flex-1">
          <div className="flex items-center justify-between text-sm text-white mb-1.5">
            <span>
              Uploading {current} of {total} items...
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-1.5 bg-zinc-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadProgressBar;
