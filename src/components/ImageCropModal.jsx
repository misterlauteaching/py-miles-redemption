import { useState, useCallback, useEffect } from "react";
import Cropper from "react-easy-crop";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { X, Upload } from "lucide-react";
import { storage } from "../firebase";

// Helper to turn the cropped area into a compressed JPEG file
async function getCroppedBlob(imageSrc, pixelCrop) {
  const image = new Image();
  image.src = imageSrc;
  await new Promise((resolve) => (image.onload = resolve));

  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    600,
    600
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.9);
  });
}

export default function ImageCropModal({ imageSrc, onClose, onUploaded }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleUpload = async () => {
    if (!croppedAreaPixels) return;
    setUploading(true);
    try {
      const blob = await getCroppedBlob(imageSrc, croppedAreaPixels);
      const fileRef = storageRef(storage, `gifts/gift_${Date.now()}.jpg`);
      await uploadBytes(fileRef, blob);
      const url = await getDownloadURL(fileRef);
      onUploaded(url);
    } catch (err) {
      alert("Upload failed: " + err.message);
    }
    setUploading(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop Gift Photo"
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-surface w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-warm/80 flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold text-ink">
            Crop Gift Photo (1:1 Square)
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-ivory-deep/70 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative w-full h-80 bg-ink">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/60">
          <label className="flex items-center gap-3 text-sm font-medium text-ink-soft flex-1">
            <span>Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#B68D40] cursor-pointer"
            />
          </label>
          <button
            type="button"
            disabled={uploading}
            onClick={handleUpload}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gold active:scale-[0.97] disabled:bg-ink-muted/40 disabled:cursor-not-allowed transition-all"
          >
            <Upload size={15} />
            <span>{uploading ? "Uploading..." : "Crop & Save Photo"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}