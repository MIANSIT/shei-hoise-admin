import {
  BadgeCheck,
  FileText,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Layers,
  Presentation,
  Store,
  LucideIcon,
} from "lucide-react";

export interface MenuItem {
  title: string;
  /** Shown under the title in the top bar */
  subtitle: string;
  href: string;
  icon: LucideIcon;
  badge?: "payments" | "requests";
  group: "Manage" | "Billing" | "Support";
}

export const sideMenu: MenuItem[] = [
  { title: "Overview", subtitle: "How the platform is doing", href: "/dashboard", icon: LayoutDashboard, group: "Manage" },
  { title: "Stores", subtitle: "Every shop on Shei Hoise", href: "/dashboard/store", icon: Store, group: "Manage" },
  { title: "Payments", subtitle: "Subscription invoices", href: "/dashboard/subscription/invoices", icon: FileText, badge: "payments", group: "Billing" },
  { title: "Subscriptions", subtitle: "Plan assignments across all stores", href: "/dashboard/subscription/store-subscriptions", icon: BadgeCheck, group: "Billing" },
  { title: "Plans", subtitle: "What you sell to stores", href: "/dashboard/subscription/plans", icon: Layers, group: "Billing" },
  { title: "Plan overview", subtitle: "Share or print for merchants", href: "/dashboard/subscription/overview", icon: Presentation, group: "Billing" },
  { title: "Requests", subtitle: "Messages from visitors and owners", href: "/dashboard/user-requests", icon: Inbox, badge: "requests", group: "Support" },
  { title: "FAQ", subtitle: "Help questions for the public site", href: "/dashboard/faq", icon: HelpCircle, group: "Support" },
];

/** Pages reached from inside another page, not from the sidebar */
export const subPages: { prefix: string; title: string; subtitle: string; back: string }[] = [
  { prefix: "/dashboard/store/create-store", title: "Create store", subtitle: "New owner and shop", back: "/dashboard/store" },
  { prefix: "/dashboard/subscription/invoices/", title: "Invoice", subtitle: "Payment details", back: "/dashboard/subscription/invoices" },
  { prefix: "/dashboard/admin-profile", title: "Profile", subtitle: "Your account", back: "/dashboard" },
];
