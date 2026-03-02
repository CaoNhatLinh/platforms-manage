import React, { Component } from "react";
import { HiXMark, HiCheck } from "react-icons/hi2";
import { logError } from "@/shared/utils/logger";

/**
 * ImageEditor - Component chỉnh sửa ảnh
 * - Crop frame (vị trí và kích thước theo %)
 * - Resize từ 8 hướng (n, s, e, w, ne, nw, se, sw)
 * - Aspect ratio selection
 */
class ImageEditor extends Component {
  constructor(props) {
    super(props);

    const editData = props.media?.editData || {};

    this.state = {
      aspectRatio: editData.aspectRatio || "9:16",
      activeRatioIndex: 0,
      // Crop frame (vị trí và kích thước theo %)
      cropX: editData.cropX !== undefined ? editData.cropX : 50,
      cropY: editData.cropY !== undefined ? editData.cropY : 50,
      cropWidth: editData.cropWidth !== undefined ? editData.cropWidth : 60,
      cropHeight: editData.cropHeight !== undefined ? editData.cropHeight : 80,
      isDraggingCrop: false,
      resizingEdge: null, // 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'
      dragStartX: 0,
      dragStartY: 0,
      imageNaturalWidth: 0,
      imageNaturalHeight: 0,
    };

    this.ratios = ["9:16", "1:1", "16:9", "4:5"];
    this.imageContainerRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousemove", this.handleGlobalMouseMove);
    document.addEventListener("mouseup", this.handleGlobalMouseUp);
  }

  componentDidUpdate(prevProps) {
    // Update state when editData prop changes (e.g., when reopening modal)
    if (prevProps.media?.editData !== this.props.media?.editData) {
      const editData = this.props.media?.editData || {};
      this.setState({
        aspectRatio: editData.aspectRatio || "9:16",
        cropX: editData.cropX !== undefined ? editData.cropX : 50,
        cropY: editData.cropY !== undefined ? editData.cropY : 50,
        cropWidth: editData.cropWidth !== undefined ? editData.cropWidth : 60,
        cropHeight:
          editData.cropHeight !== undefined ? editData.cropHeight : 80,
      });
    }
  }

  componentWillUnmount() {
    document.removeEventListener("mousemove", this.handleGlobalMouseMove);
    document.removeEventListener("mouseup", this.handleGlobalMouseUp);
  }

  // === GLOBAL MOUSE HANDLERS ===
  handleGlobalMouseUp = () => {
    if (this.state.isDraggingCrop || this.state.resizingEdge) {
      this.setState({ isDraggingCrop: false, resizingEdge: null });
    }
  };

  handleGlobalMouseMove = (e) => {
    const { resizingEdge, isDraggingCrop } = this.state;

    // Resize crop frame
    if (resizingEdge && this.imageContainerRef.current) {
      const rect = this.imageContainerRef.current.getBoundingClientRect();
      const deltaX = e.clientX - this.state.dragStartX;
      const deltaY = e.clientY - this.state.dragStartY;
      const deltaXPercent = (deltaX / rect.width) * 100;
      const deltaYPercent = (deltaY / rect.height) * 100;

      let { cropX, cropY, cropWidth, cropHeight } = this.state;
      const minSize = 15; // Minimum 15%

      // Xử lý resize theo edge
      if (resizingEdge.includes("e")) {
        const newWidth = Math.max(
          minSize,
          Math.min(100 - (cropX - cropWidth / 2), cropWidth + deltaXPercent),
        );
        const widthDelta = newWidth - cropWidth;
        cropWidth = newWidth;
        cropX = cropX + widthDelta / 2;
      }
      if (resizingEdge.includes("w")) {
        const newWidth = Math.max(
          minSize,
          Math.min(cropX + cropWidth / 2, cropWidth - deltaXPercent),
        );
        const widthDelta = newWidth - cropWidth;
        cropWidth = newWidth;
        cropX = cropX - widthDelta / 2;
      }
      if (resizingEdge.includes("s")) {
        const newHeight = Math.max(
          minSize,
          Math.min(100 - (cropY - cropHeight / 2), cropHeight + deltaYPercent),
        );
        const heightDelta = newHeight - cropHeight;
        cropHeight = newHeight;
        cropY = cropY + heightDelta / 2;
      }
      if (resizingEdge.includes("n")) {
        const newHeight = Math.max(
          minSize,
          Math.min(cropY + cropHeight / 2, cropHeight - deltaYPercent),
        );
        const heightDelta = newHeight - cropHeight;
        cropHeight = newHeight;
        cropY = cropY - heightDelta / 2;
      }

      // Clamp position
      const halfW = cropWidth / 2;
      const halfH = cropHeight / 2;
      cropX = Math.max(halfW, Math.min(100 - halfW, cropX));
      cropY = Math.max(halfH, Math.min(100 - halfH, cropY));

      this.setState({
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        dragStartX: e.clientX,
        dragStartY: e.clientY,
      });
      return;
    }

    // Move crop frame
    if (isDraggingCrop && this.imageContainerRef.current) {
      const rect = this.imageContainerRef.current.getBoundingClientRect();
      const deltaX = e.clientX - this.state.dragStartX;
      const deltaY = e.clientY - this.state.dragStartY;
      const deltaXPercent = (deltaX / rect.width) * 100;
      const deltaYPercent = (deltaY / rect.height) * 100;

      const { cropWidth, cropHeight } = this.state;
      const halfW = cropWidth / 2;
      const halfH = cropHeight / 2;

      const newCropX = Math.max(
        halfW,
        Math.min(100 - halfW, this.state.cropX + deltaXPercent),
      );
      const newCropY = Math.max(
        halfH,
        Math.min(100 - halfH, this.state.cropY + deltaYPercent),
      );

      this.setState({
        cropX: newCropX,
        cropY: newCropY,
        dragStartX: e.clientX,
        dragStartY: e.clientY,
      });
    }
  };

  // === CROP HANDLERS ===
  handleCropMouseDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      isDraggingCrop: true,
      dragStartX: e.clientX,
      dragStartY: e.clientY,
    });
  };

  handleResizeMouseDown = (edge) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      resizingEdge: edge,
      dragStartX: e.clientX,
      dragStartY: e.clientY,
    });
  };

  handleImageLoad = (e) => {
    this.setState({
      imageNaturalWidth: e.target.naturalWidth,
      imageNaturalHeight: e.target.naturalHeight,
    });
  };

  // === APPLY CROP TO IMAGE USING CANVAS ===
  applyCropToImage = () => {
    return new Promise((resolve, reject) => {
      const { media } = this.props;
      const {
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        imageNaturalWidth,
        imageNaturalHeight,
      } = this.state;

      if (!imageNaturalWidth || !imageNaturalHeight) {
        reject(new Error("Image dimensions not loaded"));
        return;
      }

      const src =
        media?.url ||
        (media instanceof File ? URL.createObjectURL(media) : media);
      const img = new Image();
      img.crossOrigin = "anonymous"; // Cho phép cross-origin nếu cần

      img.onload = () => {
        try {
          // Tính toán pixel coordinates từ percentage
          const halfW = cropWidth / 2;
          const halfH = cropHeight / 2;
          const cropStartX = ((cropX - halfW) / 100) * img.naturalWidth;
          const cropStartY = ((cropY - halfH) / 100) * img.naturalHeight;
          const cropPixelWidth = (cropWidth / 100) * img.naturalWidth;
          const cropPixelHeight = (cropHeight / 100) * img.naturalHeight;

          // Tạo canvas với kích thước crop
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(cropPixelWidth);
          canvas.height = Math.round(cropPixelHeight);

          const ctx = canvas.getContext("2d");

          // Vẽ phần crop của ảnh lên canvas
          ctx.drawImage(
            img,
            cropStartX,
            cropStartY,
            cropPixelWidth,
            cropPixelHeight, // Source
            0,
            0,
            canvas.width,
            canvas.height, // Destination
          );

          // Convert canvas to blob
          canvas.toBlob(
            (blob) => {
              if (blob) {
                // Tạo File object từ blob
                const croppedFile = new File([blob], "cropped-image.jpg", {
                  type: "image/jpeg",
                });
                const croppedUrl = URL.createObjectURL(blob);
                resolve({ croppedFile, croppedUrl });
              } else {
                reject(new Error("Failed to create blob from canvas"));
              }
            },
            "image/jpeg",
            0.92,
          );
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = src;
    });
  };

  // === GET EDIT DATA (async) ===
  getEditData = async () => {
    const metadata = {
      aspectRatio: this.state.aspectRatio,
      cropX: this.state.cropX,
      cropY: this.state.cropY,
      cropWidth: this.state.cropWidth,
      cropHeight: this.state.cropHeight,
    };

    try {
      // Apply crop và lấy file/URL đã crop
      const { croppedFile, croppedUrl } = await this.applyCropToImage();
      return {
        ...metadata,
        croppedFile, // File object đã crop
        croppedUrl, // URL preview đã crop
      };
    } catch (error) {
      logError("Error applying crop", error);
      // Fallback: trả về metadata only
      return metadata;
    }
  };

  render() {
    const { media } = this.props;
    const {
      aspectRatio,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      isDraggingCrop,
      resizingEdge,
    } = this.state;
    const src =
      media?.url ||
      (media instanceof File ? URL.createObjectURL(media) : media);

    const halfW = cropWidth / 2;
    const halfH = cropHeight / 2;
    const isResizing = !!resizingEdge;

    return (
      <>
        {/* Preview Area */}
        <div className="flex-1 flex items-center justify-center p-6 bg-zinc-950 relative overflow-hidden">
          <div ref={this.imageContainerRef} className="relative">
            {/* Ảnh gốc */}
            <img
              src={src}
              alt="Edit"
              className="max-h-[65vh] max-w-full object-contain rounded-md select-none"
              onLoad={this.handleImageLoad}
              draggable={false}
            />

            {/* Dark overlay ngoài vùng crop */}
            <div className="absolute inset-0 pointer-events-none rounded-md overflow-hidden">
              <div
                className="absolute left-0 right-0 top-0 bg-black/60"
                style={{ height: `${cropY - halfH}%` }}
              />
              <div
                className="absolute left-0 right-0 bottom-0 bg-black/60"
                style={{ height: `${100 - cropY - halfH}%` }}
              />
              <div
                className="absolute left-0 bg-black/60"
                style={{
                  top: `${cropY - halfH}%`,
                  height: `${cropHeight}%`,
                  width: `${cropX - halfW}%`,
                }}
              />
              <div
                className="absolute right-0 bg-black/60"
                style={{
                  top: `${cropY - halfH}%`,
                  height: `${cropHeight}%`,
                  width: `${100 - cropX - halfW}%`,
                }}
              />
            </div>

            {/* Crop frame */}
            <div
              className={`absolute border-2 rounded ${isDraggingCrop || isResizing ? "border-blue-400" : "border-white hover:border-blue-400"} transition-colors`}
              style={{
                left: `${cropX - halfW}%`,
                top: `${cropY - halfH}%`,
                width: `${cropWidth}%`,
                height: `${cropHeight}%`,
              }}
            >
              {/* Center drag area */}
              <div
                className="absolute inset-2 cursor-move"
                onMouseDown={this.handleCropMouseDown}
              />

              {/* Grid lines */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
              </div>

              {/* Edge resize handles */}
              <div
                className="absolute -top-1 left-4 right-4 h-3 cursor-ns-resize"
                onMouseDown={this.handleResizeMouseDown("n")}
              />
              <div
                className="absolute -bottom-1 left-4 right-4 h-3 cursor-ns-resize"
                onMouseDown={this.handleResizeMouseDown("s")}
              />
              <div
                className="absolute -left-1 top-4 bottom-4 w-3 cursor-ew-resize"
                onMouseDown={this.handleResizeMouseDown("w")}
              />
              <div
                className="absolute -right-1 top-4 bottom-4 w-3 cursor-ew-resize"
                onMouseDown={this.handleResizeMouseDown("e")}
              />

              {/* Corner resize handles */}
              <div
                className="absolute -left-1 -top-1 w-4 h-4 cursor-nwse-resize"
                onMouseDown={this.handleResizeMouseDown("nw")}
              >
                <div className="absolute left-0 top-0 w-3 h-3 border-l-2 border-t-2 border-white" />
              </div>
              <div
                className="absolute -right-1 -top-1 w-4 h-4 cursor-nesw-resize"
                onMouseDown={this.handleResizeMouseDown("ne")}
              >
                <div className="absolute right-0 top-0 w-3 h-3 border-r-2 border-t-2 border-white" />
              </div>
              <div
                className="absolute -left-1 -bottom-1 w-4 h-4 cursor-nesw-resize"
                onMouseDown={this.handleResizeMouseDown("sw")}
              >
                <div className="absolute left-0 bottom-0 w-3 h-3 border-l-2 border-b-2 border-white" />
              </div>
              <div
                className="absolute -right-1 -bottom-1 w-4 h-4 cursor-nwse-resize"
                onMouseDown={this.handleResizeMouseDown("se")}
              >
                <div className="absolute right-0 bottom-0 w-3 h-3 border-r-2 border-b-2 border-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-surface border-t border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {this.ratios.map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => {
                    this.setState({
                      aspectRatio: ratio,
                      activeRatioIndex: this.ratios.indexOf(ratio),
                      cropX: 50,
                      cropY: 50,
                      cropWidth: 60,
                      cropHeight: 80,
                    });
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    aspectRatio === ratio
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-text-secondary hover:bg-slate-200 hover:text-text-main"
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }
}

export default ImageEditor;
