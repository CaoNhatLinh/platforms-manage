import React, { Component } from "react";
import { HiXMark, HiGlobeAlt, HiFaceSmile, HiLink } from "react-icons/hi2";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";

/**
 * ShareModal - Modal chia s? b�i vi?t
 * Class Component
 *
 * Props:
 * - isOpen: boolean
 * - onClose: function
 * - post: object (displayPost)
 */
class ShareModal extends Component {
  render() {
    const { isOpen, onClose, post } = this.props;

    if (!isOpen) return null;

    return (
      <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
        <div className="bg-white rounded-lg shadow-2xl w-[500px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
          <div className="relative border-b border-slate-300 py-3 text-center">
            <h3 className="font-bold text-lg text-slate-900">Share</h3>
            <button
              onClick={onClose}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
            >
              <HiXMark size={20} className="text-slate-600" />
            </button>
          </div>
          <div className="p-4">
            <div className="flex items-center gap-3 mb-4">
              <AccountAvatar account={post?.account} size="lg" />
              <div>
                <div className="font-semibold text-sm text-slate-900">
                  {post?.account?.name}
                </div>
                <div className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-xs font-semibold text-slate-600 w-fit mt-0.5">
                  <span>Feed</span>
                  <span>�</span>
                  <HiGlobeAlt size={10} />
                  <span>Public</span>
                </div>
              </div>
            </div>
            <div className="relative mb-4">
              <input
                type="text"
                placeholder="Say something about this..."
                className="w-full text-base outline-none placeholder:text-slate-500"
              />
              <HiFaceSmile
                size={20}
                className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              />
            </div>
            <div className="flex justify-end mb-4">
              <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-8 rounded-lg text-sm transition-colors">
                Share now
              </button>
            </div>
            <div className="border-t border-slate-200 pt-4">
              <h4 className="font-semibold text-sm text-slate-900 mb-3">
                Send in Messenger
              </h4>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-1 min-w-[60px]"
                  >
                    <div className="w-12 h-12 rounded-full bg-slate-100"></div>
                    <div className="w-10 h-2 bg-slate-100 rounded-full"></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-4 mt-2">
              <h4 className="font-semibold text-sm text-slate-900 mb-3">
                Share to
              </h4>
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-2 cursor-pointer group">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                    <div className="w-6 h-6 border-2 border-slate-800 rounded-sm"></div>
                  </div>
                  <span className="text-xs text-slate-600">Your story</span>
                </div>
                <div className="flex flex-col items-center gap-2 cursor-pointer group">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                    <HiLink size={24} className="text-slate-800" />
                  </div>
                  <span className="text-xs text-slate-600">Copy link</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ShareModal;
