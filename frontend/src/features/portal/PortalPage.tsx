import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  PackagePlus,
  Wrench,
  X,
} from "lucide-react";
import type { Ticket, TicketPriority } from "../../shared/types";
import { PRIORITY_META, STATUS_META, ticketsApi } from "../tickets/ticketsApi";

type SubmissionType = "Complaint" | "Request";

const CATEGORY_MAP: Record<SubmissionType, Record<string, string[]>> = {
  Complaint: {
    "Email / Gmail": [
      "Gmail login issue",
      "Email not sending / receiving",
      "Outlook sync error",
      "Mailbox storage full",
    ],
    Printer: [
      "Printer not printing",
      "Printer is not turning on",
      "Printer stuck in progress",
      "Printer memory full / paper jam",
    ],
    "Network & VPN": [
      "No internet / Wi-Fi drop",
      "VPN connection failing",
      "Slow network speed",
    ],
    "Hardware / Laptop": [
      "Blue screen / crash",
      "Slow performance / freezing",
      "Display / keyboard issue",
    ],
    "Software & Access": [
      "Application crashing",
      "Password reset / locked out",
      "ERP / internal portal error",
    ],
  },
  Request: {
    "Hardware Request": [
      "New laptop / desktop",
      "Monitor / keyboard / mouse",
      "Headset / docking station",
    ],
    "Software & License": [
      "New software installation",
      "Microsoft 365 / Email account",
      "License renewal / upgrade",
    ],
    "Access & Permissions": [
      "VPN access request",
      "Shared folder / Drive access",
      "New employee IT onboarding",
    ],
    "IT Support Assistance": [
      "Workstation setup / relocation",
      "Meeting room AV setup",
      "Data backup / transfer",
    ],
  },
};

export function PortalPage() {
  const [submissionType, setSubmissionType] =
    useState<SubmissionType>("Complaint");
  const categories = Object.keys(CATEGORY_MAP[submissionType]);
  const [category, setCategory] = useState(categories[0]);
  const [subcategory, setSubcategory] = useState(
    CATEGORY_MAP[submissionType][categories[0]][0]
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(
    null
  );

  const [myTickets, setMyTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function loadMyTickets() {
    setLoadingTickets(true);
    try {
      const list = await ticketsApi.list();
      setMyTickets(list);
    } catch {
      // Handled silently on initial load
    } finally {
      setLoadingTickets(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMyTickets();
  }, []);

  function handleTypeSwitch(nextType: SubmissionType) {
    setSubmissionType(nextType);
    const nextCats = Object.keys(CATEGORY_MAP[nextType]);
    setCategory(nextCats[0]);
    setSubcategory(CATEGORY_MAP[nextType][nextCats[0]][0]);
  }

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory);
    setSubcategory(CATEGORY_MAP[submissionType][nextCategory][0]);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshotName(file.name);
    setScreenshotPreview(URL.createObjectURL(file));
  }

  function clearScreenshot() {
    setScreenshotName(null);
    setScreenshotPreview(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    // Fits safely inside backend's VARCHAR(80) category column
    const formattedCategory =
      `${submissionType}: ${category} - ${subcategory}`.slice(0, 80);

    const fullDescription = screenshotName
      ? `${description.trim()}\n\n[Attached Screenshot: ${screenshotName}]`
      : description.trim();

    try {
      const created = await ticketsApi.create({
        title: title.trim(),
        description: fullDescription,
        category: formattedCategory,
        priority,
      });

      setSuccessMsg(
        `Ticket ${created.ticket_number} submitted and routed to your company's IT Support.`
      );
      setTitle("");
      setDescription("");
      setPriority("medium");
      clearScreenshot();
      await loadMyTickets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  const subcategories = CATEGORY_MAP[submissionType][category] || [];

  return (
    <div className="mx-auto max-w-6xl p-6 lg:p-8">
      <div className="mb-6">
        <div className="text-xs font-bold uppercase tracking-wider text-[#F15A3B]">
          Employee Self-Service Portal
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#012840]">
          Raise an IT Complaint or Service Request
        </h1>
        <p className="mt-1 text-sm text-[#012840]/65">
          Your submission is automatically assigned to your company&apos;s IT
          Support team with a 15-minute response SLA.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Submission Form */}
        <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm lg:col-span-7">
          {/* Complaint vs Service Request Toggle */}
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#012840]/5 p-1.5">
            <button
              type="button"
              onClick={() => handleTypeSwitch("Complaint")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                submissionType === "Complaint"
                  ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                  : "text-[#012840] hover:bg-[#FFFFFF]/70"
              }`}
            >
              <Wrench className="h-4 w-4" />
              Complaint / Issue
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch("Request")}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                submissionType === "Request"
                  ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                  : "text-[#012840] hover:bg-[#FFFFFF]/70"
              }`}
            >
              <PackagePlus className="h-4 w-4" />
              Service Request
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                  Subcategory
                </label>
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                >
                  {subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                  Subject / Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    submissionType === "Complaint"
                      ? "e.g., Floor 2 printer showing memory full"
                      : "e.g., Requesting new wireless mouse & monitor"
                  }
                  className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                Details
              </label>
              <textarea
                required
                minLength={3}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue or requested item clearly so IT Support can resolve it quickly..."
                className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
              />
            </div>

            {/* Optional Screenshot Attachment */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                Attach Screenshot (Optional)
              </label>
              {!screenshotPreview ? (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#012840]/25 bg-[#F8FAFC] px-4 py-4 text-xs font-medium text-[#012840]/75 transition hover:border-[#F15A3B] hover:text-[#F15A3B]">
                  <FileImage className="h-4 w-4" />
                  <span>Click to attach a PNG / JPG screenshot</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between rounded-xl border border-[#012840]/15 bg-[#F8FAFC] p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={screenshotPreview}
                      alt="Screenshot preview"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="text-xs font-semibold text-[#012840]">
                      {screenshotName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearScreenshot}
                    className="rounded-lg p-1 text-[#012840]/60 hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#F15A3B] py-3 text-sm font-semibold text-[#FFFFFF] transition hover:bg-[#d94b2d] disabled:opacity-60"
            >
              {submitting
                ? "Submitting..."
                : `Submit ${submissionType}`}
            </button>
          </form>
        </div>

        {/* Employee's Own Tickets */}
        <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#012840]">
              My Submitted Tickets ({myTickets.length})
            </h2>
          </div>

          {loadingTickets ? (
            <div className="text-sm text-[#012840]/60">Loading your tickets...</div>
          ) : myTickets.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] p-6 text-center text-sm text-[#012840]/60">
              You haven&apos;t submitted any complaints or requests yet.
            </div>
          ) : (
            <div className="space-y-3">
              {myTickets.map((ticket) => {
                const statusInfo = STATUS_META[ticket.status];
                const prioInfo = PRIORITY_META[ticket.priority];
                return (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
                    className="block rounded-xl border border-[#012840]/10 p-4 transition hover:border-[#F15A3B] hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#012840]">
                        #{ticket.ticket_number}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[#012840]">
                      {ticket.title}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#012840]/60">
                      <span className="truncate">{ticket.category}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${prioInfo.className}`}
                      >
                        {prioInfo.label}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}