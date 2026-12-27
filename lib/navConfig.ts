import type { IconType } from "react-icons";
import {
  FiShield,
  FiUser,
  FiCalendar,
  FiHome,
  FiCreditCard,
  FiAward,
  FiRadio,
  FiClipboard,
  FiMaximize,
  FiZap,
  FiActivity,
  FiUserPlus,
  FiUsers,
  FiFileText,
  FiSliders,
  FiShoppingBag,
  FiTag,
  FiInbox,
  FiKey,
  FiBookOpen,
  FiLink,
  FiCheckSquare,
  FiSend,
  FiStar
} from "react-icons/fi";
import { PAYMENT_ADMIN_ROLES } from "./paymentLinks";

export type SidebarBadge = "newTeamRequests" | "submittedPayments";

export interface SidebarItem {
  name: string;
  icon: IconType;
  path: string;
  badge?: SidebarBadge;
  roles?: string[];
}

export const sidebarItems: SidebarItem[] = [
  { name: "Dashboard", icon: FiShield, path: "/admin" },
  { name: "User", icon: FiUser, path: "/admin/users" },
  { name: "Events", icon: FiCalendar, path: "/admin/events" },
  { name: "Registration", icon: FiClipboard, path: "/admin/registration" },
  { name: "Forms", icon: FiFileText, path: "/admin/forms" },
  { name: "Fest Settings", icon: FiSliders, path: "/admin/fest" },
  { name: "Fest Orders", icon: FiShoppingBag, path: "/admin/fest/orders" },
  { name: "Team Requests", icon: FiInbox, path: "/admin/fest/requests", badge: "newTeamRequests" },
  { name: "Workshops", icon: FiBookOpen, path: "/admin/fest/workshops" },
  { name: "Payment Links", icon: FiLink, path: "/admin/fest/payment-links", roles: PAYMENT_ADMIN_ROLES },
  { name: "Accommodation", icon: FiHome, path: "/admin/accommodation" },
  { name: "Payments", icon: FiCreditCard, path: "/admin/payment" },
  { name: "Verify Payments", icon: FiCheckSquare, path: "/admin/payment/verification", badge: "submittedPayments", roles: PAYMENT_ADMIN_ROLES },
  { name: "Manual Entry", icon: FiUserPlus, path: "/admin/manual-entry" },
  { name: "Roles", icon: FiKey, path: "/admin/roles", roles: ["SUPER_ADMIN"] },
  { name: "Broadcast", icon: FiRadio, path: "/admin/broadcast/list" },
  { name: "Send Tickets", icon: FiSend, path: "/admin/tickets", roles: ["SUPER_ADMIN"] },
  { name: "Pass Lookup", icon: FiTag, path: "/admin/fest/passes" },
  { name: "Campus Ambassador", icon: FiAward, path: "/admin/ca" },
  { name: "Social Icon", icon: FiStar, path: "/admin/social-icon" },
  { name: "Gate Attendees", icon: FiUsers, path: "/admin/gate/attendees" },
  { name: "Scanner", icon: FiMaximize, path: "/admin/scanner" },
  { name: "System Logs", icon: FiActivity, path: "/admin/logs" },
];
