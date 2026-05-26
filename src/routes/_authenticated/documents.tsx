import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({ meta: [{ title: "নথি ব্যবস্থাপনা — CaseDairy" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="নথি ব্যবস্থাপনা" subtitle="সব ডকুমেন্ট সুরক্ষিতভাবে সংরক্ষণ।" />
      <EmptyState
        icon={<FileText className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
