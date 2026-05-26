import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [{ title: "বিলিং ও ইনভয়েস — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="বিলিং ও ইনভয়েস" subtitle="ফি, ইনভয়েস ও পেমেন্ট।" />
      <EmptyState
        icon={<Receipt className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
