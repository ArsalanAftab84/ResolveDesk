import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileImage,
  PackagePlus,
  Send,
  Wrench,
} from "lucide-react";
import type { TicketPriority } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import { ticketsApi } from "../tickets/ticketsApi";
import { PriorityPicker } from "./PortalWidgets";
import { ScreenshotPreviewPanel } from "./PortalWidgets";
import {
  getDefaultTopicValue,
  MAX_SCREENSHOTS,
  TOPIC_GROUPS,
  type AttachedScreenshot,
  type SubmissionType,
} from "./PortalWidgets";

export function PortalPage() {
  const { user } = useAuth();
  const [submissionType, setSubmissionType] =
    useState<SubmissionType>("Complaint");
  const [selectedTopic, setSelectedTopic] = useState<string>(
    getDefaultTopicValue("Complaint"),
  );
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState<AttachedScreenshot[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [resolvedCategory, resolvedSubcategory] = selectedTopic.split("||");

  function handleTypeSwitch(nextType: SubmissionType) {
    setSubmissionType(nextType);
    setSelectedTopic(getDefaultTopicValue(nextType));
    if (nextType === "Request") {
      clearAllScreenshots();
      setError(null);
    }
  }

  function handleFilesChange(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    const imageOnly = picked.filter((f) => f.type.startsWith("image/"));
    if (imageOnly.length !== picked.length) {
      setError("Only image files (PNG, JPG, WebP) can be attached.");
      return;
    }

    if (screenshots.length + imageOnly.length > MAX_SCREENSHOTS) {
      setError(
        `Maximum ${MAX_SCREENSHOTS} screenshots allowed per ticket. Remove one before adding another.`,
      );
      return;
    }

    setError(null);
    const added: AttachedScreenshot[] = imageOnly.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      file,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
    }));
    setScreenshots((prev) => [...prev, ...added]);
  }

  function handleRemoveScreenshot(id: string) {
    setScreenshots((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  }

  function clearAllScreenshots() {
    screenshots.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    setScreenshots([]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (screenshots.length > MAX_SCREENSHOTS) {
      setError(`Maximum ${MAX_SCREENSHOTS} screenshots allowed per ticket.`);
      return;
    }

    setSubmitting(true);

    const formattedCategory =
      `${submissionType}: ${resolvedCategory} - ${resolvedSubcategory}`.slice(
        0,
        80,
      );

    const attachmentNote =
      screenshots.length > 0
        ? `\n\n[Attached Screenshots: ${screenshots.map((s) => s.name).join(", ")}]`
        : "";

    try {
      const created = await ticketsApi.create({
        title: title.trim(),
        description: `${description.trim()}${attachmentNote}`,
        category: formattedCategory,
        priority,
      });

      setSuccessMsg(
        `Ticket ${created.ticket_number} submitted under "${resolvedCategory}" and routed to IT Support.`,
      );
      setTitle("");
      setDescription("");
      setPriority("medium");
      clearAllScreenshots();

      // Notify sidebar badge to refresh employee ticket count
      window.dispatchEvent(new Event("rdesk:tickets-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-5">
      {/* Compact Brand Header Strip (#012840 + #F15A3B) */}
      <div className="relative overflow-hidden rounded-xl bg-[#012840] px-5 py-3.5 text-[#FFFFFF] shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-[#F15A3B]" />
        <div className="flex flex-wrap items-center justify-between gap-3 pl-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-extrabold tracking-tight">
              Hi {user?.full_name.split(" ")[0]}, IT Support Desk
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F15A3B] px-2.5 py-0.5 text-[11px] font-bold text-[#FFFFFF]">
              <Clock className="h-3 w-3" />
              15m Response SLA
            </span>
          </div>
          <span className="text-xs text-white/70">
            Routed automatically to your Entity IT specialist
          </span>
        </div>
      </div>

      {/* Form (Fixed Width) + Right Screenshot Preview Column */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] shadow-sm lg:col-span-7">
          {/* Complaint vs Service Request Switch */}
          <div className="flex items-center border-b border-[#012840]/10 bg-[#012840]/5 px-5 py-3">
            <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl bg-[#012840]/10 p-1 sm:w-auto">
              <button
                type="button"
                onClick={() => handleTypeSwitch("Complaint")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                  submissionType === "Complaint"
                    ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                    : "text-[#012840] hover:bg-[#FFFFFF]/60"
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                Complaint / Issue
              </button>
              <button
                type="button"
                onClick={() => handleTypeSwitch("Request")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                  submissionType === "Request"
                    ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                    : "text-[#012840] hover:bg-[#FFFFFF]/60"
                }`}
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Service Request
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Category (Grouped Subcategory Dropdown) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wide text-[#012840]">
                  {submissionType === "Complaint"
                    ? "Issue Category"
                    : "Request Category"}
                </label>
                <span className="rounded bg-[#012840] px-2 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                  {resolvedCategory}
                </span>
              </div>

              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2 text-sm font-medium text-[#012840] outline-none focus:border-[#F15A3B] focus:ring-2 focus:ring-[#F15A3B]/20"
              >
                {Object.entries(TOPIC_GROUPS[submissionType]).map(
                  ([mainCat, subs]) => (
                    <optgroup key={mainCat} label={mainCat}>
                      {subs.map((sub) => (
                        <option
                          key={`${mainCat}||${sub}`}
                          value={`${mainCat}||${sub}`}
                        >
                          {sub}
                        </option>
                      ))}
                    </optgroup>
                  ),
                )}
              </select>
            </div>

            {/* Priority Directly Below Category */}
            <PriorityPicker value={priority} onChange={setPriority} />

            {/* Subject */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#012840]">
                Subject <span className="text-[#F15A3B]">*</span>
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  submissionType === "Complaint"
                    ? `e.g., ${resolvedSubcategory} at my workstation`
                    : `e.g., ${resolvedSubcategory}`
                }
                className="w-full rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B] focus:ring-2 focus:ring-[#F15A3B]/20"
              />
            </div>

            {/* Details */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#012840]">
                Details <span className="text-[#F15A3B]">*</span>
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the issue, error message, or requested item..."
                className="w-full resize-none rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B] focus:ring-2 focus:ring-[#F15A3B]/20"
              />
            </div>

            {/* Footer: Attach Screenshot(s) + Submit */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#012840]/10 pt-3">
              {submissionType === "Complaint" ? (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#012840]/25 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#012840]/80 transition hover:border-[#F15A3B] hover:text-[#F15A3B]">
                  <FileImage className="h-4 w-4 text-[#F15A3B]" />
                  <span>
                    {screenshots.length > 0
                      ? `Attach Screenshot (${screenshots.length})`
                      : "Attach Screenshot"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFilesChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-[#F15A3B] px-6 py-2.5 text-xs font-bold text-[#FFFFFF] shadow-sm transition hover:bg-[#d94b2d] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Submitting..." : `Submit ${submissionType}`}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Live Screenshot Preview Panel */}
        {submissionType === "Complaint" && (
          <div className="lg:col-span-5">
            <ScreenshotPreviewPanel
              screenshots={screenshots}
              onRemove={handleRemoveScreenshot}
            />
          </div>
        )}
      </div>
    </div>
  );
}
