"use client";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Copy,
  Check,
  Loader2,
  MessageSquare,
  ExternalLink,
} from "lucide-react";

const CONTACT_INFO = {
  email: "support@pixelmart.dev",
  phone: "+880 1700-000000",
  location: "Mirpur, Dhaka, Bangladesh",
  mapsUrl: "https://maps.google.com/?q=Mirpur,Dhaka,Bangladesh",
  hours: "Sat – Thu, 10:00 AM – 8:00 PM (BST)",
};

const SUBJECT_OPTIONS = [
  "General Inquiry",
  "Order & Download Support",
  "Payment Issue",
  "Become a Seller / Partnership",
  "Report a Bug",
  "Other",
];

export default function ContactPage() {
  const { data: session } = useSession();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "General Inquiry",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // লগইন করা থাকলে নাম, ইমেইল ও ফোন অটো-ফিল হবে (চাইলে পরিবর্তন করা যাবে)
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;

    setForm((prev) => ({
      ...prev,
      name: prev.name || session.user.name || "",
      email: prev.email || session.user.email || "",
    }));

    apiFetch("/api/users/me")
      .then((res) => {
        const u = res?.data;
        if (!u) return;
        setForm((prev) => ({
          ...prev,
          name: prev.name || u.name || "",
          email: prev.email || u.email || "",
          phone: prev.phone || u.phone || "",
        }));
      })
      .catch(() => {});
  }, [session?.user?.id, session?.user?.name, session?.user?.email]);

  const copyValue = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied!");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }
    if (form.message.trim().length < 5) {
      toast.error("Please write at least 5 characters in your message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSubmittedInfo({
        id: res?.data?.id || "",
        email: form.email.trim(),
      });
      setForm((prev) => ({
        ...prev,
        subject: "General Inquiry",
        message: "",
      }));
      toast.success("Message sent! Our Admin team will review it soon.");
    } catch (err) {
      toast.error(err.message || "Failed to send message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          <MessageSquare className="h-3.5 w-3.5" /> Get in Touch
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
          Have questions, partnership inquiries, or need order support? Reach us directly or send a message below — it goes straight to our Admin inbox.
        </p>
      </div>

      {/* Main Grid */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Contact Info Cards */}
        <div className="space-y-4 lg:col-span-5">
          {/* Email */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email
                  </p>
                  <a
                    href={`mailto:${CONTACT_INFO.email}`}
                    className="mt-0.5 block text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                  >
                    {CONTACT_INFO.email}
                  </a>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    For support, billing, and partnerships
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue(CONTACT_INFO.email, "email")}
                aria-label="Copy email"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {copiedKey === "email" ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Phone */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Phone Number
                  </p>
                  <a
                    href={`tel:${CONTACT_INFO.phone.replace(/\s+/g, "")}`}
                    className="mt-0.5 block text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                  >
                    {CONTACT_INFO.phone}
                  </a>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Direct call or WhatsApp during office hours
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue(CONTACT_INFO.phone, "phone")}
                aria-label="Copy phone number"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {copiedKey === "phone" ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Location */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Location
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  {CONTACT_INFO.location}
                </p>
                <a
                  href={CONTACT_INFO.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Open in Google Maps <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Support Hours */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Support Hours
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  {CONTACT_INFO.hours}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Typical reply time: within 24 hours
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            {submittedInfo ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
                <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
                  Message Received!
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
                  Thanks for reaching out. Your message has been delivered to the PixelMart Admin inbox, and we&apos;ll follow up at <span className="font-semibold">{submittedInfo.email}</span>.
                </p>
                {submittedInfo.id && (
                  <p className="mt-4 inline-block rounded-xl bg-slate-100 px-4 py-2 font-mono text-xs font-bold text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                    Reference ID: {submittedInfo.id}
                  </p>
                )}
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setSubmittedInfo(null)}
                    className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Send us a Message</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Fill out the form below and it will appear directly in the Admin Dashboard.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Your full name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Phone Number (optional)
                    </label>
                    <input
                      type="tel"
                      maxLength={25}
                      placeholder="01XXXXXXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Subject *
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                    >
                      {SUBJECT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Message *
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {form.message.length} / 2000
                    </span>
                  </div>
                  <textarea
                    required
                    rows={5}
                    maxLength={2000}
                    placeholder="Write your question, order ID, or feedback here..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="mt-1 w-full resize-y rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {submitting ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
