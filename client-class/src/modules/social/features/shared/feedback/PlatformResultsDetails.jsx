import { Component } from "react";

import {
  HiCheckCircle,
  HiChevronDown,
  HiChevronRight,
  HiDocumentText,
  HiExclamationCircle,
  HiXMark,
} from "react-icons/hi2";

import { getPlatformConfig } from "../../../constants/platformConfig";

class PlatformResultsDetails extends Component {
  constructor(props) {
    super(props);
    this.state = { isExpanded: false, viewingError: null };
  }

  toggleExpand = () => {
    this.setState((prev) => ({ isExpanded: !prev.isExpanded }));
  };

  handleCloseError = () => {
    this.setState({ viewingError: null });
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleViewErrorFromData = (e) => {
    const index = parseInt(e.currentTarget.dataset.index, 10);
    const { platformResults } = this.props;
    const result = platformResults[index];
    this.setState({ viewingError: result?.error || "Unknown Error" });
  };

  render() {
    const { platformResults } = this.props;
    const { isExpanded, viewingError } = this.state;

    if (!platformResults || platformResults.length === 0) return null;

    const successItems = platformResults.filter((r) => r.success);
    const failedItems = platformResults.filter((r) => !r.success);

    const renderPlatformIcons = (items) => (
      <div className="flex -space-x-1.5 ml-2 items-center">
        {items.map((r, i) => {
          const config = getPlatformConfig(r.platform);
          const Icon = config.icon;
          return (
            <div
              key={i}
              className="relative z-0 hover:z-10 bg-white rounded-full p-[1.5px] border border-slate-100 shadow-sm transition-all hover:scale-125 flex items-center justify-center w-5 h-5"
              title={r.accountName || config.name}
            >
              <Icon size={11} style={{ color: config.color }} />
            </div>
          );
        })}
      </div>
    );

    return (
      <div className="mt-2 text-left relative">
        {viewingError && (
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm"
            style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={this.handleCloseError}
          >
            <div
              className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-lg w-full mx-4 max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              style={{ margin: "auto" }}
              onClick={this.handleStopPropagation}
            >
              <div className="px-6 py-4 border-b flex justify-between items-center bg-red-50/50">
                <h3 className="font-semibold text-red-700 flex items-center gap-2 text-sm">
                  <HiExclamationCircle size={20} /> Error Analysis
                </h3>
                <button
                  onClick={this.handleCloseError}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-white rounded-full transition-all"
                >
                  <HiXMark size={20} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar text-[12px] text-slate-600 whitespace-pre-wrap break-all bg-slate-50/50 leading-relaxed">
                {typeof viewingError === "object"
                  ? JSON.stringify(viewingError, null, 2)
                  : viewingError}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
          {successItems.length > 0 && (
            <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-md font-semibold flex items-center gap-1 border border-green-200 shadow-sm">
              <HiCheckCircle size={14} className="flex-shrink-0" />
              <span>{successItems.length} Success</span>
              {!isExpanded && renderPlatformIcons(successItems)}
            </span>
          )}
          {failedItems.length > 0 && (
            <span className="px-2.5 py-1 bg-red-50 text-red-700 rounded-md font-semibold flex items-center gap-1 border border-red-200 shadow-sm">
              <HiExclamationCircle size={14} className="flex-shrink-0" />
              <span>{failedItems.length} Failed</span>
              {!isExpanded && renderPlatformIcons(failedItems)}
            </span>
          )}
          <button
            onClick={this.toggleExpand}
            className="ml-auto text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 text-xs"
          >
            {isExpanded ? (
              <HiChevronDown size={14} />
            ) : (
              <HiChevronRight size={14} />
            )}
            {isExpanded ? "Hide Details" : "Show Details"}
          </button>
        </div>

        {isExpanded && (
          <div className="space-y-2 border-l-2 border-slate-100 pl-3 mt-3 animate-in fade-in slide-in-from-left-2 duration-300">
            {platformResults.map((result, idx) => {
              const config = getPlatformConfig(result.platform);
              const Icon = config.icon;
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg text-xs transition-all border-b last:border-0 ${
                    result.success
                      ? "bg-green-50/20 border-green-100"
                      : "bg-red-50/20 border-red-100"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-white rounded-md p-1.5 shadow-sm border border-slate-50">
                      <Icon size={14} style={{ color: config.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-black text-xs truncate flex items-center justify-between">
                        <span title={result.accountName || result.platform}>
                          {result.accountName || result.platform}
                        </span>
                        {result.success ? (
                          <HiCheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <HiExclamationCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                      <div className="text-xs items-center mt-1">
                        {result.success ? (
                          <span className="text-green-600 font-medium">
                            {result.status === "scheduled"
                              ? "Scheduled"
                              : "Published"}
                            {result.platformId
                              ? ` (ID: ${String(result.platformId).slice(-6)})`
                              : ""}
                          </span>
                        ) : (
                          <button
                            data-index={idx}
                            onClick={this.handleViewErrorFromData}
                            className="flex items-center gap-1.5 text-red-600 hover:text-red-700 font-medium transition-all group pt-1"
                          >
                            <HiDocumentText size={13} />
                            VIEW ERROR LOG
                            <HiChevronRight
                              size={12}
                              className="group-hover:translate-x-0.5 transition-transform"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
}

export default PlatformResultsDetails;
