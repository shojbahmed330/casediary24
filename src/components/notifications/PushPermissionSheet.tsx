import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { usePushSubscription } from "@/hooks/usePushSubscription";
import { showSuccessToast } from "@/utils/showToast";

const STORAGE_KEY = "casediary_push_asked";
const DELAY_DAYS = 3;

export function PushPermissionSheet() {
  const { t } = useTranslation();
  const { permission, isSupported } = usePushNotifications();
  const { subscribe } = usePushSubscription();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isSupported) return;
    if (permission !== "default") return;
    const last = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (last) {
      const days = (Date.now() - Number(last)) / (1000 * 60 * 60 * 24);
      if (days < DELAY_DAYS) return;
    }
    const t1 = setTimeout(() => setOpen(true), 2000);
    return () => clearTimeout(t1);
  }, [isSupported, permission]);

  const handleEnable = async () => {
    const ok = await subscribe();
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    setOpen(false);
    if (ok) showSuccessToast(t("notifications.push.enabled"));
  };

  const handleLater = () => {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && handleLater()}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="sr-only">{t("notifications.push.permissionTitle")}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Bell className="h-10 w-10 text-primary animate-pulse" />
          </div>
          <h3 className="text-lg font-semibold">{t("notifications.push.permissionTitle")}</h3>
          <p className="text-sm text-text-secondary mt-2 max-w-xs">{t("notifications.push.permissionBody")}</p>
          <div className="flex flex-col gap-2 w-full mt-6 pb-4">
            <Button onClick={handleEnable} className="w-full min-h-[44px]">
              ✓ {t("notifications.push.enable")}
            </Button>
            <button onClick={handleLater} className="text-sm text-text-secondary min-h-[44px]">
              {t("common.misc.later", "Later")}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
