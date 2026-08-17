import { useTranslation } from "react-i18next";
import { ShieldAlert, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export function ImpersonationBanner() {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  // Logic to detect impersonation mode
  // In a real scenario, we might check a specific storage key or session claim
  const isImpersonating = typeof window !== 'undefined' && window.localStorage.getItem('sa_impersonate_active') === 'true';

  if (!isImpersonating) return null;

  const handleStopImpersonation = () => {
    window.localStorage.removeItem('sa_impersonate_active');
    window.localStorage.removeItem('sa_original_user');
    toast.success("Stopped impersonation. Returning to SuperAdmin.");
    window.location.href = '/superadmin/firms';
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-amber-600 text-white shadow-lg animate-in slide-in-from-top duration-300">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ShieldAlert className="h-4 w-4 animate-pulse" />
          <span>
            {t("superadmin.impersonation.active", "Impersonation Active")}: 
            <span className="font-bold ml-1">{user?.full_name || user?.email}</span>
          </span>
        </div>
        <button 
          onClick={handleStopImpersonation}
          className="flex items-center gap-1.5 px-3 py-1 bg-white/20 hover:bg-white/30 rounded text-xs font-bold transition-colors"
        >
          <LogOut className="h-3 w-3" />
          {t("superadmin.impersonation.stop", "Stop & Return")}
        </button>
      </div>
    </div>
  );
}
