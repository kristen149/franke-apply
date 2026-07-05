import { useEffect, useState } from "react";
import {
  Building2,
  ExternalLink,
  Sparkles,
  Trash2,
  MapPin,
  Mail,
  Phone,
  Linkedin,
  Pencil,
  Check,
  X,
  UserPlus,
  Video,
  CalendarClock,
  Users,
  Send,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Job, type JobStatus, useJobs } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useThreads } from "@/lib/threads";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ContactDraft = {
  interviewerName: string;
  interviewerRole: string;
  interviewerEmail: string;
  interviewerPhone: string;
  interviewerProfileUrl: string;
};

const emptyDraft = (j: Job): ContactDraft => ({
  interviewerName: j.interviewerName ?? "",
  interviewerRole: j.interviewerRole ?? "",
  interviewerEmail: j.interviewerEmail ?? "",
  interviewerPhone: j.interviewerPhone ?? "",
  interviewerProfileUrl: j.interviewerProfileUrl ?? "",
});

export function JobDetailDialog({
  job,
  onOpenChange,
}: {
  job: Job | null;
  onOpenChange: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const { removeJob, updateJob } = useJobs();
  const navigate = useNavigate();
  const open = !!job;
  const { categories, createPost } = useThreads();
  const [shareCategoryId, setShareCategoryId] = useState("");
  const [shareTitle, setShareTitle] = useState("");
  const [shareComment, setShareComment] = useState("");
  const [sharePopoverOpen, setSharePopoverOpen] = useState(false);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ContactDraft>(() =>
    job ? emptyDraft(job) : emptyDraft({} as Job),
  );

  const [editingInterview, setEditingInterview] = useState(false);
  const [interviewDraft, setInterviewDraft] = useState(() => {
    const { date, time } = splitInterviewAt(job?.interviewAt);
    return {
      interviewMeetingUrl: job?.interviewMeetingUrl ?? "",
      interviewInviteEmail: job?.interviewInviteEmail ?? "",
      interviewDate: date,
      interviewTime: time,
    };
  });

  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState(() => job?.description ?? "");

  useEffect(() => {
    if (job) {
      setDraft(emptyDraft(job));
      setEditing(false);
      const { date, time } = splitInterviewAt(job.interviewAt);
      setInterviewDraft({
        interviewMeetingUrl: job.interviewMeetingUrl ?? "",
        interviewInviteEmail: job.interviewInviteEmail ?? "",
        interviewDate: date,
        interviewTime: time,
      });
      setEditingInterview(false);
      setDescriptionDraft(job.description ?? "");
      setEditingDescription(false);
    }
  }, [job?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!job) {
    return (
      <Dialog open={false} onOpenChange={onOpenChange}>
        <DialogContent />
      </Dialog>
    );
  }

  const hasContact = !!(
    job.interviewerName ||
    job.interviewerRole ||
    job.interviewerEmail ||
    job.interviewerPhone ||
    job.interviewerProfileUrl
  );

  const handleDelete = () => {
    removeJob(job.id);
    toast.success(t("jobdetail.deleted"));
    onOpenChange(false);
  };

  const validateUrl = (raw: string): string => {
    const v = raw.trim();
    if (!v) return "";
    try {
      // Allow domain-only input by prepending https://
      const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      return url.toString();
    } catch {
      throw new Error(t("jobdetail.invalidUrl"));
    }
  };

  const validateEmail = (raw: string): string => {
    const v = raw.trim();
    if (!v) return "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error(t("jobdetail.invalidEmail"));
    return v;
  };

  const saveContact = () => {
    try {
      const patch = {
        interviewerName: draft.interviewerName.trim().slice(0, 120) || undefined,
        interviewerRole: draft.interviewerRole.trim().slice(0, 120) || undefined,
        interviewerEmail: validateEmail(draft.interviewerEmail) || undefined,
        interviewerPhone: draft.interviewerPhone.trim().slice(0, 40) || undefined,
        interviewerProfileUrl: validateUrl(draft.interviewerProfileUrl) || undefined,
      };
      updateJob(job.id, patch);
      toast.success(t("jobdetail.contactSaved"));
      setEditing(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid input");
    }
  };

  const saveInterview = () => {
    try {
      const date = interviewDraft.interviewDate.trim();
      const time = interviewDraft.interviewTime.trim();
      let interviewAt: string | undefined = undefined;
      if (date || time) {
        if (!date) {
          toast.error(t("jobdetail.missingDate"));
          return;
        }
        if (!time) {
          toast.error(t("jobdetail.missingTime"));
          return;
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
          toast.error(t("jobdetail.invalidDate"));
          return;
        }
        const d = new Date(`${date}T${time}`);
        if (Number.isNaN(d.getTime())) {
          toast.error(t("jobdetail.invalidDate"));
          return;
        }
        interviewAt = d.toISOString();
      }
      const patch = {
        interviewMeetingUrl: validateUrl(interviewDraft.interviewMeetingUrl) || undefined,
        interviewInviteEmail:
          interviewDraft.interviewInviteEmail.trim().slice(0, 10000) || undefined,
        interviewAt,
      };
      updateJob(job.id, patch);
      toast.success(t("jobdetail.interviewSaved"));
      setEditingInterview(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid input");
    }
  };

  const saveDescription = () => {
    updateJob(job.id, { description: descriptionDraft });
    toast.success(t("jobdetail.descriptionSaved"));
    setEditingDescription(false);
  };

  const profileLabel = (url?: string) => {
    if (!url) return "";
    const lower = url.toLowerCase();
    if (lower.includes("linkedin.")) return "LinkedIn";
    if (lower.includes("xing.")) return "Xing";
    return t("jobdetail.profile");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-medium text-muted-foreground">
              <Building2 className="h-3 w-3" /> {job.company}
            </span>
            <Select
              value={job.status}
              onValueChange={(newStatus) => {
                const patch: Partial<Parameters<typeof updateJob>[1]> = { status: newStatus as JobStatus };
                if (newStatus === "Applied" && !job.appliedAt) {
                  patch.appliedAt = new Date().toISOString();
                }
                updateJob(job.id, patch);
                toast.success(t("jobdetail.statusUpdated"));
              }}
            >
              <SelectTrigger className="inline-flex h-7 w-auto items-center gap-1 rounded-full border-none bg-primary-soft pl-2.5 pr-1.5 py-1 text-xs font-semibold text-primary hover:bg-primary-soft/80 shadow-none focus:ring-0 focus-visible:ring-0 [&>svg]:h-3 [&>svg]:w-3 cursor-pointer">
                <SelectValue placeholder={job.status} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Wishlist">{t("kanban.col.wishlist")}</SelectItem>
                <SelectItem value="Applied">{t("kanban.col.applied")}</SelectItem>
                <SelectItem value="Interviewing">{t("kanban.col.interviewing")}</SelectItem>
                <SelectItem value="Offers">{t("kanban.col.offers")}</SelectItem>
                <SelectItem value="Rejected">{t("kanban.col.rejected")}</SelectItem>
              </SelectContent>
            </Select>
            {job.atsScore != null && (
              <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary">
                {t("kanban.ats")} · {job.atsScore}%
              </span>
            )}
          </div>
          <DialogTitle className="mt-2 text-xl">{job.title}</DialogTitle>
          {job.url && (
            <DialogDescription asChild>
              <a
                href={job.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" /> {t("jobdetail.openSource")}
              </a>
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-5">
          {/* Hiring manager / contact */}
          <section className="rounded-xl border bg-surface p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("jobdetail.contact")}
              </div>
              {!editing && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => setEditing(true)}
                >
                  {hasContact ? <Pencil className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
                  {hasContact ? t("jobdetail.editContact") : t("jobdetail.addContact")}
                </Button>
              )}
            </div>

            {editing ? (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label={t("jobdetail.fName")}>
                    <Input
                      value={draft.interviewerName}
                      maxLength={120}
                      onChange={(e) => setDraft({ ...draft, interviewerName: e.target.value })}
                      placeholder="Dr. Martin Schmidt"
                    />
                  </Field>
                  <Field label={t("jobdetail.fRole")}>
                    <Input
                      value={draft.interviewerRole}
                      maxLength={120}
                      onChange={(e) => setDraft({ ...draft, interviewerRole: e.target.value })}
                      placeholder="Hiring Manager"
                    />
                  </Field>
                  <Field label={t("jobdetail.fEmail")}>
                    <Input
                      type="email"
                      inputMode="email"
                      value={draft.interviewerEmail}
                      maxLength={200}
                      onChange={(e) => {
                        const email = e.target.value;
                        const updates: Partial<ContactDraft> = { interviewerEmail: email };
                        const GENERIC =
                          /^(?:info|jobs?|career|careers|recruiting|recruitment|bewerbung|hr|talent|apply|contact|hello|mail|post|noreply|no-reply|office|team|support|service|personal|personalabteilung|hrbp)$/i;
                        const local = email
                          .split("@")[0]
                          .replace(/[._\-]+/g, ".")
                          .toLowerCase();
                        const parts = local
                          .split(".")
                          .filter((p) => /^[a-zäöüß]{2,}$/i.test(p) && !GENERIC.test(p));
                        if (parts.length >= 2) {
                          updates.interviewerName = parts
                            .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
                            .join(" ");
                        }
                        setDraft({ ...draft, ...updates });
                      }}
                      placeholder="m.schmidt@company.com"
                    />
                  </Field>
                  <Field label={t("jobdetail.fPhone")}>
                    <Input
                      type="tel"
                      inputMode="tel"
                      value={draft.interviewerPhone}
                      maxLength={40}
                      onChange={(e) => setDraft({ ...draft, interviewerPhone: e.target.value })}
                      placeholder="+49 89 1234 5678"
                    />
                  </Field>
                  <Field label={t("jobdetail.fProfile")} className="sm:col-span-2">
                    <Input
                      type="url"
                      inputMode="url"
                      value={draft.interviewerProfileUrl}
                      maxLength={300}
                      onChange={(e) =>
                        setDraft({ ...draft, interviewerProfileUrl: e.target.value })
                      }
                      placeholder="linkedin.com/in/… or xing.com/profile/…"
                    />
                  </Field>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5"
                    onClick={() => {
                      setDraft(emptyDraft(job));
                      setEditing(false);
                    }}
                  >
                    <X className="h-3.5 w-3.5" /> {t("common.cancel")}
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                    onClick={saveContact}
                  >
                    <Check className="h-3.5 w-3.5" /> {t("common.save")}
                  </Button>
                </div>
              </div>
            ) : hasContact ? (
              <div className="space-y-2 text-sm">
                {job.interviewerName && <div className="font-medium">{job.interviewerName}</div>}
                {job.interviewerRole && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {job.interviewerRole}
                  </div>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs">
                  {job.interviewerEmail && (
                    <a
                      href={`mailto:${job.interviewerEmail}`}
                      className="inline-flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" /> {job.interviewerEmail}
                    </a>
                  )}
                  {job.interviewerPhone && (
                    <a
                      href={`tel:${job.interviewerPhone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" /> {job.interviewerPhone}
                    </a>
                  )}
                  {job.interviewerProfileUrl && (
                    <a
                      href={job.interviewerProfileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary hover:underline"
                    >
                      <Linkedin className="h-3.5 w-3.5" /> {profileLabel(job.interviewerProfileUrl)}
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t("jobdetail.noContact")}</p>
            )}
          </section>

          {/* Interview details */}
          <section className="rounded-xl border bg-surface p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" /> {t("jobdetail.interview")}
              </div>
              {!editingInterview && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => setEditingInterview(true)}
                >
                  {job.interviewMeetingUrl || job.interviewInviteEmail ? (
                    <>
                      <Pencil className="h-3 w-3" /> {t("jobdetail.editInterview")}
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3 w-3" /> {t("jobdetail.addInterview")}
                    </>
                  )}
                </Button>
              )}
            </div>

            {editingInterview ? (
              <div className="space-y-3">
                <Field label={t("jobdetail.fInterviewAt")}>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={interviewDraft.interviewDate}
                      onChange={(e) =>
                        setInterviewDraft({ ...interviewDraft, interviewDate: e.target.value })
                      }
                      className="flex-1"
                    />
                    <Input
                      type="time"
                      value={interviewDraft.interviewTime}
                      onChange={(e) =>
                        setInterviewDraft({ ...interviewDraft, interviewTime: e.target.value })
                      }
                      className="w-32"
                    />
                  </div>
                </Field>
                <Field label={t("jobdetail.fMeetingUrl")}>
                  <Input
                    type="url"
                    inputMode="url"
                    value={interviewDraft.interviewMeetingUrl}
                    maxLength={500}
                    onChange={(e) =>
                      setInterviewDraft({ ...interviewDraft, interviewMeetingUrl: e.target.value })
                    }
                    placeholder="teams.microsoft.com/l/meetup-join/…"
                  />
                </Field>
                <Field label={t("jobdetail.fInviteEmail")}>
                  <Textarea
                    value={interviewDraft.interviewInviteEmail}
                    maxLength={10000}
                    rows={8}
                    onChange={(e) => {
                      const val = e.target.value;
                      setInterviewDraft({ ...interviewDraft, interviewInviteEmail: val });
                      const found = parseContactFromInvite(val);
                      const patch: Partial<ContactDraft> = {};
                      if (found.name && !job.interviewerName) patch.interviewerName = found.name;
                      if (found.email && !job.interviewerEmail)
                        patch.interviewerEmail = found.email;
                      if (Object.keys(patch).length > 0) {
                        updateJob(job.id, patch);
                        setDraft((d) => ({ ...d, ...patch }));
                      }
                    }}
                    placeholder={t("jobdetail.invitePlaceholder")}
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5"
                    onClick={() => {
                      const { date, time } = splitInterviewAt(job.interviewAt);
                      setInterviewDraft({
                        interviewMeetingUrl: job.interviewMeetingUrl ?? "",
                        interviewInviteEmail: job.interviewInviteEmail ?? "",
                        interviewDate: date,
                        interviewTime: time,
                      });
                      setEditingInterview(false);
                    }}
                  >
                    <X className="h-3.5 w-3.5" /> {t("common.cancel")}
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                    onClick={saveInterview}
                  >
                    <Check className="h-3.5 w-3.5" /> {t("common.save")}
                  </Button>
                </div>
              </div>
            ) : job.interviewMeetingUrl || job.interviewInviteEmail || job.interviewAt ? (
              <div className="space-y-3 text-sm">
                {job.interviewAt && (
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-foreground">
                    <CalendarClock className="h-3.5 w-3.5" /> {formatInterviewAt(job.interviewAt)}
                  </div>
                )}
                {job.interviewMeetingUrl && (
                  <a
                    href={job.interviewMeetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary-soft px-2.5 py-1.5 text-xs font-medium text-primary hover:underline"
                  >
                    <Video className="h-3.5 w-3.5" /> {t("jobdetail.openMeeting")}
                  </a>
                )}
                {job.interviewInviteEmail && (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border bg-background p-3 font-sans text-xs leading-relaxed text-foreground/85">
                    {job.interviewInviteEmail}
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t("jobdetail.noInterview")}</p>
            )}
          </section>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between sm:items-center">
            <Button
              variant="ghost"
              onClick={handleDelete}
              className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> {t("jobdetail.delete")}
            </Button>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Popover open={sharePopoverOpen} onOpenChange={setSharePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="gap-1.5 w-full sm:w-auto">
                    <Users className="h-4 w-4" /> {t("community.shareJob")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4" align="end">
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-sm">Create a Forum Post</h4>
                      <p className="text-xs text-muted-foreground">
                        Share this job and discuss it with others.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Category</Label>
                      <Select value={shareCategoryId} onValueChange={setShareCategoryId}>
                        <SelectTrigger className="w-full text-sm">
                          <SelectValue placeholder="Select category..." />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Post Title</Label>
                      <Input
                        value={shareTitle}
                        onChange={(e) => setShareTitle(e.target.value)}
                        placeholder="e.g. Any advice for this role?"
                        className="text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs">Context (optional)</Label>
                      <Textarea
                        value={shareComment}
                        onChange={(e) => setShareComment(e.target.value)}
                        placeholder="Provide some background..."
                        className="text-sm resize-none h-20"
                      />
                    </div>
                    <Button
                      className="w-full gap-1.5"
                      onClick={() => {
                        if (!shareCategoryId) {
                          toast.error("Please select a category first.");
                          return;
                        }
                        if (!shareTitle) {
                          toast.error("Please provide a post title.");
                          return;
                        }
                        createPost(
                          shareCategoryId,
                          shareTitle,
                          shareComment,
                          [],
                          undefined,
                          undefined,
                          {
                            type: "job_share",
                            job: {
                              jobId: job.id,
                              jobTitle: job.title,
                              companyName: job.company,
                              status: job.status,
                            },
                          },
                        );
                        setSharePopoverOpen(false);
                        setShareTitle("");
                        setShareComment("");
                        toast.success("Job posted to the forum!");
                      }}
                    >
                      <Send className="h-4 w-4" /> Post
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              <Button
                onClick={() => {
                  onOpenChange(false);
                  navigate({ to: "/workstation", search: { jobId: job.id } as never });
                }}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4" /> {t("kanban.openWorkstation")}
              </Button>
            </div>
          </div>

          <section className="border-t pt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("jobdetail.description")}
              </div>
              {!editingDescription && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5 text-xs text-primary hover:text-primary-hover"
                  onClick={() => setEditingDescription(true)}
                >
                  <Pencil className="h-3 w-3" />
                  {t("jobdetail.editDescription")}
                </Button>
              )}
            </div>

            {editingDescription ? (
              <div className="space-y-3">
                <Textarea
                  value={descriptionDraft}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  rows={8}
                  placeholder={t("ws.jdPlaceholder")}
                  className="w-full text-sm leading-relaxed"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5"
                    onClick={() => {
                      setDescriptionDraft(job.description ?? "");
                      setEditingDescription(false);
                    }}
                  >
                    <X className="h-3.5 w-3.5" /> {t("common.cancel")}
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                    onClick={saveDescription}
                  >
                    <Check className="h-3.5 w-3.5" /> {t("common.save")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                {job.description?.trim() || t("jobdetail.noDescription")}
              </div>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function parseContactFromInvite(text: string): { name?: string; email?: string } {
  const emailM = /[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i.exec(text);
  const email = emailM?.[0];
  const GENERIC =
    /^(?:info|jobs?|career|careers|recruiting|recruitment|bewerbung|hr|talent|apply|contact|hello|mail|post|noreply|no-reply|office|team|support|service|personal|personalabteilung|hrbp)$/i;
  let name: string | undefined;
  const keywordM =
    /(?:Ansprechpartner(?:in)?|Kontaktperson|Ihr\s+Kontakt|Contact\s*(?:Person)?|Recruiter|Talent\s+Acquisition|HR\s*(?:Contact|Manager)?|Von|From)[:\s]+/i.exec(
      text,
    );
  if (keywordM) {
    const after = text.slice(keywordM.index + keywordM[0].length);
    const nameCapture =
      /^((?:(?:Dr|Prof|Hr|Fr)\.\s+)?[A-ZÄÖÜ][a-zäöüß\w]+(?: [A-ZÄÖÜ][a-zäöüß\w]+){1,3})/.exec(
        after,
      );
    name = nameCapture?.[1]?.trim();
  }
  if (!name && email) {
    const local = email
      .split("@")[0]
      .replace(/[._-]+/g, ".")
      .toLowerCase();
    const parts = local.split(".").filter((p) => /^[a-zäöüß]{2,}$/i.test(p) && !GENERIC.test(p));
    if (parts.length >= 2)
      name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
  }
  return { name: name || undefined, email: email || undefined };
}

// "YYYY-MM-DDTHH:mm" in local time for <input type="datetime-local">
function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function splitInterviewAt(iso?: string): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function fromLocalInput(v: string): string | undefined {
  const s = v.trim();
  if (!s) return undefined;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function formatInterviewAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
