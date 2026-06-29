import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/refunds")({
  component: () => <Navigate to="/" replace />,
});
