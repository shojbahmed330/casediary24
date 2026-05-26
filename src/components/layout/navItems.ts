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
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  /** i18n key under common `nav.*` namespace */
  labelKey: string;
  path: string;
  icon: LucideIcon;
  section?: "main" | "financial" | "tools";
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

export const bottomNavItems: NavItem[] = [
  { labelKey: "nav.dashboard", path: "/dashboard", icon: Home },
  { labelKey: "nav.cases", path: "/cases", icon: Scale },
  { labelKey: "nav.calendar", path: "/calendar", icon: Calendar },
  { labelKey: "nav.clients", path: "/clients", icon: Users },
];