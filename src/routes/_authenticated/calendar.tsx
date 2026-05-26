import { createFileRoute } from "@tanstack/react-router";
import { Calendar } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "ক্যালেন্ডার ও কোর্ট তারিখ — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="ক্যালেন্ডার ও কোর্ট তারিখ" subtitle="কোর্ট হাজিরা ও গুরুত্বপূর্ণ তারিখ।" />
      <EmptyState
        icon={<Calendar className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
