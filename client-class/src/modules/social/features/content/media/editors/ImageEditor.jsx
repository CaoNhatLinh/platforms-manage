import React, { Component } from "react";

import { logError } from "../../../../utils/logger";

const DEFAULT_CROP_CENTER = 50;
const DEFAULT_CROP_WIDTH = 60;
const DEFAULT_CROP_HEIGHT = 80;
const MIN_CROP_SIZE_PERCENT = 15;
const JPEG_QUALITY = 0.92;

class ImageEditor extends Component {
  constructor(props) {
    super(props);

    const editData = props.media?.editData || {};

    this.state = {
      aspectRatio: editData.aspectRatio || "9:16",
      cropX: editData.cropX !== undefined ? editData.cropX : DEFAULT_CROP_CENTER,
      cropY: editData.cropY !== undefined ? editData.cropY : DEFAULT_CROP_CENTER,
      cropWidth: editData.cropWidth !== undefined ? editData.cropWidth : DEFAULT_CROP_WIDTH,
      cropHeight: editData.cropHeight !== undefined ? editData.cropHeight : DEFAULT_CROP_HEIGHT,
      isDraggingCrop: false,
      resizingEdge: null,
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
    if (prevProps.media?.editData !== this.props.media?.editData) {
      const editData = this.props.media?.editData || {};
      this.setState({
        aspectRatio: editData.aspectRatio || "9:16",
        cropX: editData.cropX !== undefined ? editData.cropX : DEFAULT_CROP_CENTER,
        cropY: editData.cropY !== undefined ? editData.cropY : DEFAULT_CROP_CENTER,
        cropWidth: editData.cropWidth !== undefined ? editData.cropWidth : DEFAULT_CROP_WIDTH,
        cropHeight:
          editData.cropHeight !== undefined ? editData.cropHeight : DEFAULT_CROP_HEIGHT,
      });
    }
  }

  componentWillUnmount() {
    document.removeEventListener("mousemove", this.handleGlobalMouseMove);
    document.removeEventListener("mouseup", this.handleGlobalMouseUp);
  }

  handleGlobalMouseUp = () => {
    if (this.state.isDraggingCrop || this.state.resizingEdge) {
      this.setState({ isDraggingCrop: false, resizingEdge: null });
    }
  };

  handleGlobalMouseMove = (e) => {
    const { resizingEdge, isDraggingCrop } = this.state;

    if (resizingEdge && this.imageContainerRef.current) {
      const rect = this.imageContainerRef.current.getBoundingClientRect();
      const deltaX = e.clientX - this.state.dragStartX;
      const deltaY = e.clientY - this.state.dragStartY;
      const deltaXPercent = (deltaX / rect.width) * 100;
      const deltaYPercent = (deltaY / rect.height) * 100;

      let { cropX, cropY, cropWidth, cropHeight } = this.state;
      const minSize = MIN_CROP_SIZE_PERCENT;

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
      img.crossOrigin = "anonymous";

      img.onload = () => {
        try {
          const halfW = cropWidth / 2;
          const halfH = cropHeight / 2;
          const cropStartX = ((cropX - halfW) / 100) * img.naturalWidth;
          const cropStartY = ((cropY - halfH) / 100) * img.naturalHeight;
          const cropPixelWidth = (cropWidth / 100) * img.naturalWidth;
          const cropPixelHeight = (cropHeight / 100) * img.naturalHeight;

          const canvas = document.createElement("canvas");
          canvas.width = Math.round(cropPixelWidth);
          canvas.height = Math.round(cropPixelHeight);

          const ctx = canvas.getContext("2d");

          ctx.drawImage(
            img,
            cropStartX,
            cropStartY,
            cropPixelWidth,
            cropPixelHeight,
            0,
            0,
            canvas.width,
            canvas.height,
          );

          canvas.toBlob(
            (blob) => {
              if (blob) {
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
            JPEG_QUALITY,
          );
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = src;
    });
  };

  getEditData = async () => {
    const metadata = {
      aspectRatio: this.state.aspectRatio,
      cropX: this.state.cropX,
      cropY: this.state.cropY,
      cropWidth: this.state.cropWidth,
      cropHeight: this.state.cropHeight,
    };

    try {
      const { croppedFile, croppedUrl } = await this.applyCropToImage();
      return {
        ...metadata,
        croppedFile,
        croppedUrl,
      };
    } catch (error) {
      logError("Error applying crop", error);
      return metadata;
    }
  };

  handleSelectRatio = (e) => {
    const ratio = e.currentTarget.dataset.ratio;
    this.setState({
      aspectRatio: ratio,
      cropX: DEFAULT_CROP_CENTER,
      cropY: DEFAULT_CROP_CENTER,
      cropWidth: DEFAULT_CROP_WIDTH,
      cropHeight: DEFAULT_CROP_HEIGHT,
    });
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
        <div className="flex-1 flex items-center justify-center p-6 bg-zinc-950 relative overflow-hidden">
          <div ref={this.imageContainerRef} className="relative">
            <img
              src={src}
              alt="Edit"
              className="max-h-[65vh] max-w-full object-contain rounded-md select-none"
              onLoad={this.handleImageLoad}
              draggable={false}
            />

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

            <div
              className={`absolute border-2 rounded ${isDraggingCrop || isResizing ? "border-blue-400" : "border-white hover:border-blue-400"} transition-colors`}
              style={{
                left: `${cropX - halfW}%`,
                top: `${cropY - halfH}%`,
                width: `${cropWidth}%`,
                height: `${cropHeight}%`,
              }}
            >
              <div
                className="absolute inset-2 cursor-move"
                onMouseDown={this.handleCropMouseDown}
              />

              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
              </div>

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

        <div className="bg-surface border-t border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {this.ratios.map((ratio) => (
                <button
                  key={ratio}
                  data-ratio={ratio}
                  onClick={this.handleSelectRatio}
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
