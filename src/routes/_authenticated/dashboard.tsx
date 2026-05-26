import { createFileRoute } from "@tanstack/react-router";
import { Home } from "lucide-react";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "ড্যাশবোর্ড — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="ড্যাশবোর্ড" subtitle="আপনার চেম্বারের সারসংক্ষেপ ও মূল তথ্য — Step 3 এ আসছে।" />
      <EmptyState
        icon={<Home className="h-7 w-7" />}
        title="শীঘ্রই আসছে"
        description="এই ফিচারটি পরবর্তী ধাপে যুক্ত করা হবে।"
      />
    </div>
  );
}
