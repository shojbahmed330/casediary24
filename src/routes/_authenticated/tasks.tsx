import { createFileRoute } from "@tanstack/react-router";
import { CheckSquare } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "টাস্ক ম্যানেজমেন্ট — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="টাস্ক ম্যানেজমেন্ট" subtitle="টিমের কাজ অর্পণ ও ট্র্যাক।" />
      <EmptyState
        icon={<CheckSquare className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
