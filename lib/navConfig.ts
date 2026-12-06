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
  FiInbox
} from "react-icons/fi";

export interface SidebarItem {
  name: string;
  icon: IconType;
  path: string;
  badge?: "newTeamRequests";
}

export const sidebarItems: SidebarItem[] = [
  { name: "Dashboard", icon: FiShield, path: "/admin" },
  { name: "User", icon: FiUser, path: "/admin/users" },
  { name: "Manual Entry", icon: FiUserPlus, path: "/admin/manual-entry" },
  { name: "Events", icon: FiCalendar, path: "/admin/events" },
  { name: "Forms", icon: FiFileText, path: "/admin/forms" },
  { name: "Fest Settings", icon: FiSliders, path: "/admin/fest" },
  { name: "Fest Orders", icon: FiShoppingBag, path: "/admin/fest/orders" },
  { name: "Team Requests", icon: FiInbox, path: "/admin/fest/requests", badge: "newTeamRequests" },
  { name: "Pass Lookup", icon: FiTag, path: "/admin/fest/passes" },
  { name: "Registration", icon: FiClipboard, path: "/admin/registration" },
  { name: "Accommodation", icon: FiHome, path: "/admin/accommodation" },
  { name: "Payments", icon: FiCreditCard, path: "/admin/payment" },
  { name: "Campus Ambassador", icon: FiAward, path: "/admin/ca" },
  { name: "Broadcast", icon: FiRadio, path: "/admin/broadcast/list" },
  { name: "Scanner", icon: FiMaximize, path: "/admin/scanner" },
  { name: "Gate Attendees", icon: FiUsers, path: "/admin/gate/attendees" },
  { name: "System Logs", icon: FiActivity, path: "/admin/logs" },
];
