import { createFileRoute } from "@tanstack/react-router";
import i18n from "@/i18n";
import { LandingPage } from "@/components/landing/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: i18n.t("pages.indexMetaTitle") },
      { name: "description", content: i18n.t("pages.indexMetaDesc") },
    ],
  }),
  component: Index,
});

function Index() {
  return <LandingPage />;
}
