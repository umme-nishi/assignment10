"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import ImageUploadField from "@/components/ImageUploadField";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, Loader2, Upload } from "lucide-react";

export default function AddProductPage() {
  const router = useRouter();
  const digitalFileRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    categoryName: "Website Templates",
    shortDescription: "",
    fullDescription: "",
    thumbnail: "",
    livePreviewUrl: "",
    fileStorageKey: "",
    price: "",
    discountPrice: "",
    tags: "",
    fileType: "ZIP",
    fileSize: "15 MB",
  });

  const handleDigitalFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    const extMap = { zip: "ZIP", fig: "FIGMA", pdf: "PDF", svg: "SVG", pptx: "PPTX" };
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
    const sizeText =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    setForm((prev) => ({
      ...prev,
      fileStorageKey: `private/${safeName}`,
      fileType: extMap[ext] || prev.fileType,
      fileSize: sizeText,
    }));
    toast.success(`Selected ${file.name} (${sizeText})`);
  };

  const handleAIAssist = async () => {
    if (!form.title.trim()) return toast.info("Enter a product name first.");
    setAiLoading(true);
    try {
      const res = await apiFetch("/api/ai/listing-assist", {
        method: "POST",
        body: JSON.stringify({ title: form.title, categoryName: form.categoryName }),
      });
      setForm((prev) => ({
        ...prev,
        shortDescription: res.data?.shortDescription || prev.shortDescription,
        fullDescription: res.data?.fullDescription || prev.fullDescription,
        tags: res.data?.tags || prev.tags,
      }));
      toast.success("AI generated listing copy & tags!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.thumbnail) return toast.error("Please upload or paste a product thumbnail image.");
    setSubmitting(true);
    try {
      await apiFetch("/api/products", { method: "POST", body: JSON.stringify(form) });
      toast.success("Product submitted with Pending status for Admin approval!");
      router.push("/dashboard/seller/products");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell role="seller" title="Add New Digital Product">
      <form onSubmit={handleSubmit} className="grid max-w-3xl grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold">Product Name *</label>
            <button
              type="button"
              onClick={handleAIAssist}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:bg-violet-950 dark:text-violet-300"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              AI Listing Assistant
            </button>
          </div>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div className="sm:col-span-2">
          <ImageUploadField
            label="Product Thumbnail"
            value={form.thumbnail}
            onChange={(val) => setForm({ ...form, thumbnail: val })}
            shape="square"
            maxWidth={960}
            required
          />
        </div>

        <div>
          <label className="text-xs font-semibold">Category *</label>
          <select value={form.categoryName} onChange={(e) => setForm({ ...form, categoryName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
            <option>Website Templates</option>
            <option>UI Kits</option>
            <option>Source Code</option>
            <option>Illustrations</option>
            <option>E-Books</option>
            <option>Presentations</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold">File Type *</label>
          <select value={form.fileType} onChange={(e) => setForm({ ...form, fileType: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
            <option>ZIP</option>
            <option>FIGMA</option>
            <option>PDF</option>
            <option>SVG</option>
            <option>PPTX</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold">Short Description *</label>
          <input required value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold">Full Description</label>
          <textarea rows={4} value={form.fullDescription} onChange={(e) => setForm({ ...form, fullDescription: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Private File Key * (or Browse)</label>
          <div className="mt-1 flex gap-2">
            <input required placeholder="private/my-asset-v1.zip" value={form.fileStorageKey} onChange={(e) => setForm({ ...form, fileStorageKey: e.target.value })} className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            <input ref={digitalFileRef} type="file" accept=".zip,.fig,.pdf,.svg,.pptx" onChange={handleDigitalFile} className="hidden" />
            <button type="button" onClick={() => digitalFileRef.current?.click()} className="rounded-xl border border-slate-300 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <Upload className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Live Preview URL (optional)</label>
          <input type="url" placeholder="https://demo.yoursite.com" value={form.livePreviewUrl} onChange={(e) => setForm({ ...form, livePreviewUrl: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Regular Price (৳) * (1000–10000)</label>
          <input required type="number" min="1000" max="10000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Discount Price (৳)</label>
          <input type="number" min="0" max="10000" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">File Size</label>
          <input value={form.fileSize} onChange={(e) => setForm({ ...form, fileSize: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Tags (comma-separated)</label>
          <input placeholder="nextjs, ui, tailwind" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div className="pt-2 sm:col-span-2">
          <button disabled={submitting} className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">
            {submitting ? "Submitting..." : "Submit for Admin Approval"}
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}
