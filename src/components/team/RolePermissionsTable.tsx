import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type Role = "senior_lawyer" | "junior_lawyer" | "clerk" | "intern";

const ROWS: { key: string; roles: Record<Role, boolean> }[] = [
  { key: "casesView", roles: { senior_lawyer: true, junior_lawyer: true, clerk: true, intern: true } },
  { key: "casesManage", roles: { senior_lawyer: true, junior_lawyer: true, clerk: false, intern: false } },
  { key: "clientsView", roles: { senior_lawyer: true, junior_lawyer: true, clerk: true, intern: false } },
  { key: "clientsManage", roles: { senior_lawyer: true, junior_lawyer: true, clerk: false, intern: false } },
  { key: "billingView", roles: { senior_lawyer: true, junior_lawyer: true, clerk: false, intern: false } },
  { key: "billingManage", roles: { senior_lawyer: true, junior_lawyer: true, clerk: false, intern: false } },
  { key: "documentsDelete", roles: { senior_lawyer: true, junior_lawyer: false, clerk: false, intern: false } },
  { key: "teamManage", roles: { senior_lawyer: true, junior_lawyer: false, clerk: false, intern: false } },
  { key: "reportsView", roles: { senior_lawyer: true, junior_lawyer: true, clerk: false, intern: false } },
];

export function RolePermissionsTable({ highlight }: { highlight?: Role }) {
  const { t } = useTranslation();
  const roles: Role[] = ["senior_lawyer", "junior_lawyer", "clerk", "intern"];
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-xs">
        <thead className="bg-secondary">
          <tr>
            <th className="text-left p-2 font-medium">{t("team.permission.title")}</th>
            {roles.map((r) => (
              <th
                key={r}
                className={cn(
                  "p-2 font-medium text-center",
                  highlight === r && "bg-primary/10 text-primary",
                )}
              >
                {t(`team.role.${r}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.key} className="border-t border-border">
              <td className="p-2 text-foreground">{t(`team.permission.${row.key}`)}</td>
              {roles.map((r) => (
                <td
                  key={r}
                  className={cn(
                    "p-2 text-center",
                    highlight === r && "bg-primary/5",
                  )}
                >
                  {row.roles[r] ? (
                    <Check className="h-4 w-4 text-green-600 inline" />
                  ) : (
                    <X className="h-4 w-4 text-red-500 inline" />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}