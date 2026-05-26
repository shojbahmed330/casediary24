import { createFileRoute, Outlet } from "@tanstack/react-router";
import i18n from "@/i18n";

export const Route = createFileRoute("/_authenticated/cases")({
  head: () => ({ meta: [{ title: i18n.t("pages.cases.metaTitle") }] }),
  component: () => <Outlet />,
});
