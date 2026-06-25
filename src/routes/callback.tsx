import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/callback")({
  component: CallbackPage,
  ssr: false,
});

function CallbackPage() {
  const navigate = useNavigate();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) {
      navigate({ to: "/auth", replace: true });
      return;
    }

    supabase.auth.exchangeCodeForSession(window.location.href).then(({ error }) => {
      if (error) {
        toast.error("Google sign-in failed: " + error.message);
        navigate({ to: "/auth", replace: true });
      } else {
        navigate({ to: "/", replace: true });
      }
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}
