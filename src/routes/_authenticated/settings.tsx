import { createFileRoute, Outlet } from "@tanstack/react-router";
import i18n from "@/i18n";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: i18n.t("pages.settings.metaTitle") }] }),
  component: () => <Outlet />,
});
