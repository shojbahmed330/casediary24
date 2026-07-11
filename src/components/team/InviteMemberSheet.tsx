import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Copy, MessageCircle, Phone as PhoneIcon, Mail } from "lucide-react";
import { toast } from "sonner";
import { useAuth, type UserRole } from "@/contexts/AuthContext";
import { useInviteMember, sendTeamInviteEmail } from "@/hooks/useTeam";
import { RolePermissionsTable } from "./RolePermissionsTable";
import { cn } from "@/lib/utils";

type Role = "senior_lawyer" | "junior_lawyer" | "clerk" | "intern";
const ROLES: Role[] = ["senior_lawyer", "junior_lawyer", "clerk", "intern"];

export function InviteMemberSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const inviteMutation = useInviteMember();
  const [mode, setMode] = useState<"contact" | "link">("contact");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("junior_lawyer");
  const [note, setNote] = useState("");
  const [expiresDays, setExpiresDays] = useState<number>(7);
  const [maxUses, setMaxUses] = useState<number>(1);
  const [created, setCreated] = useState<{ link: string } | null>(null);

  const reset = () => {
    setPhone(""); setEmail(""); setNote(""); setCreated(null);
  };

  const submitContact = async () => {
    if (!phone && !email) {
      toast.error(t("auth.register.phone"));
      return;
    }
    try {
      const res = await inviteMutation.mutateAsync({
        phone, email, intended_role: role, personal_note: note, expiresInDays: 7, maxUses: 1,
      });
      setCreated({ link: res.link });
      toast.success(t("team.feedback.invited"));

      // Auto-deliver via the most direct channel
      const message = t("team.invite.whatsappMessage", {
        firm_name: user?.firm_name ?? "",
        link: res.link,
      });
      try {
        if (phone) {
          const num = phone.replace(/\D/g, "");
          if (num) {
            const wa = `https://wa.me/${num.startsWith("88") ? num : `88${num.replace(/^0/, "")}`}?text=${encodeURIComponent(message)}`;
            window.open(wa, "_blank", "noopener,noreferrer");
          }
        }
        if (email) {
          // Real email delivery via Resend
          sendTeamInviteEmail({
            to: email,
            firmName: user?.firm_name ?? "our firm",
            lawyerName: user?.full_name ?? "A colleague",
            role: t(`team.role.${role}`),
            link: res.link,
            personalNote: note || undefined,
          })
            .then(() => toast.success(t("team.feedback.emailSent", { defaultValue: "Invitation email sent" })))
            .catch((err) => { console.error(err); toast.error(t("common.feedback.actionFailed")); });
        }
      } catch {
        // best-effort
      }
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const submitLink = async () => {
    try {
      const res = await inviteMutation.mutateAsync({
        intended_role: role,
        expiresInDays: expiresDays,
        maxUses,
      });
      setCreated({ link: res.link });
      toast.success(t("team.invite.linkCreated"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(t("team.invite.linkCopied"));
  };

  const whatsappLink = (link: string) =>
    `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
      t("team.invite.whatsappMessage", { firm_name: user?.firm_name ?? "", link }),
    )}`;

  return (
    <Sheet open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("team.member.invite")}</SheetTitle>
        </SheetHeader>
        <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="mt-3">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="contact">{t("team.member.inviteViaPhone")}</TabsTrigger>
            <TabsTrigger value="link">{t("team.member.inviteViaLink")}</TabsTrigger>
          </TabsList>

          <TabsContent value="contact" className="space-y-4 pt-3">
            <div className="space-y-2">
              <Label>{t("auth.register.phone")}</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
            </div>
            <div className="space-y-2">
              <Label>{t("auth.register.email")}</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <RoleGrid role={role} onChange={setRole} />

            <Accordion type="single" collapsible>
              <AccordionItem value="perms">
                <AccordionTrigger className="text-sm">{t("team.invite.permissionsDetails")}</AccordionTrigger>
                <AccordionContent>
                  <RolePermissionsTable highlight={role} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div className="space-y-2">
              <Label>{t("team.invite.personalNote")}</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
            </div>

            {!created ? (
              <Button onClick={submitContact} className="w-full min-h-[48px]" disabled={inviteMutation.isPending}>
                {t("team.invite.send")}
              </Button>
            ) : (
              <ShareBlock link={created.link} onCopy={() => copy(created.link)} whatsapp={whatsappLink(created.link)} sms={`sms:${phone}?body=${encodeURIComponent(created.link)}`} />
            )}
          </TabsContent>

          <TabsContent value="link" className="space-y-4 pt-3">
            <RoleGrid role={role} onChange={setRole} />
            <div className="space-y-2">
              <Label>{t("team.invite.expiresIn", { count: expiresDays })}</Label>
              <div className="grid grid-cols-4 gap-2">
                {([
                  { d: 1, k: "expiry24h", u: 1 },
                  { d: 7, k: "expiry7d", u: 999 },
                  { d: 30, k: "expiry30d", u: 999 },
                  { d: 365, k: "expiryOnce", u: 1 },
                ] as const).map((o) => (
                  <button
                    key={o.k}
                    onClick={() => { setExpiresDays(o.d); setMaxUses(o.u); }}
                    className={cn(
                      "rounded-md border px-2 py-2 text-xs min-h-[44px]",
                      expiresDays === o.d ? "border-primary bg-primary/5 text-primary font-medium" : "border-border",
                    )}
                  >
                    {t(`team.invite.${o.k}`)}
                  </button>
                ))}
              </div>
            </div>
            {!created ? (
              <Button onClick={submitLink} className="w-full min-h-[48px]" disabled={inviteMutation.isPending}>
                {t("team.invite.createLink")}
              </Button>
            ) : (
              <ShareBlock link={created.link} onCopy={() => copy(created.link)} />
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function RoleGrid({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <Label>{t("team.member.role")}</Label>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map((r) => (
          <button
            key={r}
            onClick={() => onChange(r)}
            className={cn(
              "rounded-lg border p-3 text-left min-h-[60px]",
              role === r ? "border-primary bg-primary/5" : "border-border",
            )}
          >
            <div className="font-medium text-sm">{t(`team.role.${r}`)}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ShareBlock({ link, onCopy, whatsapp, sms }: { link: string; onCopy: () => void; whatsapp?: string; sms?: string }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3 rounded-lg bg-secondary p-3">
      <div className="text-xs text-text-secondary">{t("team.invite.shareVia")}</div>
      <div className="flex items-center gap-2">
        <Input readOnly value={link} className="text-xs" />
        <Button type="button" variant="outline" size="icon" onClick={onCopy}>
          <Copy className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-md bg-green-600 text-white py-2 text-xs min-h-[44px]">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        )}
        {sms && (
          <a href={sms} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 text-white py-2 text-xs min-h-[44px]">
            <PhoneIcon className="h-4 w-4" /> SMS
          </a>
        )}
        <Button type="button" onClick={onCopy} variant="secondary" className="min-h-[44px]">
          <Copy className="h-4 w-4 mr-1" /> {t("team.invite.via_copy")}
        </Button>
      </div>
    </div>
  );
}