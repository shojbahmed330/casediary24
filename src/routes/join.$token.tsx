import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Clock, Building2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import { Skeleton } from "@/components/ui/skeleton";
import { logActivity } from "@/utils/logActivity";
import { toast } from "sonner";

export const Route = createFileRoute("/join/$token")({
  component: JoinFirmPage,
});

type Invitation = {
  id: string;
  firm_id: string;
  firm_name: string;
  intended_role: string;
  status: string;
  expires_at: string;
  invited_by_name: string | null;
  invited_by_avatar: string | null;
};

function JoinFirmPage() {
  const { token } = Route.useParams();
  const { t } = useTranslation();
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("get_invitation_by_token", { p_token: token });
      setInv(data as Invitation | null);
      setLoading(false);
    })();
  }, [token]);

  const expired = inv && (new Date(inv.expires_at) < new Date() || inv.status !== "pending");
  const daysLeft = inv ? Math.max(0, Math.ceil((new Date(inv.expires_at).getTime() - Date.now()) / 86400000)) : 0;

  const acceptIfLoggedIn = async () => {
    if (!user || !inv) return;
    setJoining(true);
    const { error } = await supabase
      .from("user_profiles")
      .update({ firm_id: inv.firm_id, role: inv.intended_role })
      .eq("id", user.id);
    if (error) { toast.error(error.message); setJoining(false); return; }
    await supabase
      .from("team_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString(), accepted_by: user.id })
      .eq("id", inv.id);
    await logActivity({
      firmId: inv.firm_id,
      userId: user.id,
      actionType: "team_member_joined",
      entityType: "team",
      entityId: user.id,
      entityName: user.full_name,
    });
    await refresh();
    toast.success(t("team.feedback.joined"));
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 text-center space-y-4">
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : !inv ? (
          <ExpiredView t={t} />
        ) : expired ? (
          <ExpiredView t={t} />
        ) : (
          <>
            <div className="h-14 w-14 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center mx-auto">
              <Building2 className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold">{inv.firm_name}</h1>
            <p className="text-sm text-text-secondary">{t("team.invite.joinedTitle", { firm_name: inv.firm_name })}</p>
            {inv.invited_by_name && (
              <div className="flex items-center justify-center gap-2 text-sm">
                <MemberAvatar name={inv.invited_by_name} url={inv.invited_by_avatar} size={28} />
                <span>{t("team.invite.invitedBy")}: <strong>{inv.invited_by_name}</strong></span>
              </div>
            )}
            <div className="inline-block rounded-full bg-amber-100 text-amber-700 px-3 py-1 text-xs">
              {t(`team.role.${inv.intended_role}`)}
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs text-text-secondary">
              <Clock className="h-3.5 w-3.5" />
              {t("team.invite.expiresIn", { count: daysLeft })}
            </div>
            <div className="space-y-2 pt-2">
              {user ? (
                <Button className="w-full min-h-[48px]" onClick={acceptIfLoggedIn} disabled={joining}>
                  {t("team.invite.joinExisting")}
                </Button>
              ) : (
                <>
                  <Link
                    to="/register"
                    search={{ token } as never}
                    className="block w-full rounded-md bg-primary text-primary-foreground py-3 min-h-[48px] font-medium"
                  >
                    {t("team.invite.joinNewAccount")}
                  </Link>
                  <Link
                    to="/login"
                    search={{ token } as never}
                    className="block w-full rounded-md border border-border py-3 min-h-[48px] font-medium"
                  >
                    {t("team.invite.joinExisting")}
                  </Link>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ExpiredView({ t }: { t: (k: string) => string }) {
  return (
    <>
      <div className="h-14 w-14 rounded-full bg-red-100 text-red-600 inline-flex items-center justify-center mx-auto">
        <Clock className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold">{t("team.invite.expired")}</h1>
      <Link to="/register" className="text-primary underline text-sm">
        {t("team.invite.tryYourOwn")}
      </Link>
    </>
  );
}