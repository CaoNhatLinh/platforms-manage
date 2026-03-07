import React, { Component } from "react";

class LinkInput extends Component {
  handleChange = (e) => {
    const { setLink } = this.props;
    if (setLink) {
      setLink(e.target.value);
    }
  };

  render() {
    const { activeTab, link, hasMedia } = this.props;

    if (activeTab !== "facebook" && activeTab !== "google") return null;

    return (
      <div className="px-4 py-2 border-t border-slate-200 bg-slate-50/30">
        <input
          type="url"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-400 transition-colors"
          placeholder="Add a link (e.g., https://example.com)"
          value={link || ""}
          onChange={this.handleChange}
        />
        {link && (
          <div className="mt-2 text-xs">
            {hasMedia ? (
              <div className="text-blue-600 flex items-center gap-1">
                <span>Info:</span> Facebook will prioritize your media. This
                link will be appended to the caption.
              </div>
            ) : (
              <div className="text-green-600 flex items-center gap-1">
                <span>Success:</span> Link Preview will be generated.
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default LinkInput;
