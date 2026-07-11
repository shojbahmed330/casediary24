import {
  Home,
  Scale,
  Calendar,
  Users,
  FileText,
  CheckSquare,
  Receipt,
  BarChart3,
  Sparkles,
  UserCog,
  Settings,
  UserPlus,
  FilePlus,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  /** i18n key under common `nav.*` namespace */
  labelKey: string;
  path: string;
  icon: LucideIcon;
  section?: "main" | "financial" | "tools";
  /** Optional short description shown in More sheet (i18n key) */
  descKey?: string;
}

export const mainNav: NavItem[] = [
  { labelKey: "nav.dashboard", path: "/dashboard", icon: Home, section: "main" },
  { labelKey: "nav.cases", path: "/cases", icon: Scale, section: "main" },
  { labelKey: "nav.calendar", path: "/calendar", icon: Calendar, section: "main" },
  { labelKey: "nav.clients", path: "/clients", icon: Users, section: "main" },
  { labelKey: "nav.documents", path: "/documents", icon: FileText, section: "main" },
  { labelKey: "nav.tasks", path: "/tasks", icon: CheckSquare, section: "main" },
];

export const financialNav: NavItem[] = [
  { labelKey: "nav.billing", path: "/billing", icon: Receipt, section: "financial" },
  { labelKey: "nav.reports", path: "/reports", icon: BarChart3, section: "financial" },
];

export const toolsNav: NavItem[] = [
  { labelKey: "nav.ai", path: "/ai-assistant", icon: Sparkles, section: "tools" },
  { labelKey: "nav.team", path: "/team", icon: UserCog, section: "tools" },
];

export const settingsItem: NavItem = {
  labelKey: "nav.settings",
  path: "/settings",
  icon: Settings,
};

/**
 * Phase 2 bottom nav — 4 items + central FAB in the middle.
 * Layout: [Dashboard] [Cases] (FAB) [Clients] [More]
 * Calendar / Tasks / Documents move into the More sheet.
 */
export const bottomNavItems: NavItem[] = [
  { labelKey: "nav.dashboard", path: "/dashboard", icon: Home },
  { labelKey: "nav.cases", path: "/cases", icon: Scale },
  { labelKey: "nav.calendar", path: "/calendar", icon: Calendar },
];

/** Quick-add action registry used by the centre FAB + desktop "+" button */
export interface QuickAddItem {
  labelKey: string;
  descKey: string;
  icon: LucideIcon;
  path: string;
  tint: "primary" | "accent" | "success" | "info" | "warning" | "danger";
}

export const quickAddItems: QuickAddItem[] = [
  { labelKey: "nav.quickAdd.case",     descKey: "nav.quickAdd.caseDesc",     icon: Scale,        path: "/cases",     tint: "primary" },
  { labelKey: "nav.quickAdd.client",   descKey: "nav.quickAdd.clientDesc",   icon: UserPlus,     path: "/clients",   tint: "info"    },
  { labelKey: "nav.quickAdd.hearing",  descKey: "nav.quickAdd.hearingDesc",  icon: Calendar,     path: "/calendar",  tint: "accent"  },
  { labelKey: "nav.quickAdd.task",     descKey: "nav.quickAdd.taskDesc",     icon: CheckSquare,  path: "/tasks",     tint: "success" },
  { labelKey: "nav.quickAdd.document", descKey: "nav.quickAdd.documentDesc", icon: FilePlus,     path: "/documents", tint: "warning" },
  { labelKey: "nav.quickAdd.invoice",  descKey: "nav.quickAdd.invoiceDesc",  icon: ReceiptText,  path: "/billing",   tint: "danger"  },
];

/** Phase 2 — grouped section metadata for MoreSheet + Sidebar. */
export interface NavGroup {
  labelKey: string;
  items: NavItem[];
}

export const moreGroups: NavGroup[] = [
  {
    labelKey: "nav.groups.daily",
    items: [
      { labelKey: "nav.calendar",  path: "/calendar",  icon: Calendar,    descKey: "nav.desc.calendar" },
      { labelKey: "nav.tasks",     path: "/tasks",     icon: CheckSquare, descKey: "nav.desc.tasks" },
      { labelKey: "nav.documents", path: "/documents", icon: FileText,    descKey: "nav.desc.documents" },
    ],
  },
  {
    labelKey: "nav.groups.finance",
    items: [
      { labelKey: "nav.billing", path: "/billing", icon: Receipt,    descKey: "nav.desc.billing" },
      { labelKey: "nav.reports", path: "/reports", icon: BarChart3, descKey: "nav.desc.reports" },
    ],
  },
  {
    labelKey: "nav.groups.tools",
    items: [
      { labelKey: "nav.ai",       path: "/ai-assistant", icon: Sparkles, descKey: "nav.desc.ai" },
      { labelKey: "nav.team",     path: "/team",         icon: UserCog,  descKey: "nav.desc.team" },
      { labelKey: "nav.settings", path: "/settings",     icon: Settings, descKey: "nav.desc.settings" },
    ],
  },
];

/** Phase 2 — sidebar grouping (desktop) with clearer Bangla section labels. */
export const sidebarGroups: NavGroup[] = [
  {
    labelKey: "nav.groups.daily",
    items: [
      { labelKey: "nav.dashboard", path: "/dashboard", icon: Home },
      { labelKey: "nav.calendar",  path: "/calendar",  icon: Calendar },
      { labelKey: "nav.tasks",     path: "/tasks",     icon: CheckSquare },
    ],
  },
  {
    labelKey: "nav.groups.clientCase",
    items: [
      { labelKey: "nav.cases",   path: "/cases",   icon: Scale },
      { labelKey: "nav.clients", path: "/clients", icon: Users },
    ],
  },
  {
    labelKey: "nav.groups.docsBilling",
    items: [
      { labelKey: "nav.documents", path: "/documents", icon: FileText },
      { labelKey: "nav.billing",   path: "/billing",   icon: Receipt },
    ],
  },
  {
    labelKey: "nav.groups.reportsTeam",
    items: [
      { labelKey: "nav.reports", path: "/reports", icon: BarChart3 },
      { labelKey: "nav.team",    path: "/team",    icon: UserCog },
      { labelKey: "nav.ai",      path: "/ai-assistant", icon: Sparkles },
    ],
  },
];