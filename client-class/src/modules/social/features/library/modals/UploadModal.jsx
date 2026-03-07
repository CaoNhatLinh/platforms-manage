import React from "react";
import { createPortal } from "react-dom";

import { toast } from "react-hot-toast";
import {
  HiOutlineCheckCircle,
  HiOutlineCloudArrowUp,
  HiOutlineExclamationCircle,
  HiOutlinePhoto,
  HiOutlineTrash,
  HiOutlineVideoCamera,
  HiOutlineXMark,
} from "react-icons/hi2";

import { Badge, Button } from "../../shared/ui";
import { formatFileSize } from "../../../utils/formatters";
import { logError } from "../../../utils/logger";
import { mediaLibraryService } from "../../../services/mediaLibraryService";

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];
const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-msvideo",
];

class UploadModal extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      files: [],
      uploading: false,
    };
    this.fileInputRef = React.createRef();
    this._isMounted = false;
  }

  componentDidMount() {
    this._isMounted = true;
  }

  componentWillUnmount() {
    this._isMounted = false;
    this.state.files.forEach((fileItem) => {
      if (fileItem.preview) {
        URL.revokeObjectURL(fileItem.preview);
      }
    });
  }

  safeSetState = (state, callback) => {
    if (this._isMounted) {
      this.setState(state, callback);
    }
  };

  handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    this.processFiles(selectedFiles);
    e.target.value = "";
  };

  handleDrop = (e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    this.processFiles(droppedFiles);
  };

  processFiles = (selectedFiles) => {
    const validFiles = selectedFiles.filter((file) => {
      if (
        ![...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES].includes(file.type)
      ) {
        toast.error(`Unsupported file type: ${file.name}`);
        return false;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast.error(`File too large: ${file.name}`);
        return false;
      }

      return true;
    });

    const newFiles = validFiles.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      preview: URL.createObjectURL(file),
      status: "pending",
      error: null,
      result: null,
    }));

    this.safeSetState((prev) => ({
      files: [...prev.files, ...newFiles],
    }));
  };

  removeFile = (fileId) => {
    this.safeSetState((prev) => {
      const file = prev.files.find((f) => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return {
        files: prev.files.filter((f) => f.id !== fileId),
      };
    });
  };

  uploadFiles = async () => {
    const { files } = this.state;
    const { folderId, onComplete, onClose } = this.props;

    if (files.length === 0) return;

    this.safeSetState({ uploading: true });
    const results = [];
    let hasErrors = false;

    for (const fileItem of files) {
      if (fileItem.status === "success") {
        results.push(fileItem.result);
        continue;
      }

      this.safeSetState((prev) => ({
        files: prev.files.map((f) =>
          f.id === fileItem.id ? { ...f, status: "uploading" } : f,
        ),
      }));

      try {
        const formData = new FormData();
        formData.append("file", fileItem.file);
        if (folderId) {
          formData.append("folderId", folderId);
        }

        const result = await mediaLibraryService.createAsset(formData);

        if (result && result.success) {
          this.safeSetState((prev) => ({
            files: prev.files.map((f) =>
              f.id === fileItem.id
                ? { ...f, status: "success", result: result.data }
                : f,
            ),
          }));
          results.push(result.data);
        } else {
          throw new Error(result?.error || "Upload failed");
        }
      } catch (error) {
        logError("Upload error", error);
        hasErrors = true;
        this.safeSetState((prev) => ({
          files: prev.files.map((f) =>
            f.id === fileItem.id
              ? {
                  ...f,
                  status: "error",
                  error: error.message || "Upload failed",
                }
              : f,
          ),
        }));
      }
    }

    this.safeSetState({ uploading: false });

    if (results.length > 0 && !hasErrors) {
      onComplete(results);
      onClose();
    } else if (results.length > 0) {
      onComplete(results);
    }
  };

  getFileIcon = (file) => {
    if (ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return <HiOutlineVideoCamera className="w-5 h-5" />;
    }
    return <HiOutlinePhoto className="w-5 h-5" />;
  };

  handleDragOver = (e) => {
    e.preventDefault();
  };

  handleRemoveFile = (e) => {
    const fileId = e.currentTarget.dataset.fileId;
    this.removeFile(fileId);
  };

  handleOpenFileDialog = () => {
    this.fileInputRef.current?.click();
  };

  render() {
    const { onClose } = this.props;
    const { files, uploading } = this.state;

    const pendingCount = files.filter((f) => f.status === "pending").length;
    const successCount = files.filter((f) => f.status === "success").length;
    const errorCount = files.filter((f) => f.status === "error").length;

    return createPortal(
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="bg-surface rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-border animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold text-text-main">
              Upload Media
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-secondary/10 text-text-secondary transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <div
              className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors group"
              onDragOver={this.handleDragOver}
              onDrop={this.handleDrop}
              onClick={this.handleOpenFileDialog}
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary/10 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                <HiOutlineCloudArrowUp className="w-8 h-8 text-text-secondary group-hover:text-primary transition-colors" />
              </div>
              <p className="text-text-main font-medium mb-1">
                Click or drag files to upload
              </p>
              <p className="text-sm text-text-secondary">
                Images (JPG, PNG, GIF, WebP) and Videos (MP4, WebM, MOV)
              </p>
              <p className="text-xs text-text-secondary mt-1">
                Max file size: 100MB
              </p>
              <input
                ref={this.fileInputRef}
                type="file"
                multiple
                accept={[...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES].join(
                  ",",
                )}
                onChange={this.handleFileSelect}
                className="hidden"
              />
            </div>

            {files.length > 0 && (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-text-main">
                    Queue ({files.length})
                  </span>
                  <div className="flex items-center gap-2">
                    {successCount > 0 && (
                      <Badge variant="success" size="sm">
                        {successCount} done
                      </Badge>
                    )}
                    {errorCount > 0 && (
                      <Badge variant="error" size="sm">
                        {errorCount} failed
                      </Badge>
                    )}
                  </div>
                </div>

                {files.map((fileItem) => (
                  <div
                    key={fileItem.id}
                    className={`
                                            flex items-center gap-3 p-3 rounded-lg border transition-colors
                                            ${fileItem.status === "success" ? "border-success/30 bg-success/5" : ""}
                                            ${fileItem.status === "error" ? "border-error/30 bg-error/5" : ""}
                                            ${fileItem.status === "pending" || fileItem.status === "uploading" ? "border-border bg-surface" : ""}
                                        `}
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-secondary/20 flex-shrink-0 border border-border/50">
                      {fileItem.preview &&
                      ALLOWED_VIDEO_TYPES.includes(fileItem.file.type) ? (
                        <video
                          src={fileItem.preview}
                          className="w-full h-full object-cover"
                          muted
                        />
                      ) : fileItem.preview ? (
                        <img
                          src={fileItem.preview}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          {ALLOWED_VIDEO_TYPES.includes(fileItem.file.type) ? (
                            <HiOutlineVideoCamera className="w-5 h-5 text-text-secondary" />
                          ) : (
                            <HiOutlinePhoto className="w-5 h-5 text-text-secondary" />
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {this.getFileIcon(fileItem.file)}
                        <span className="text-sm font-medium text-text-main truncate">
                          {fileItem.file.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-text-secondary">
                          {formatFileSize(fileItem.file.size)}
                        </span>
                        {fileItem.status === "uploading" && (
                          <span className="text-xs text-primary animate-pulse">
                            Uploading...
                          </span>
                        )}
                        {fileItem.error && (
                          <span
                            className="text-xs text-error truncate max-w-[200px]"
                            title={fileItem.error}
                          >
                            {fileItem.error}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      {fileItem.status === "success" && (
                        <HiOutlineCheckCircle className="w-5 h-5 text-success" />
                      )}
                      {fileItem.status === "error" && (
                        <HiOutlineExclamationCircle className="w-5 h-5 text-error" />
                      )}
                      {fileItem.status === "pending" && (
                        <button
                          data-file-id={fileItem.id}
                          onClick={this.handleRemoveFile}
                          className="p-1.5 rounded-md hover:bg-secondary/10 text-text-secondary hover:text-error transition-colors"
                        >
                          <HiOutlineTrash className="w-4 h-4" />
                        </button>
                      )}
                      {fileItem.status === "uploading" && (
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between p-4 border-t border-border bg-secondary/5">
            <Button variant="outline" onClick={onClose} disabled={uploading}>
              {successCount > 0 && pendingCount === 0 ? "Done" : "Cancel"}
            </Button>
            <Button
              variant="primary"
              onClick={this.uploadFiles}
              disabled={pendingCount === 0 || uploading}
            >
              {uploading
                ? "Processing..."
                : `Upload ${pendingCount > 0 ? pendingCount + " files" : ""}`}
            </Button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }
}

export default UploadModal;
