import { createFileRoute } from "@tanstack/react-router";
import { Scale } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/cases")({
  head: () => ({ meta: [{ title: "মামলা ব্যবস্থাপনা — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="মামলা ব্যবস্থাপনা" subtitle="সব মামলা এক জায়গায় ট্র্যাক করুন।" />
      <EmptyState
        icon={<Scale className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
