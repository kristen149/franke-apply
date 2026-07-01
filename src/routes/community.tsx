import { createFileRoute, Navigate, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import {
  Send,
  Hash,
  Building2,
  ExternalLink,
  MessageSquare,
  ChevronLeft,
  Plus,
  Sparkles,
  Award,
  Users,
  Flame,
  Compass,
  FileText,
  Loader2,
  X as CloseIcon,
  MoreVertical,
  Edit2,
  Trash2,
  ArrowUp,
  Tag,
  Search,
  Bookmark,
  BarChart2,
  CheckCircle2,
  Share2,
  Layers,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useThreads, type ForumPost, type ForumComment, type ForumCategory } from "@/lib/threads";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/RichTextEditor";
import { IKContext, IKUpload } from "imagekitio-react";
import { getImageKitAuth } from "@/utils/imagekit.functions";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/community")({
  component: CommunityRoute,
});

function CommunityRoute() {
  const { user, ready } = useAuth();
  if (!ready)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  if (!user) return <Navigate to="/auth" replace />;
  return <CommunityPage />;
}

// Category Icon Helper
const getCategoryIcon = (id: string) => {
  switch (id) {
    case "general":
      return MessageSquare;
    case "interview-prep":
      return Award;
    case "resume-reviews":
      return FileText;
    case "job-leads":
      return Building2;
    case "career-advice":
      return Sparkles;
    default:
      return Hash;
  }
};

function CommunityPage() {
  const { t } = useI18n();
  const { categories, posts, comments } = useThreads();
  const [activeCategoryId, setActiveCategoryId] = useState<string>(categories[0]?.id || "general");
  const [activePostId, setActivePostId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("postId");
    }
    return null;
  });
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <AppShell>
      <div className="flex h-full w-full bg-background overflow-hidden border-t md:border-t-0 border-border/60 relative selection:bg-primary/20">
        {/* Background glow accents matching landing page */}
        <div className="pointer-events-none absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-primary/10 blur-[140px]" />
        <div className="pointer-events-none absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-amber-500/10 blur-[120px]" />

        {/* Categories Sidebar */}
        <div className="w-72 border-r border-border/70 bg-card/60 backdrop-blur-md shrink-0 flex flex-col hidden md:flex z-10">
          {/* Sidebar Header */}
          <div className="p-5 border-b border-border/60 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs">
                  <Compass className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-bold text-base tracking-tight text-foreground">
                    {t("community.title")}
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">frankeApply Hub</p>
                </div>
              </div>
              <span
                className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"
                title="Live Community"
              />
            </div>

            {/* Pinned Active Hunters Badge */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-xs font-semibold text-primary shadow-2xs">
              <span className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> {t("community.activeHunters")}
              </span>
              <span className="font-extrabold text-foreground px-2 py-0.5 rounded-md bg-card shadow-2xs text-[11px]">
                {posts.length * 4 + 12}
              </span>
            </div>
          </div>

          {/* Categories Navigation */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/80">
              {t("community.discussionsTopics")}
            </div>
            {categories.map((cat) => {
              const IconComponent = getCategoryIcon(cat.id);
              const catPostCount = posts.filter((p) => p.categoryId === cat.id).length;
              const isActive = activeCategoryId === cat.id && !activePostId;
              const catDisplayName =
                t(`cat.${cat.id}.name` as any) !== `cat.${cat.id}.name`
                  ? t(`cat.${cat.id}.name` as any)
                  : cat.name;

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategoryId(cat.id);
                    setActivePostId(null);
                    setSearchQuery("");
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs rounded-xl font-medium transition-all group ${
                    isActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-md shadow-primary/20 translate-x-0.5"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <IconComponent
                      className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"}`}
                    />
                    <span className="truncate">{catDisplayName}</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                    }`}
                  >
                    {catPostCount}
                  </span>
                </button>
              );
            })}

            <div className="my-3 border-t border-border/60" />

            <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/80">
              {t("community.personalWorkspace")}
            </div>

            <button
              onClick={() => {
                setActiveCategoryId("bookmarks");
                setActivePostId(null);
                setSearchQuery("");
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs rounded-xl font-medium transition-all group ${
                activeCategoryId === "bookmarks" && !activePostId
                  ? "bg-primary text-primary-foreground font-semibold shadow-md shadow-primary/20 translate-x-0.5"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Bookmark
                  className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${activeCategoryId === "bookmarks" && !activePostId ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"}`}
                />
                <span className="truncate">{t("community.savedPosts")}</span>
              </div>
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-background/50 relative overflow-y-auto z-10">
          {activePostId ? (
            <PostDetailView
              postId={activePostId}
              onBack={() => setActivePostId(null)}
              onTagClick={(tag) => {
                setSearchQuery(tag);
                setActivePostId(null);
              }}
            />
          ) : (
            <CategoryFeedView
              categoryId={activeCategoryId}
              onSelectPost={(id) => setActivePostId(id)}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
            />
          )}
        </div>
      </div>
    </AppShell>
  );
}

function PostPoll({ post }: { post: ForumPost }) {
  const { votePoll } = useThreads();
  const { user } = useAuth();
  const { t } = useI18n();

  if (!post.poll) return null;

  const totalVotes = post.poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);
  const hasVoted = post.poll.options.some((opt) => opt.votes.includes(user?.id || ""));

  return (
    <div className="mt-4 p-4 md:p-5 rounded-2xl border border-border/70 bg-card/70 backdrop-blur shadow-xs">
      <h3 className="font-bold text-sm md:text-base mb-3.5 flex items-center gap-2 text-foreground">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <BarChart2 className="h-4 w-4" />
        </div>
        {post.poll.question}
      </h3>
      <div className="space-y-2.5">
        {post.poll.options.map((opt) => {
          const isUserVote = opt.votes.includes(user?.id || "");
          const percent = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
          return (
            <button
              key={opt.id}
              onClick={(e) => {
                e.stopPropagation();
                votePoll(post.id, opt.id);
              }}
              className={`relative w-full text-left overflow-hidden rounded-xl border p-3.5 transition-all ${
                isUserVote
                  ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                  : "border-border/70 bg-background/80 hover:bg-muted/50 hover:border-border"
              }`}
            >
              {hasVoted && (
                <div
                  className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-primary/20 to-amber-500/20 transition-all duration-700"
                  style={{ width: `${percent}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between text-xs md:text-sm">
                <span
                  className={`font-semibold ${isUserVote ? "text-primary" : "text-foreground"}`}
                >
                  {opt.text}
                </span>
                {hasVoted && (
                  <span className="font-bold text-muted-foreground text-xs bg-card px-2 py-0.5 rounded-md border border-border/40 shadow-2xs">
                    {percent}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-3.5 text-xs text-muted-foreground flex justify-between items-center px-1">
        <span className="font-medium">
          {totalVotes} {totalVotes <= 1 ? t("community.vote") : t("community.votes")}
        </span>
        {hasVoted && (
          <span className="text-primary font-bold flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> {t("community.youVoted")}
          </span>
        )}
      </div>
    </div>
  );
}

function CategoryFeedView({
  categoryId,
  onSelectPost,
  searchQuery,
  setSearchQuery,
}: {
  categoryId: string;
  onSelectPost: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}) {
  const {
    categories,
    posts,
    comments,
    bookmarkedPosts,
    createPost,
    deletePost,
    togglePostUpvote,
    toggleBookmark,
  } = useThreads();
  const { user } = useAuth();
  const { t } = useI18n();
  const [feedFilter, setFeedFilter] = useState<"all" | "trending" | "polls">("all");

  const isFree = user?.plan === "free";
  const hasPosted = posts.some((p) => p.userId === user?.id && !p.id.startsWith("e0000000-"));

  const isBookmarksTab = categoryId === "bookmarks";
  const rawCategory = categories.find((c) => c.id === categoryId);

  const activeCategory = isBookmarksTab
    ? { id: "bookmarks", name: t("community.savedPosts"), description: t("community.savedDesc") }
    : {
        id: categoryId,
        name:
          t(`cat.${categoryId}.name` as any) !== `cat.${categoryId}.name`
            ? t(`cat.${categoryId}.name` as any)
            : rawCategory?.name || "",
        description:
          t(`cat.${categoryId}.desc` as any) !== `cat.${categoryId}.desc`
            ? t(`cat.${categoryId}.desc` as any)
            : rawCategory?.description || "",
      };

  const categoryPosts = isBookmarksTab
    ? posts.filter((p) => bookmarkedPosts.includes(p.id))
    : posts.filter((p) => p.categoryId === categoryId);

  const IconComponent = getCategoryIcon(activeCategory?.id || "");

  const [newPostOpen, setNewPostOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [cvName, setCvName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);

  const filteredPosts = categoryPosts
    .filter((p) => {
      if (feedFilter === "polls") return !!p.poll;
      return true;
    })
    .filter((p) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchContent = p.content.toLowerCase().includes(q);
      const matchTags = p.tags?.some((t) => t.toLowerCase().includes(q));
      return matchTitle || matchContent || matchTags;
    })
    .sort((a, b) => {
      if (a.id === "e0000000-0000-0000-0000-000000000011") return -1;
      if (b.id === "e0000000-0000-0000-0000-000000000011") return 1;
      if (feedFilter === "trending") {
        const votesA = a.upvotes?.length || 0;
        const votesB = b.upvotes?.length || 0;
        return votesB - votesA;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanContent = newContent.replace(/<[^>]*>?/gm, "").trim();
    if (!newTitle.trim() || !cleanContent) {
      toast.error("Title and content are required.");
      return;
    }
    const tagsArray = newTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    let pollData = undefined;
    if (pollEnabled) {
      const validOptions = pollOptions.filter((o) => o.trim());
      if (!pollQuestion.trim()) {
        toast.error("Poll question is required.");
        return;
      }
      if (validOptions.length < 2) {
        toast.error("Polls require at least 2 options.");
        return;
      }
      pollData = {
        question: pollQuestion.trim(),
        options: validOptions.map((text) => ({
          id: Math.random().toString(36).substring(2, 9),
          text: text.trim(),
          votes: [],
        })),
      };
    }

    createPost(
      categoryId === "bookmarks" ? "general" : categoryId,
      newTitle.trim(),
      newContent.trim(),
      tagsArray,
      cvUrl || undefined,
      cvName || undefined,
      undefined,
      pollData,
    );
    setNewPostOpen(false);
    setNewTitle("");
    setNewContent("");
    setNewTags("");
    setCvUrl("");
    setCvName("");
    setPollEnabled(false);
    setPollQuestion("");
    setPollOptions(["", ""]);
    toast.success("Post published!");
  };

  const authenticator = async () => {
    try {
      const response = await getImageKitAuth();
      return response;
    } catch (error) {
      throw new Error(`Authentication request failed`);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Category Feed Banner Header */}
      <div className="p-6 md:p-8 border-b border-border/70 bg-card/60 backdrop-blur-md shrink-0 relative overflow-hidden">
        <div className="pointer-events-none absolute top-0 right-0 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Badge
                variant="outline"
                className="gap-1.5 border-primary/30 bg-primary/10 text-primary px-3 py-1 text-xs font-semibold"
              >
                <IconComponent className="h-3.5 w-3.5" />
                <span>{activeCategory?.name}</span>
              </Badge>
              <span className="text-xs text-muted-foreground">
                • {categoryPosts.length} {t("community.topics")}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
              {activeCategory?.name}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
              {activeCategory?.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center gap-4 shrink-0">
            {/* Community Bonus Perk Highlight — integrated into top header */}
            {isFree && !hasPosted && !isBookmarksTab && (
              <div className="p-3.5 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-amber-500/5 to-primary/10 backdrop-blur-md shadow-xs max-w-md">
                <div className="flex items-start gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-foreground tracking-tight">
                        {t("community.bonusCTATitle")}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                      {t("community.bonusCTADesc")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <Dialog open={newPostOpen} onOpenChange={setNewPostOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-gradient-to-r from-primary via-[#f08434] to-amber-500 hover:opacity-95 text-white shadow-lg shadow-primary/20 font-semibold px-5 py-2.5 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap">
                  <Plus className="h-4 w-4" /> {t("community.startDiscussion")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl p-6 md:p-8">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" /> {t("community.createPost")}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label className="font-semibold text-xs">{t("community.postTitle")}</Label>
                    <Input
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={t("community.titlePlaceholder")}
                      className="rounded-xl bg-background border-border/70 focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-xs">{t("community.body")}</Label>
                    <RichTextEditor value={newContent} onChange={setNewContent} />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold text-xs">{t("community.tags")}</Label>
                    <Input
                      value={newTags}
                      onChange={(e) => setNewTags(e.target.value)}
                      placeholder={t("community.tagsPlaceholder")}
                      className="rounded-xl bg-background border-border/70 focus:border-primary"
                    />
                  </div>

                  {!pollEnabled ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPollEnabled(true)}
                      className="rounded-xl gap-2 text-xs border-border/70 hover:bg-muted/60"
                    >
                      <BarChart2 className="h-4 w-4 text-primary" /> {t("community.addPoll")}
                    </Button>
                  ) : (
                    <div className="space-y-4 pt-4 border-t border-border/60 bg-muted/20 p-4 rounded-xl">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-bold flex items-center gap-1.5">
                          <BarChart2 className="h-4 w-4 text-primary" /> {t("community.createPoll")}
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPollEnabled(false)}
                          className="text-xs text-muted-foreground hover:text-destructive"
                        >
                          {t("community.remove")}
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">{t("community.question")}</Label>
                        <Input
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          placeholder={t("community.questionPlaceholder")}
                          className="rounded-xl bg-background"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">{t("community.options")}</Label>
                        {pollOptions.map((opt, i) => (
                          <div key={i} className="flex gap-2">
                            <Input
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...pollOptions];
                                newOpts[i] = e.target.value;
                                setPollOptions(newOpts);
                              }}
                              placeholder={`${t("community.options")} ${i + 1}`}
                              className="rounded-xl bg-background"
                            />
                            {pollOptions.length > 2 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setPollOptions(pollOptions.filter((_, idx) => idx !== i))
                                }
                              >
                                <CloseIcon className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            )}
                          </div>
                        ))}
                        {pollOptions.length < 5 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full mt-2 rounded-xl text-xs gap-1"
                            onClick={() => setPollOptions([...pollOptions, ""])}
                          >
                            <Plus className="h-3.5 w-3.5" /> {t("community.addOption")}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {activeCategory?.name === "Resume Reviews" && (
                    <div className="space-y-2 pt-3 border-t border-border/60">
                      <Label className="font-semibold text-xs">{t("community.attachCv")}</Label>
                      <p className="text-xs text-muted-foreground">{t("community.attachCvDesc")}</p>

                      {cvUrl ? (
                        <div className="flex items-center gap-2.5 p-3.5 bg-primary/5 border border-primary/30 rounded-xl mt-2">
                          <FileText className="h-5 w-5 text-primary" />
                          <span className="text-xs font-semibold flex-1 truncate text-foreground">
                            {cvName ||
                              cvUrl
                                .split("/")
                                .pop()
                                ?.split("?")[0]
                                .replace(/_[a-zA-Z0-9]{8,12}(\.[a-zA-Z0-9]+)$/, "$1")}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setCvUrl("");
                              setCvName("");
                            }}
                            className="h-7 w-7 p-0 rounded-full"
                          >
                            <CloseIcon className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-2">
                          <IKContext
                            publicKey={import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY}
                            urlEndpoint={import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT}
                            authenticator={authenticator}
                          >
                            <div className="relative border-2 border-dashed border-border/80 hover:border-primary/60 transition-all rounded-xl p-6 flex flex-col items-center justify-center bg-muted/20 cursor-pointer group">
                              {uploading ? (
                                <div className="flex flex-col items-center gap-2 text-primary">
                                  <Loader2 className="h-6 w-6 animate-spin" />
                                  <span className="text-xs font-semibold">Uploading...</span>
                                </div>
                              ) : (
                                <>
                                  <div className="p-3 rounded-full bg-primary/10 text-primary mb-2 group-hover:scale-110 transition-transform">
                                    <FileText className="h-6 w-6" />
                                  </div>
                                  <span className="text-xs font-bold text-foreground">
                                    {t("community.uploadCvHint")}
                                  </span>
                                  <span className="text-[11px] text-muted-foreground mt-1">
                                    PDF, PNG, JPG (Max 500KB)
                                  </span>
                                  <IKUpload
                                    useUniqueFileName={true}
                                    validateFile={(file: any) => {
                                      if (file.size > 500 * 1024) {
                                        toast.error("File size must be less than 500KB");
                                        setUploading(false);
                                        return false;
                                      }
                                      return true;
                                    }}
                                    onChange={(e: any) => {
                                      if (e.target.files && e.target.files.length > 0) {
                                        setCvName(e.target.files[0].name);
                                        setUploading(true);
                                      }
                                    }}
                                    onError={(err: any) => {
                                      setUploading(false);
                                      toast.error("Failed to upload file");
                                    }}
                                    onSuccess={(res: any) => {
                                      setUploading(false);
                                      setCvUrl(res.url);
                                      toast.success("CV uploaded successfully");
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  />
                                </>
                              )}
                            </div>
                          </IKContext>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={uploading}
                      className="bg-primary hover:bg-primary-hover font-semibold rounded-xl px-6"
                    >
                      {t("community.publishDiscussion")}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Posts Feed Section */}
      <div className="flex-1 p-4 md:p-8 bg-muted/20">
        <div className="max-w-4xl mx-auto space-y-5">
          {/* Controls & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("community.searchPlaceholder")}
                className="pl-10 pr-8 bg-card border-border/70 shadow-xs focus:border-primary rounded-xl text-xs h-10"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-card border border-border/70 p-1 rounded-xl shadow-xs w-full sm:w-auto justify-center">
              <button
                onClick={() => setFeedFilter("all")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${feedFilter === "all" ? "bg-primary text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t("community.filterAll")}
              </button>
              <button
                onClick={() => setFeedFilter("trending")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 transition-all ${feedFilter === "trending" ? "bg-primary text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Flame className="h-3.5 w-3.5" /> {t("community.filterTrending")}
              </button>
              <button
                onClick={() => setFeedFilter("polls")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1 transition-all ${feedFilter === "polls" ? "bg-primary text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"}`}
              >
                <BarChart2 className="h-3.5 w-3.5" /> {t("community.filterPolls")}
              </button>
            </div>
          </div>

          {/* Feed Posts List */}
          {filteredPosts.length === 0 ? (
            <div className="text-center text-muted-foreground py-16 bg-card/60 rounded-2xl border border-border/70 border-dashed backdrop-blur p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-3">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-foreground text-base">
                {t("community.noDiscussions")}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {t("community.noDiscussionsSub")}
              </p>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const commentCount = comments.filter((c) => c.postId === post.id).length;
              const upvoteCount = post.upvotes?.length || 0;
              const hasUpvoted = user ? (post.upvotes || []).includes(user.id) : false;
              const postCategory = categories.find((c) => c.id === post.categoryId);
              const categoryName = postCategory
                ? t(`cat.${postCategory.id}.name` as any) !== `cat.${postCategory.id}.name`
                  ? t(`cat.${postCategory.id}.name` as any)
                  : postCategory.name
                : "";

              return (
                <div
                  key={post.id}
                  onClick={() => onSelectPost(post.id)}
                  className="group bg-card/90 backdrop-blur border border-border/70 hover:border-primary/40 hover:shadow-xl transition-all duration-300 p-5 md:p-6 rounded-2xl cursor-pointer relative overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 text-xs">
                      <Avatar className="h-7 w-7 ring-2 ring-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {post.userFullName.slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <span className="font-bold text-foreground group-hover:text-primary transition-colors">
                          {post.userFullName}
                        </span>
                        <span className="text-muted-foreground mx-1.5">•</span>
                        <span className="text-muted-foreground text-[11px]">
                          {new Date(post.createdAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.id === "e0000000-0000-0000-0000-000000000011" && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-primary/10 text-primary border-primary/30 font-bold gap-1"
                        >
                          📌 Pinned Announcement
                        </Badge>
                      )}
                      {isBookmarksTab && categoryName && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-secondary/50 border-border/60"
                        >
                          {categoryName}
                        </Badge>
                      )}
                      {(user?.id === post.userId || user?.email === "minhawa2000@gmail.com") && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm("Are you sure you want to delete this post?")) {
                              deletePost(post.id);
                              toast.success("Post deleted.");
                            }
                          }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete Post"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-lg md:text-xl font-bold text-foreground mb-2 leading-snug group-hover:text-primary transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground line-clamp-3 leading-relaxed mb-4">
                    {post.content.replace(/<[^>]*>?/gm, "")}
                  </p>

                  {post.poll && <PostPoll post={post} />}

                  {post.metadata?.type === "job_share" && (
                    <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-primary/5 px-3.5 py-2 text-xs font-semibold text-primary border border-primary/20">
                      <Building2 className="h-4 w-4" /> {t("community.jobSnapshot")}:{" "}
                      {post.metadata.job.companyName} ({post.metadata.job.jobTitle})
                    </div>
                  )}

                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSearchQuery(tag);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary border border-primary/20 hover:bg-primary/20 transition-colors cursor-pointer"
                        >
                          <Tag className="h-3 w-3" /> {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-3 border-t border-border/50 text-xs font-semibold text-muted-foreground">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePostUpvote(post.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
                        hasUpvoted
                          ? "bg-primary text-primary-foreground font-bold shadow-xs"
                          : "bg-secondary/70 hover:bg-primary/10 hover:text-primary text-muted-foreground"
                      }`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" /> {upvoteCount}{" "}
                      {upvoteCount <= 1 ? t("community.upvote") : t("community.upvotes")}
                    </button>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/70 text-muted-foreground">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {commentCount}{" "}
                      {commentCount <= 1 ? t("community.comment") : t("community.comments")}
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(post.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ml-auto ${
                        bookmarkedPosts.includes(post.id)
                          ? "bg-primary/10 text-primary font-bold border border-primary/30"
                          : "bg-secondary/70 hover:bg-primary/10 hover:text-primary text-muted-foreground"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${bookmarkedPosts.includes(post.id) ? "fill-current text-primary" : ""}`}
                      />
                      {bookmarkedPosts.includes(post.id)
                        ? t("community.saved")
                        : t("community.save")}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function PostDetailView({
  postId,
  onBack,
  onTagClick,
}: {
  postId: string;
  onBack: () => void;
  onTagClick: (tag: string) => void;
}) {
  const {
    categories,
    posts,
    comments,
    bookmarkedPosts,
    addComment,
    updateComment,
    deleteComment,
    updatePost,
    deletePost,
    togglePostUpvote,
    toggleCommentUpvote,
    toggleBookmark,
  } = useThreads();
  const { user } = useAuth();
  const { t } = useI18n();

  const post = posts.find((p) => p.id === postId);
  const activeCategory = categories.find((c) => c.id === post?.categoryId);
  const categoryDisplayName = activeCategory
    ? t(`cat.${activeCategory.id}.name` as any) !== `cat.${activeCategory.id}.name`
      ? t(`cat.${activeCategory.id}.name` as any)
      : activeCategory.name
    : "";
  const postComments = comments.filter((c) => c.postId === postId);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState("");
  const [reply, setReply] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [nestedReply, setNestedReply] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!post)
    return (
      <div className="p-8 text-center text-muted-foreground">{t("community.noDiscussions")}</div>
    );

  const handleDelete = () => {
    if (
      window.confirm("Are you sure you want to delete this post? This action cannot be undone.")
    ) {
      deletePost(post.id);
      onBack();
      toast.success("Post deleted.");
    }
  };

  const handleUpdate = () => {
    const cleanContent = editContent.replace(/<[^>]*>?/gm, "").trim();
    if (!editTitle.trim() || !cleanContent) {
      toast.error("Title and content are required.");
      return;
    }
    const tagsArray = editTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    updatePost(post.id, editTitle.trim(), editContent.trim(), tagsArray);
    setIsEditing(false);
    toast.success("Post updated.");
  };

  const level1Comments = postComments
    .filter((c) => !c.parentId)
    .sort((a, b) => {
      const upvotesA = a.upvotes?.length || 0;
      const upvotesB = b.upvotes?.length || 0;
      if (upvotesA !== upvotesB) {
        return upvotesB - upvotesA;
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

  const handleNestedReply = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!nestedReply.trim()) return;
    addComment(postId, nestedReply.trim(), parentId);
    setNestedReply("");
    setReplyToId(null);
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    addComment(postId, reply.trim());
    setReply("");
    setTimeout(() => {
      if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="flex flex-col min-h-full bg-muted/20 pb-16">
      {/* Sticky Header Navigation */}
      <div className="sticky top-0 z-20 bg-card/80 backdrop-blur-md border-b border-border/60 px-4 md:px-6 py-3 flex items-center justify-between shadow-xs">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground font-semibold text-xs gap-1.5 rounded-xl"
        >
          <ChevronLeft className="h-4 w-4" />
          {t("community.backToFeed")} {categoryDisplayName || "Feed"}
        </Button>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 shadow-2xs">
            <Users className="h-3.5 w-3.5 text-primary" /> {t("community.activeHunters")}:{" "}
            <span className="font-extrabold">{posts.length * 4 + 12}</span>
          </span>
          <Badge
            variant="outline"
            className="text-[10px] bg-primary/10 text-primary border-primary/20 hidden sm:inline-flex"
          >
            {categoryDisplayName}
          </Badge>
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full p-4 md:p-6 space-y-6 mt-2">
        {/* Master Original Post Card */}
        <div className="bg-card border border-border/70 rounded-2xl p-6 md:p-8 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between gap-4 mb-5 pb-4 border-b border-border/60">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9 ring-2 ring-primary/20">
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
                  {post.userFullName.slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-bold text-foreground text-sm flex items-center gap-2">
                  {post.userFullName}
                  <span className="text-[10px] bg-primary/10 text-primary font-semibold px-2 py-0.5 rounded-full">
                    {t("community.author")}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(post.createdAt).toLocaleDateString()}{" "}
                  {new Date(post.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>

            {(user?.id === post.userId || user?.email === "minhawa2000@gmail.com") && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="rounded-xl border border-border/70 shadow-lg"
                >
                  {user?.id === post.userId && (
                    <DropdownMenuItem
                      onClick={() => {
                        setEditTitle(post.title);
                        setEditContent(post.content);
                        setEditTags((post.tags || []).join(", "));
                        setIsEditing(true);
                      }}
                    >
                      <Edit2 className="h-4 w-4 mr-2 text-primary" /> Edit Post
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-4 w-4 mr-2" /> Delete Post
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {isEditing ? (
            <div className="space-y-4 mb-4 bg-muted/20 p-4 rounded-xl border border-border/60">
              <div className="space-y-2">
                <Label className="font-semibold text-xs">{t("community.postTitle")}</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="font-bold text-base rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold text-xs">{t("community.body")}</Label>
                <RichTextEditor value={editContent} onChange={setEditContent} />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold text-xs">{t("community.tags")}</Label>
                <Input
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="e.g. Visa, FAANG, Negotiation (comma separated)"
                  className="rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleUpdate}
                  className="rounded-xl text-xs bg-primary hover:bg-primary-hover"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl md:text-3xl font-extrabold text-foreground mb-4 leading-tight">
                {post.title}
              </h1>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      onClick={() => onTagClick(tag)}
                      className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary cursor-pointer hover:bg-primary/20 transition-colors border border-primary/20"
                    >
                      <Tag className="h-3.5 w-3.5" /> {tag}
                    </span>
                  ))}
                </div>
              )}

              {post.metadata?.type === "job_share" && (
                <div className="border border-primary/20 rounded-2xl bg-primary/5 p-4 max-w-lg w-full mb-6 shadow-xs">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <Building2 className="h-3.5 w-3.5" /> {post.metadata.job.companyName}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-bold">
                      {post.metadata.job.status}
                    </span>
                  </div>
                  <div className="font-bold text-base text-foreground">
                    {post.metadata.job.jobTitle}
                  </div>
                </div>
              )}

              <div
                className="prose prose-sm md:prose-base dark:prose-invert max-w-none text-foreground/90 leading-relaxed
                  [&_a]:text-primary [&_a]:underline [&_a]:hover:text-primary-hover [&_a]:transition-colors
                  [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5
                  [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5"
                dangerouslySetInnerHTML={{ __html: post.content }}
              />

              {post.poll && <PostPoll post={post} />}

              {post.cvAttachmentUrl && (
                <div className="mt-8 pt-5 border-t border-border/60">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    {t("community.attachedDoc")}
                  </h4>
                  <div className="inline-flex items-center gap-3 p-4 bg-muted/40 border border-border/70 rounded-2xl">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-foreground">
                        {post.cvAttachmentName ||
                          post.cvAttachmentUrl
                            .split("/")
                            .pop()
                            ?.split("?")[0]
                            .replace(/_[a-zA-Z0-9]{8,12}(\.[a-zA-Z0-9]+)$/, "$1")}
                      </span>
                      <a
                        href={post.cvAttachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 mt-1"
                      >
                        {t("community.viewDoc")} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="mt-8 pt-4 border-t border-border/60 flex items-center gap-3">
            <button
              onClick={() => togglePostUpvote(post.id)}
              className={`inline-flex items-center gap-2 font-bold text-xs px-4 py-2 rounded-full transition-all ${
                (post.upvotes || []).includes(user?.id || "")
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-secondary hover:bg-primary/10 hover:text-primary text-muted-foreground"
              }`}
            >
              <ArrowUp className="h-4 w-4" /> {(post.upvotes || []).length}{" "}
              {(post.upvotes || []).length <= 1 ? t("community.upvote") : t("community.upvotes")}
            </button>
            <button
              onClick={() => toggleBookmark(post.id)}
              className={`inline-flex items-center gap-2 font-bold text-xs px-4 py-2 rounded-full transition-all ml-auto ${
                bookmarkedPosts.includes(post.id)
                  ? "bg-primary/10 text-primary border border-primary/30"
                  : "bg-secondary hover:bg-primary/10 hover:text-primary text-muted-foreground"
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${bookmarkedPosts.includes(post.id) ? "fill-current text-primary" : ""}`}
              />
              {bookmarkedPosts.includes(post.id) ? t("community.saved") : t("community.saveThread")}
            </button>
          </div>
        </div>

        {/* Comments Section */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between px-2">
            <h3 className="font-extrabold text-lg text-foreground flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              {postComments.length}{" "}
              {postComments.length <= 1 ? t("community.comment") : t("community.comments")}
            </h3>
          </div>

          {level1Comments.map((comment) => {
            const level2Comments = postComments.filter((c) => c.parentId === comment.id);
            return (
              <div key={comment.id} className="space-y-3">
                {/* Level 1 Comment */}
                <div className="bg-card border border-border/70 rounded-2xl p-5 md:p-6 shadow-2xs">
                  <div className="flex items-center justify-between mb-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-secondary text-foreground text-xs font-bold">
                          {comment.userFullName.slice(0, 1).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-bold text-foreground">{comment.userFullName}</span>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-muted-foreground text-[11px]">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {(user?.id === comment.userId || user?.email === "minhawa2000@gmail.com") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-lg">
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-xl border border-border/70 shadow-lg"
                        >
                          {user?.id === comment.userId && (
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingCommentId(comment.id);
                                setEditCommentContent(comment.content);
                              }}
                            >
                              <Edit2 className="h-3.5 w-3.5 mr-2 text-primary" /> Edit
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => {
                              if (window.confirm("Are you sure you want to delete this comment?")) {
                                deleteComment(comment.id);
                                toast.success("Comment deleted.");
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  {editingCommentId === comment.id ? (
                    <div className="pl-9 space-y-2 mb-3">
                      <Textarea
                        value={editCommentContent}
                        onChange={(e) => setEditCommentContent(e.target.value)}
                        className="min-h-[70px] bg-background border-border/70 text-xs rounded-xl"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingCommentId(null)}
                          className="h-7 text-xs rounded-lg"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!editCommentContent.trim()}
                          onClick={() => {
                            updateComment(comment.id, editCommentContent.trim());
                            setEditingCommentId(null);
                            toast.success("Comment updated.");
                          }}
                          className="h-7 text-xs bg-primary hover:bg-primary-hover rounded-lg text-primary-foreground"
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground/90 pl-9 mb-3">
                      {comment.content}
                    </div>
                  )}
                  <div className="pl-9 flex items-center gap-4">
                    <button
                      onClick={() => toggleCommentUpvote(comment.id)}
                      className={`text-xs font-bold flex items-center gap-1 transition-colors ${
                        (comment.upvotes || []).includes(user?.id || "")
                          ? "text-primary"
                          : "text-muted-foreground hover:text-primary"
                      }`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" /> {(comment.upvotes || []).length}
                    </button>
                    <button
                      onClick={() => {
                        setReplyToId(replyToId === comment.id ? null : comment.id);
                        setNestedReply("");
                      }}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> {t("community.reply")}
                    </button>
                  </div>
                </div>

                {/* Inline Reply Input for Level 1 */}
                {replyToId === comment.id && (
                  <div className="ml-8 md:ml-12 mt-2">
                    <form
                      onSubmit={(e) => handleNestedReply(e, comment.id)}
                      className="flex items-start gap-3 bg-card border border-border/70 p-4 rounded-2xl shadow-xs"
                    >
                      <Avatar className="h-7 w-7 shrink-0 mt-1">
                        <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                          ME
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-3">
                        <Textarea
                          value={nestedReply}
                          onChange={(e) => setNestedReply(e.target.value)}
                          placeholder={t("community.replyPlaceholder")}
                          className="min-h-[80px] resize-y bg-background border-border/70 text-xs rounded-xl"
                          autoFocus
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setReplyToId(null)}
                            className="rounded-xl text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={!nestedReply.trim()}
                            className="rounded-xl text-xs bg-primary hover:bg-primary-hover"
                          >
                            {t("community.reply")}
                          </Button>
                        </div>
                      </div>
                    </form>
                  </div>
                )}

                {/* Level 2 Comments (Replies) */}
                {level2Comments.length > 0 && (
                  <div className="space-y-3 ml-8 md:ml-12 mt-3 relative">
                    <div className="absolute -left-4 md:-left-6 top-3 bottom-3 w-0.5 bg-primary/20 rounded-full" />
                    {level2Comments.map((child) => (
                      <div
                        key={child.id}
                        className="bg-card/70 border border-border/60 rounded-2xl p-4 relative"
                      >
                        <div className="flex items-center justify-between mb-2 text-xs">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-secondary text-foreground text-[10px] font-bold">
                                {child.userFullName.slice(0, 1).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-foreground">{child.userFullName}</span>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-muted-foreground text-[11px]">
                              {new Date(child.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {(user?.id === child.userId ||
                            user?.email === "minhawa2000@gmail.com") && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 rounded-lg"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="rounded-xl border border-border/70 shadow-lg"
                              >
                                {user?.id === child.userId && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingCommentId(child.id);
                                      setEditCommentContent(child.content);
                                    }}
                                  >
                                    <Edit2 className="h-3.5 w-3.5 mr-2 text-primary" /> Edit
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                  onClick={() => {
                                    if (
                                      window.confirm("Are you sure you want to delete this reply?")
                                    ) {
                                      deleteComment(child.id);
                                      toast.success("Reply deleted.");
                                    }
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                        {editingCommentId === child.id ? (
                          <div className="pl-8 space-y-2 mb-2">
                            <Textarea
                              value={editCommentContent}
                              onChange={(e) => setEditCommentContent(e.target.value)}
                              className="min-h-[60px] bg-background border-border/70 text-xs rounded-xl"
                            />
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingCommentId(null)}
                                className="h-6 text-[11px] rounded-lg"
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={!editCommentContent.trim()}
                                onClick={() => {
                                  updateComment(child.id, editCommentContent.trim());
                                  setEditingCommentId(null);
                                  toast.success("Reply updated.");
                                }}
                                className="h-6 text-[11px] bg-primary hover:bg-primary-hover rounded-lg text-primary-foreground"
                              >
                                Save
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs leading-relaxed whitespace-pre-wrap break-words text-foreground/90 pl-8 mb-2">
                            {child.content}
                          </div>
                        )}
                        <div className="pl-8">
                          <button
                            onClick={() => toggleCommentUpvote(child.id)}
                            className={`text-xs font-bold flex items-center gap-1 transition-colors ${
                              (child.upvotes || []).includes(user?.id || "")
                                ? "text-primary"
                                : "text-muted-foreground hover:text-primary"
                            }`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" /> {(child.upvotes || []).length}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add Reply Card */}
          <div className="pt-6" ref={scrollRef}>
            <div className="bg-card border border-border/70 rounded-2xl p-6 shadow-sm">
              <h4 className="font-bold text-sm text-foreground mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" /> {t("community.joinConversation")}
              </h4>
              <form onSubmit={handleReply} className="flex flex-col gap-3">
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={t("community.replyPlaceholder")}
                  className="min-h-[110px] resize-y bg-background border-border/70 rounded-xl text-xs p-3.5 focus:border-primary"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    className="gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-6 py-2 rounded-xl text-xs shadow-xs"
                    disabled={!reply.trim()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t("community.publishComment")}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
