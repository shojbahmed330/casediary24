import { Bell, Scale } from "lucide-react";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function MobileHeader() {
  const { user } = useAuth();
  return (
    <header className="md:hidden sticky top-0 z-30 h-14 bg-card border-b border-border flex items-center justify-between px-4">
      <div className="w-10" />
      <div className="flex items-center gap-1.5">
        <Scale className="h-5 w-5 text-primary" />
        <span className="font-bold text-primary">
          Case<span className="text-accent">Diary</span>
        </span>
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher compact />
        <button aria-label="Notifications" className="relative p-2 text-text-secondary">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
        </button>
        <Avatar name={user?.full_name ?? user?.email ?? "U"} size="sm" />
      </div>
    </header>
  );
}