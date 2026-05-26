import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "সেটিংস — CaseDairy" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="সেটিংস" subtitle="অ্যাকাউন্ট ও চেম্বার সেটিংস।" />
      <EmptyState
        icon={<Settings className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
