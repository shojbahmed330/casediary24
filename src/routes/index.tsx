import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CaseDairy — আইনজীবীদের জন্য সর্বোচ্চ ব্যবস্থাপনা সফটওয়্যার" },
      {
        name: "description",
        content:
          "বাংলাদেশের আইনজীবী ও ল ফার্মের জন্য মামলা, মক্কেল, ক্যালেন্ডার ও বিলিং ম্যানেজমেন্ট সফটওয়্যার।",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <LandingPage />;
}
