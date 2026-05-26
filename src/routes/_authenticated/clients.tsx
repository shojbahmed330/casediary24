import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/clients")({
  head: () => ({ meta: [{ title: "মক্কেল ব্যবস্থাপনা — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="মক্কেল ব্যবস্থাপনা" subtitle="মক্কেলদের তথ্য ও যোগাযোগ।" />
      <EmptyState
        icon={<Users className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
