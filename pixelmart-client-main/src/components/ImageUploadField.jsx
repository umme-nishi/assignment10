"use client";
import { useRef, useState } from "react";
import { Upload, Link2, X, Loader2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

function compressImage(file, maxWidth = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/webp", 0.82);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error("Could not read image."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("File reading failed."));
    reader.readAsDataURL(file);
  });
}

export default function ImageUploadField({
  label = "Image",
  value = "",
  onChange,
  shape = "circle",
  maxWidth = 360,
  required = false,
}) {
  const fileRef = useRef(null);
  const [mode, setMode] = useState("file");
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10 MB.");
      return;
    }

    setUploading(true);
    try {
      const imgbbKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
      if (imgbbKey) {
        const formData = new FormData();
        formData.append("image", file);
        const res = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data?.success && data?.data?.url) {
          onChange(data.data.url);
          toast.success("Image uploaded!");
          return;
        }
      }
      // Fallback: zero-config compressed WebP data URL stored safely in MongoDB
      const compressed = await compressImage(file, maxWidth);
      onChange(compressed);
      toast.success("Image ready!");
    } catch (err) {
      toast.error(err.message || "Failed to process image.");
    } finally {
      setUploading(false);
    }
  };

  const previewClass =
    shape === "circle"
      ? "h-14 w-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
      : "h-20 w-32 rounded-xl object-cover border border-slate-200 dark:border-slate-700";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label} {required ? "*" : "(optional)"}
        </label>
        <div className="flex gap-1 text-[11px]">
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${
              mode === "file"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Upload className="h-3 w-3" /> Browse
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${
              mode === "url"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Link2 className="h-3 w-3" /> URL
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative shrink-0">
            <img src={value} alt="Preview" className={previewClass} />
            <button
              type="button"
              onClick={() => {
                onChange("");
                if (fileRef.current) fileRef.current.value = "";
              }}
              aria-label="Remove image"
              className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-500 p-0.5 text-white shadow"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div
            className={`flex shrink-0 items-center justify-center border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800/50 ${
              shape === "circle" ? "h-14 w-14 rounded-full" : "h-20 w-32 rounded-xl"
            }`}
          >
            <ImageIcon className="h-5 w-5" />
          </div>
        )}

        {mode === "file" ? (
          <div className="flex-1">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-500 hover:bg-indigo-50/40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-indigo-950/30"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? "Processing..." : value ? "Change Photo (PC / Phone)" : "Choose Photo from PC / Phone"}
            </button>
          </div>
        ) : (
          <input
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={value.startsWith("data:") ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
          />
        )}
      </div>
    </div>
  );
}
