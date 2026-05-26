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
  label: string;
  path: string;
  icon: LucideIcon;
  section?: "main" | "financial" | "tools";
}

export const mainNav: NavItem[] = [
  { label: "ড্যাশবোর্ড", path: "/dashboard", icon: Home, section: "main" },
  { label: "মামলা", path: "/cases", icon: Scale, section: "main" },
  { label: "ক্যালেন্ডার", path: "/calendar", icon: Calendar, section: "main" },
  { label: "মক্কেল", path: "/clients", icon: Users, section: "main" },
  { label: "নথি", path: "/documents", icon: FileText, section: "main" },
  { label: "টাস্ক", path: "/tasks", icon: CheckSquare, section: "main" },
];

export const financialNav: NavItem[] = [
  { label: "বিলিং", path: "/billing", icon: Receipt, section: "financial" },
  { label: "রিপোর্ট", path: "/reports", icon: BarChart3, section: "financial" },
];

export const toolsNav: NavItem[] = [
  { label: "AI সহকারী", path: "/ai-assistant", icon: Sparkles, section: "tools" },
  { label: "টিম", path: "/team", icon: UserCog, section: "tools" },
];

export const settingsItem: NavItem = {
  label: "সেটিংস",
  path: "/settings",
  icon: Settings,
};

export const bottomNavItems: NavItem[] = [
  { label: "হোম", path: "/dashboard", icon: Home },
  { label: "মামলা", path: "/cases", icon: Scale },
  { label: "ক্যালেন্ডার", path: "/calendar", icon: Calendar },
  { label: "মক্কেল", path: "/clients", icon: Users },
];