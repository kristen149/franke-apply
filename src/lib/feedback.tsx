import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type FeedbackType = "bug" | "feature" | "other";
export type FeedbackStatus = "open" | "resolved";

export type FeedbackItem = {
  id: string;
  userId: string;
  // Resolved at read time from auth.users — not stored in the DB row (PII minimisation).
  userEmail: string;
  userFullName: string;
  type: FeedbackType;
  title: string;
  description: string;
  status: FeedbackStatus;
  createdAt: string;
};

type FeedbackContextType = {
  feedbacks: FeedbackItem[];
  loading: boolean;
  submitFeedback: (type: FeedbackType, title: string, description: string) => Promise<void>;
  resolveFeedback: (id: string) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;
};

const FeedbackContext = createContext<FeedbackContextType | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.email === "minhawa2000@gmail.com";

  useEffect(() => {
    if (!user) {
      setFeedbacks([]);
      return;
    }
    setLoading(true);

    const query = isAdmin
      ? // Admin: fetch all feedback rows with user info from auth.users via profiles join.
        supabase
          .from("feedback")
          .select("*, profiles!feedback_user_id_fkey(full_name)")
          .order("created_at", { ascending: false })
      : // Regular user: fetch only their own submissions.
        supabase
          .from("feedback")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

    Promise.resolve(query)
      .then(({ data, error }) => {
        if (!error && data) {
          setFeedbacks(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data.map((row: any) => ({
              id: row.id,
              userId: row.user_id,
              // Admin sees the joined profile name; regular user sees their own name from context.
              userEmail: isAdmin ? "" : user.email,
              userFullName: isAdmin ? (row.profiles?.full_name ?? "") : user.fullName,
              type: row.type as FeedbackType,
              title: row.title,
              description: row.description,
              status: row.status as FeedbackStatus,
              createdAt: row.created_at,
            })),
          );
        }
      })
      .finally(() => setLoading(false));
  }, [user?.id, isAdmin]);

  const submitFeedback = useCallback(
    async (type: FeedbackType, title: string, description: string) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("feedback")
        .insert({ user_id: user.id, type, title, description })
        .select()
        .single();
      if (!error && data) {
        setFeedbacks((prev) => [
          {
            id: data.id,
            userId: user.id,
            userEmail: user.email,
            userFullName: user.fullName,
            type: data.type,
            title: data.title,
            description: data.description,
            status: "open",
            createdAt: data.created_at,
          },
          ...prev,
        ]);
      }
    },
    [user],
  );

  const resolveFeedback = useCallback(async (id: string) => {
    const { error } = await supabase.from("feedback").update({ status: "resolved" }).eq("id", id);
    if (!error)
      setFeedbacks((prev) => prev.map((f) => (f.id === id ? { ...f, status: "resolved" } : f)));
  }, []);

  const deleteFeedback = useCallback(async (id: string) => {
    const { error } = await supabase.from("feedback").delete().eq("id", id);
    if (!error) setFeedbacks((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <FeedbackContext.Provider
      value={{ feedbacks, loading, submitFeedback, resolveFeedback, deleteFeedback }}
    >
      {children}
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used within FeedbackProvider");
  return ctx;
};
