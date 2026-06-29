import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export type ForumCategory = {
  id: string;
  name: string;
  description: string;
};

export type JobShareMetadata = {
  jobId: string;
  jobTitle: string;
  companyName: string;
  status: string;
};

export type ForumPost = {
  id: string;
  categoryId: string;
  userId: string;
  userFullName: string;
  title: string;
  content: string;
  createdAt: string;
  metadata?: { type: "job_share"; job: JobShareMetadata };
  cvAttachmentUrl?: string;
  cvAttachmentName?: string;
  upvotes?: string[];
  tags?: string[];
  poll?: ForumPoll;
};

export type ForumPollOption = {
  id: string;
  text: string;
  votes: string[];
};

export type ForumPoll = {
  question: string;
  options: ForumPollOption[];
};

export type ForumComment = {
  id: string;
  postId: string;
  userId: string;
  userFullName: string;
  content: string;
  createdAt: string;
  parentId?: string;
  upvotes?: string[];
};

export type ForumNotification = {
  id: string;
  userId: string;
  actorId: string;
  actorName: string;
  type: "reply" | "upvote";
  postId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type ForumContextType = {
  categories: ForumCategory[];
  posts: ForumPost[];
  comments: ForumComment[];
  bookmarkedPosts: string[];
  notifications: ForumNotification[];
  loading: boolean;
  markNotificationsRead: () => Promise<void>;
  createPost: (categoryId: string, title: string, content: string, tags: string[], cvAttachmentUrl?: string, cvAttachmentName?: string, metadata?: ForumPost["metadata"], poll?: ForumPoll) => Promise<void>;
  updatePost: (id: string, title: string, content: string, tags: string[]) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  togglePostUpvote: (postId: string) => Promise<void>;
  votePoll: (postId: string, optionId: string) => Promise<void>;
  toggleBookmark: (postId: string) => void;
  addComment: (postId: string, content: string, parentId?: string) => Promise<void>;
  updateComment: (id: string, content: string) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  toggleCommentUpvote: (commentId: string) => Promise<void>;
};

const ForumContext = createContext<ForumContextType | null>(null);

const INITIAL_CATEGORIES: ForumCategory[] = [
  { id: "general", name: "General Discussion", description: "Talk about anything related to the job hunt in Germany." },
  { id: "interview-prep", name: "Interview Prep", description: "Share your interview experiences and get advice." },
  { id: "resume-reviews", name: "Resume Reviews", description: "Post your CV and ask the community for feedback." },
  { id: "job-leads", name: "Job Leads & Referrals", description: "A space where community members help each other get a foot in the door." },
  { id: "career-advice", name: "Career Advice & Venting", description: "Job hunting is emotionally draining. A place to breathe and connect on a human level builds massive loyalty." },
];

// Static seed posts shown before users create real content.
// These are display-only: votes and comments on them are not persisted.
const SEED_POSTS: ForumPost[] = [
  {
    id: "seed-p3",
    categoryId: "general",
    userId: "seed",
    userFullName: "Judy Li",
    title: "How I benefit from ATS Matching and Course Recommendation",
    content: `<p>I just wanted to share how helpful the ATS Score and course recommendation features have been for me. As an international student in Germany, searching for an english working student job can be incredibly overwhelming.</p><p>The ATS match tool clearly structured what was missing from my original CV compared to the job descriptions. For example, it immediately pointed out that I lacked specific 'Azure AI' keywords. Based on its course recommendations, I am going to take an Azure AI certification now.</p><img src="/mock-ats.png" alt="ATS Match Score showing 78% Match with missing Azure AI keywords" style="width: 100%; border-radius: 0.75rem; border: 1px solid var(--border); margin-top: 1rem; margin-bottom: 1rem; box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);" /><p>For any expats or international students here, I highly recommend using this to get structured orientation on how your CV actually aligns with German job requirements</p>`,
    createdAt: new Date("2026-06-15T14:30:00Z").toISOString(),
    tags: ["ATS Score", "Course Recommendation", "International Student"],
    upvotes: Array.from({ length: 18 }, (_, i) => `mock-user-${i + 1}`),
  },
  {
    id: "seed-p2",
    categoryId: "general",
    userId: "seed",
    userFullName: "Alex Mercer",
    title: "72 applications, 3 interviews, 1 offer, finally got a job in Germany",
    content: `<p>Hi Franconian! I'm happy to share that after 72 applications and 3 interviews, frustrating time, I finally received an offer and landed a first job after graduation in Germany </p><p>It was a grueling journey, but the job application tracker was an absolute lifesaver. It really helped me better manage my job application journey, stay organized, and keep track of every interview stage without losing my mind.</p><p>Here is a screenshot of my board</p><img src="/mock-tracker.png" alt="Job tracker board showing 72 applied, 3 interviewing, 1 offer" style="width: 100%; border-radius: 0.75rem; border: 1px solid var(--border); margin-top: 1rem; margin-bottom: 1rem; box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);" /><p>Don't give up! Keep applying and tracking your progress. Good luck to everyone else on the hunt </p>`,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    tags: ["Success Story", "Motivation", "first-job"],
    upvotes: Array.from({ length: 24 }, (_, i) => `mock-user-${i + 1}`),
  },
  {
    id: "seed-p1",
    categoryId: "general",
    userId: "seed",
    userFullName: "Franke Apply Team",
    title: "Welcome to the Franke Apply Forum!",
    content: `<p>Welcome! The <strong>Franke Apply Team</strong> is building a vibrant, supportive community for job seekers and professionals navigating their career development journey.</p><p>Our platform is designed to foster a constructive feedback culture and a friendly, collaborative environment where members can learn from each other, share experiences, and grow together.</p><p>We encourage everyone to actively participate, ask questions, exchange insights, and support fellow members. No question is too small, and every contribution matters.</p><p>To maintain a healthy and inclusive space, we stand by the following principles:</p><ul><li><strong>No judgment</strong> – Everyone is at a different stage in their journey</li><li><strong>No toxicity</strong> – Respectful and positive communication only</li><li><strong>No discrimination</strong> – We welcome all backgrounds, regardless of nationality, gender, or sexual orientation</li><li><strong>Constructive feedback only</strong> – Help others improve with kindness and clarity</li></ul><p>This is more than just a platform, it’s a community where people uplift each other and grow together in their careers.</p><p>Feel free to join the conversation and be part of a supportive network that truly cares.</p>`,
    createdAt: new Date("2026-05-29T10:00:00Z").toISOString(),
    upvotes: Array.from({ length: 5 }, (_, i) => `mock-user-${i + 1}`),
  },
];

// ── Row mappers ──────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbToPost(row: any, pollVotesByPost: Map<string, { option_id: string; user_id: string }[]>): ForumPost {
  const rawPoll = row.poll as { question: string; options: { id: string; text: string }[] } | null;
  let poll: ForumPoll | undefined;
  if (rawPoll) {
    const votes = pollVotesByPost.get(row.id) ?? [];
    poll = {
      question: rawPoll.question,
      options: rawPoll.options.map((opt) => ({
        id: opt.id,
        text: opt.text,
        votes: votes.filter((v) => v.option_id === opt.id).map((v) => v.user_id),
      })),
    };
  }
  return {
    id: row.id,
    categoryId: row.category_id,
    userId: row.user_id,
    userFullName: row.profiles?.full_name ?? "Unknown",
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    metadata: row.metadata ?? undefined,
    cvAttachmentUrl: row.cv_attachment_url ?? undefined,
    cvAttachmentName: row.cv_attachment_name ?? undefined,
    upvotes: (row.upvotes as string[]) ?? [],
    tags: row.tags ?? [],
    poll,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbToComment(row: any): ForumComment {
  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    userFullName: row.profiles?.full_name ?? "Unknown",
    content: row.content,
    createdAt: row.created_at,
    parentId: row.parent_id ?? undefined,
    upvotes: (row.upvotes as string[]) ?? [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbToNotification(row: any): ForumNotification {
  const actorName = row.profiles?.full_name ?? "Someone";
  const postTitle = row.forum_posts?.title ?? "a post";
  return {
    id: row.id,
    userId: row.user_id,
    actorId: row.actor_id ?? "",
    actorName,
    type: row.type as "reply" | "upvote",
    postId: row.post_id ?? "",
    message: row.type === "upvote"
      ? `${actorName} upvoted your post "${postTitle}"`
      : `${actorName} replied to your post "${postTitle}"`,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

// ── Provider ─────────────────────────────────────────────────

export function ThreadsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [posts, setPosts] = useState<ForumPost[]>(SEED_POSTS);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<ForumNotification[]>([]);
  const [loading, setLoading] = useState(false);

  // Load all forum data when user authenticates.
  useEffect(() => {
    if (!user) {
      setPosts(SEED_POSTS);
      setComments([]);
      setBookmarkedPosts([]);
      setNotifications([]);
      return;
    }
    setLoading(true);

    Promise.all([
      // Posts with author profile names.
      supabase.from("forum_posts")
        .select("*, profiles!forum_posts_user_id_fkey(full_name)")
        .order("created_at", { ascending: false }),
      // Poll votes for all posts (needed to reconstruct option vote arrays).
      supabase.from("forum_poll_votes").select("post_id, user_id, option_id"),
      // Comments with author profile names.
      supabase.from("forum_comments")
        .select("*, profiles!forum_comments_user_id_fkey(full_name)")
        .order("created_at", { ascending: true }),
      // User's bookmarks.
      supabase.from("forum_bookmarks").select("post_id").eq("user_id", user.id),
      // User's notifications with actor name and post title.
      supabase.from("forum_notifications")
        .select("*, profiles!forum_notifications_actor_id_fkey(full_name), forum_posts!forum_notifications_post_id_fkey(title)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]).then(([postsRes, pollVotesRes, commentsRes, bookmarksRes, notifsRes]) => {
      // Build poll vote lookup map: postId → votes[]
      const pollVotesByPost = new Map<string, { option_id: string; user_id: string }[]>();
      for (const v of pollVotesRes.data ?? []) {
        const list = pollVotesByPost.get(v.post_id) ?? [];
        list.push({ option_id: v.option_id, user_id: v.user_id });
        pollVotesByPost.set(v.post_id, list);
      }

      const dbPosts = (postsRes.data ?? []).map((r) => dbToPost(r, pollVotesByPost));
      // Merge real posts in front of seed posts. Seed posts are always last.
      setPosts([...dbPosts, ...SEED_POSTS]);
      setComments((commentsRes.data ?? []).map(dbToComment));
      setBookmarkedPosts((bookmarksRes.data ?? []).map((r) => r.post_id));
      setNotifications((notifsRes.data ?? []).map(dbToNotification));
    }).finally(() => setLoading(false));
  }, [user?.id]);

  const markNotificationsRead = useCallback(async () => {
    if (!user) return;
    await supabase.from("forum_notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, [user]);

  const createPost = useCallback(
    async (categoryId: string, title: string, content: string, tags: string[], cvAttachmentUrl?: string, cvAttachmentName?: string, metadata?: ForumPost["metadata"], poll?: ForumPoll) => {
      if (!user) return;

      // Check before insert so we can detect a first-ever post after success.
      const isFirstPost = !posts.some((p) => p.userId === user.id && !p.id.startsWith("seed-"));

      // Strip votes from poll options before persisting — votes tracked in forum_poll_votes.
      const dbPoll = poll
        ? { question: poll.question, options: poll.options.map((o) => ({ id: o.id, text: o.text })) }
        : null;
      const { data, error } = await supabase
        .from("forum_posts")
        .insert({ user_id: user.id, category_id: categoryId, title, content, tags, cv_attachment_url: cvAttachmentUrl ?? null, cv_attachment_name: cvAttachmentName ?? null, metadata: metadata ?? null, poll: dbPoll })
        .select("*, profiles!forum_posts_user_id_fkey(full_name)")
        .single();
      if (!error && data) {
        setPosts((prev) => {
          const real = prev.filter((p) => !p.id.startsWith("seed-"));
          return [dbToPost(data, new Map()), ...real, ...SEED_POSTS];
        });

        // Grant the one-time community bonus: mark profile so workstation grants +1 usage.
        if (isFirstPost) {
          await supabase.from("profiles").update({ has_community_post: true }).eq("id", user.id);
        }
      }
    },
    [user, posts],
  );

  const updatePost = useCallback(
    async (id: string, title: string, content: string, tags: string[]) => {
      if (!user) return;
      const { error } = await supabase.from("forum_posts").update({ title, content, tags }).eq("id", id).eq("user_id", user.id);
      if (!error) {
        setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, title, content, tags } : p)));
      }
    },
    [user],
  );

  const deletePost = useCallback(
    async (id: string) => {
      if (!user) return;
      if (id.startsWith("seed-")) {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setComments((prev) => prev.filter((c) => c.postId !== id));
        return;
      }
      const isAdmin = user.email === "minhawa2000@gmail.com";
      let builder = supabase.from("forum_posts").delete().eq("id", id);
      if (!isAdmin) {
        builder = builder.eq("user_id", user.id);
      }
      const { error } = await builder;
      if (!error) {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setComments((prev) => prev.filter((c) => c.postId !== id));
      }
    },
    [user],
  );

  const togglePostUpvote = useCallback(
    async (postId: string) => {
      if (!user) return;
      const post = posts.find((p) => p.id === postId);
      if (!post) return;
      const hadUpvoted = post.upvotes?.includes(user.id) ?? false;

      // Optimistic update.
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const up = p.upvotes ?? [];
          return { ...p, upvotes: hadUpvoted ? up.filter((id) => id !== user.id) : [...up, user.id] };
        }),
      );

      if (postId.startsWith("seed-")) return;

      const newUpvotes = hadUpvoted ? (post.upvotes ?? []).filter((id) => id !== user.id) : [...(post.upvotes ?? []), user.id];

      const { error: rpcErr } = await supabase.rpc("toggle_post_upvote", { p_post_id: postId });
      if (rpcErr) {
        console.warn("toggle_post_upvote RPC failed, falling back to table update:", rpcErr);
        const { error: updateErr } = await supabase
          .from("forum_posts")
          .update({ upvotes: newUpvotes })
          .eq("id", postId);

        if (updateErr) {
          console.error("Failed to update post upvote (both RPC and direct update failed):", { rpcErr, updateErr });
          setPosts((prev) =>
            prev.map((p) => {
              if (p.id !== postId) return p;
              const up = p.upvotes ?? [];
              return { ...p, upvotes: hadUpvoted ? [...up, user.id] : up.filter((id) => id !== user.id) };
            }),
          );
          return;
        }
      }

      // Notify post author on upvote (only first time, not on un-vote).
      if (!hadUpvoted && post.userId !== user.id) {
        try {
          await supabase.from("forum_notifications").insert({
            user_id: post.userId,
            actor_id: user.id,
            type: "upvote",
            post_id: postId,
          });
        } catch (e) {
          console.warn("Could not insert upvote notification:", e);
        }
      }
    },
    [user, posts],
  );

  const votePoll = useCallback(
    async (postId: string, optionId: string) => {
      if (!user || postId.startsWith("seed-")) return;
      const post = posts.find((p) => p.id === postId);
      if (!post?.poll) return;

      // Determine if user already voted for this option (toggle off) or is switching.
      const currentVotedOption = post.poll.options.find((o) => o.votes.includes(user.id));
      const isSameOption = currentVotedOption?.id === optionId;

      if (isSameOption) {
        // Remove vote.
        await supabase.from("forum_poll_votes").delete().eq("post_id", postId).eq("user_id", user.id);
      } else {
        // Upsert vote (insert or switch option).
        await supabase.from("forum_poll_votes").upsert(
          { post_id: postId, user_id: user.id, option_id: optionId },
          { onConflict: "post_id,user_id" },
        );
      }

      // Reflect change in local state.
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId || !p.poll) return p;
          return {
            ...p,
            poll: {
              ...p.poll,
              options: p.poll.options.map((opt) => {
                const withoutMe = opt.votes.filter((id) => id !== user.id);
                if (isSameOption && opt.id === optionId) return { ...opt, votes: withoutMe };
                if (!isSameOption && opt.id === optionId) return { ...opt, votes: [...withoutMe, user.id] };
                return { ...opt, votes: withoutMe };
              }),
            },
          };
        }),
      );
    },
    [user, posts],
  );

  const toggleBookmark = useCallback(
    (postId: string) => {
      if (!user) return;
      const isBookmarked = bookmarkedPosts.includes(postId);
      setBookmarkedPosts((prev) => (isBookmarked ? prev.filter((id) => id !== postId) : [...prev, postId]));
      if (isBookmarked) {
        supabase.from("forum_bookmarks").delete().eq("user_id", user.id).eq("post_id", postId);
      } else {
        supabase.from("forum_bookmarks").insert({ user_id: user.id, post_id: postId });
      }
    },
    [user, bookmarkedPosts],
  );

  const addComment = useCallback(
    async (postId: string, content: string, parentId?: string) => {
      if (!user || postId.startsWith("seed-")) return;
      const { data, error } = await supabase
        .from("forum_comments")
        .insert({ post_id: postId, user_id: user.id, content, parent_id: parentId ?? null })
        .select("*, profiles!forum_comments_user_id_fkey(full_name)")
        .single();
      if (!error && data) {
        setComments((prev) => [...prev, dbToComment(data)]);

        // Notify the relevant recipient (parent comment author or post author).
        const recipientId = parentId
          ? comments.find((c) => c.id === parentId)?.userId
          : posts.find((p) => p.id === postId)?.userId;

        if (recipientId && recipientId !== user.id && !recipientId.startsWith("seed")) {
          await supabase.from("forum_notifications").insert({
            user_id: recipientId,
            actor_id: user.id,
            type: "reply",
            post_id: postId,
          });
        }
      }
    },
    [user, posts, comments],
  );

  const updateComment = useCallback(
    async (id: string, content: string) => {
      if (!user) return;
      const { error } = await supabase.from("forum_comments").update({ content }).eq("id", id).eq("user_id", user.id);
      if (!error) {
        setComments((prev) => prev.map((c) => (c.id === id ? { ...c, content } : c)));
      }
    },
    [user],
  );

  const deleteComment = useCallback(
    async (id: string) => {
      if (!user) return;
      const isAdmin = user.email === "minhawa2000@gmail.com";
      let builder = supabase.from("forum_comments").delete().eq("id", id);
      if (!isAdmin) {
        builder = builder.eq("user_id", user.id);
      }
      const { error } = await builder;
      if (!error) {
        setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
      }
    },
    [user],
  );

  const toggleCommentUpvote = useCallback(
    async (commentId: string) => {
      if (!user) return;
      const comment = comments.find((c) => c.id === commentId);
      if (!comment) return;
      const hadUpvoted = (comment.upvotes ?? []).includes(user.id);
      const newUpvotes = hadUpvoted ? (comment.upvotes ?? []).filter((id) => id !== user.id) : [...(comment.upvotes ?? []), user.id];

      setComments((prev) =>
        prev.map((c) => {
          if (c.id !== commentId) return c;
          return { ...c, upvotes: newUpvotes };
        }),
      );

      const { error: rpcErr } = await supabase.rpc("toggle_comment_upvote", { p_comment_id: commentId });
      if (rpcErr) {
        const { error: updateErr } = await supabase
          .from("forum_comments")
          .update({ upvotes: newUpvotes })
          .eq("id", commentId);

        if (updateErr) {
          console.error("Failed to update comment upvote:", rpcErr, updateErr);
          setComments((prev) =>
            prev.map((c) => {
              if (c.id !== commentId) return c;
              return { ...c, upvotes: comment.upvotes ?? [] };
            }),
          );
        }
      }
    },
    [user, comments],
  );

  return (
    <ForumContext.Provider
      value={{
        categories: INITIAL_CATEGORIES,
        posts,
        comments,
        bookmarkedPosts,
        notifications,
        loading,
        markNotificationsRead,
        createPost,
        updatePost,
        deletePost,
        togglePostUpvote,
        votePoll,
        toggleBookmark,
        addComment,
        updateComment,
        deleteComment,
        toggleCommentUpvote,
      }}
    >
      {children}
    </ForumContext.Provider>
  );
}

export function useThreads() {
  const ctx = useContext(ForumContext);
  if (!ctx) throw new Error("useThreads must be used within a ThreadsProvider");
  return ctx;
}
