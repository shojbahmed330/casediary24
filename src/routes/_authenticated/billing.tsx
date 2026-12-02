import { createFileRoute, Outlet } from "@tanstack/react-router";

// Layout for /billing and /billing/$invoiceId. Without this Outlet the
// invoice detail route cannot render; the index page stays on screen.
export const Route = createFileRoute("/_authenticated/billing")({
  component: Outlet,
});
