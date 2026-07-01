import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useFeedback, type FeedbackType } from "@/lib/feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, MessageSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/support")({
  component: SupportRoute,
});

function SupportRoute() {
  const { user } = useAuth();
  const { feedbacks, submitFeedback, resolveFeedback, deleteFeedback } = useFeedback();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<FeedbackType>("feature");
  const [description, setDescription] = useState("");

  if (!user) return null;

  const isAdmin = user.email === "minhawa2000@gmail.com";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsSubmitting(true);
    submitFeedback(type, title, description);

    setTimeout(() => {
      setIsSubmitting(false);
      setTitle("");
      setDescription("");
      toast.success("Feedback submitted successfully. Thank you!");
    }, 600);
  };

  if (isAdmin) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Feedback Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage feature requests and support tickets.</p>
        </div>

        {feedbacks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
            No feedback submitted yet.
          </div>
        ) : (
          <div className="grid gap-4">
            {feedbacks.map((f) => (
              <Card key={f.id} className={f.status === "resolved" ? "opacity-75" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                            f.type === "bug"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                              : f.type === "feature"
                                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {f.type}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize border ${
                            f.status === "open"
                              ? "border-orange-200 text-orange-700 bg-orange-50 dark:border-orange-900/50 dark:text-orange-400 dark:bg-orange-900/20"
                              : "border-green-200 text-green-700 bg-green-50 dark:border-green-900/50 dark:text-green-400 dark:bg-green-900/20"
                          }`}
                        >
                          {f.status}
                        </span>
                      </div>
                      <CardTitle className="text-lg">{f.title}</CardTitle>
                      <CardDescription className="mt-1">
                        From: {f.userFullName} ({f.userEmail}) •{" "}
                        {new Date(f.createdAt).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {f.status === "open" && (
                        <Button variant="outline" size="sm" onClick={() => resolveFeedback(f.id)}>
                          <CheckCircle2 className="w-4 h-4 mr-1.5" />
                          Resolve
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => deleteFeedback(f.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Product Support & Feedback</h1>
        <p className="text-muted-foreground mt-1">
          Have an idea or need technical help? Let us know!
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Submit Feedback
          </CardTitle>
          <CardDescription>Your feedback goes directly to our product team.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Type</label>
              <div className="grid grid-cols-3 gap-2">
                {(["feature", "bug", "other"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`px-3 py-2 text-sm rounded-md border capitalize transition-colors ${
                      type === t
                        ? "border-primary bg-primary/5 text-primary font-medium"
                        : "border-border hover:bg-secondary text-muted-foreground"
                    }`}
                  >
                    {t === "bug" ? "Technical Support" : t === "feature" ? "Feature Idea" : "Other"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium">
                Title
              </label>
              <input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Brief summary..."
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Detailed explanation..."
              />
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Submitting..." : "Submit Feedback"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {feedbacks.filter((f) => f.userId === user.id).length > 0 && (
        <div className="mt-8 space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Your Previous Submissions</h3>
          {feedbacks
            .filter((f) => f.userId === user.id)
            .map((f) => (
              <div key={f.id} className="p-4 rounded-lg border bg-card text-sm">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium">{f.title}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full capitalize ${f.status === "resolved" ? "bg-green-100 text-green-700" : "bg-secondary"}`}
                  >
                    {f.status}
                  </span>
                </div>
                <p className="text-muted-foreground line-clamp-2">{f.description}</p>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
