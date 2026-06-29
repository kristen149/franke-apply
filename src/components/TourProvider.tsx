import { useState, useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { GuidedTour } from "./GuidedTour";

const ONBOARDING_KEY = (id: string) => `fa.onboarded.${id}`;

export function TourProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    if (user && !localStorage.getItem(ONBOARDING_KEY(user.id))) {
      setShowTour(true);
    }
  }, [user?.id]);

  const handleDone = () => {
    if (user) localStorage.setItem(ONBOARDING_KEY(user.id), "1");
    setShowTour(false);
  };

  return (
    <>
      {children}
      {showTour && <GuidedTour onDone={handleDone} />}
    </>
  );
}
