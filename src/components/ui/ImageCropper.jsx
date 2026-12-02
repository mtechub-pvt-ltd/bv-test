import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import Modal from "../modal/Modal";
import getCroppedImg from "../../utils/cropImage";
import { useTranslation } from "../../utils/useTranslation";

const ImageCropper = ({ image, isOpen, onClose, onCropComplete, onImageChange, aspectRatio = 4 / 1, title }) => {
    const { t } = useTranslation();
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const fileInputRef = React.useRef(null);

    const onCropChange = (crop) => {
        setCrop(crop);
    };

    const onCropAreaComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const onZoomChange = (zoom) => {
        setZoom(zoom);
    };

    const handleChooseAnother = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const onFileChange = (e) => {
        const file = e.target.files[0];
        if (file && onImageChange) {
            onImageChange(file);
        }
        e.target.value = ""; // Clear value so the same file can be selected again
    };

    const showCroppedImage = async () => {
        try {
            const croppedImage = await getCroppedImg(image, croppedAreaPixels);
            onCropComplete(croppedImage);
            onClose();
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <Modal title={title || t("cropImage") || "Crop Banner Image"} isOpen={isOpen} onClose={onClose} size="md">
            {/* Helper Info Bar */}
            <div className="flex items-center justify-between px-3 py-2 mb-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-300">
                <span className="font-medium">Aspect Ratio: 4:1 (Banner Standard)</span>
                <span className="text-[11px] text-amber-700 dark:text-amber-400">Drag image to position • Zoom below</span>
            </div>

            {/* Cropper Viewport */}
            <div className="relative w-full h-[360px] md:h-[400px] bg-slate-900 rounded-xl overflow-hidden shadow-inner border border-slate-700">
                <Cropper
                    image={image}
                    crop={crop}
                    zoom={zoom}
                    aspect={aspectRatio}
                    onCropChange={onCropChange}
                    onCropComplete={onCropAreaComplete}
                    onZoomChange={onZoomChange}
                />
            </div>

            <div className="mt-4 flex flex-col gap-3">
                {/* Zoom Controller */}
                <div className="flex items-center gap-3 px-2 py-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/50">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 pl-1">{t("zoom") || "Zoom"}</span>
                    <button
                        type="button"
                        onClick={() => setZoom(Math.max(1, zoom - 0.1))}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 text-sm font-bold shadow-xs transition-colors dark:text-white"
                        title="Zoom out"
                    >
                        -
                    </button>
                    <input
                        type="range"
                        value={zoom}
                        min={1}
                        max={3}
                        step={0.05}
                        aria-labelledby="Zoom"
                        onChange={(e) => {
                            onZoomChange(parseFloat(e.target.value));
                        }}
                        className="flex-1 accent-amber-500 cursor-pointer"
                    />
                    <button
                        type="button"
                        onClick={() => setZoom(Math.min(3, zoom + 0.1))}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 text-sm font-bold shadow-xs transition-colors dark:text-white"
                        title="Zoom in"
                    >
                        +
                    </button>
                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400 w-10 text-right pr-1">
                        {zoom.toFixed(1)}x
                    </span>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap justify-between items-center gap-2.5 mt-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={onFileChange}
                        accept="image/*"
                        hidden
                    />
                    <button
                        type="button"
                        onClick={handleChooseAnother}
                        className="px-3.5 py-2 rounded-lg border border-amber-400/80 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors text-xs font-semibold"
                    >
                        {t("chooseAnother") || "Choose Another Image"}
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={async () => {
                                const response = await fetch(image);
                                const blob = await response.blob();
                                onCropComplete(blob);
                                onClose();
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors text-xs font-medium"
                            title="Use image as-is without cropping"
                        >
                            {t("skip") || "Use Original"}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors text-xs font-medium"
                        >
                            {t("cancel") || "Cancel"}
                        </button>
                        <button
                            type="button"
                            onClick={showCroppedImage}
                            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow transition-colors cursor-pointer"
                        >
                            {t("crop") || "Crop & Save Banner"}
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default ImageCropper;
