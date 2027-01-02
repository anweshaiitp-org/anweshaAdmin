import type { IconType } from "react-icons";
import {
  FiGrid, FiUsers, FiCalendar, FiClipboard, FiHome, FiCreditCard, FiAward, FiRadio, FiMaximize, FiActivity, FiUserPlus,
  FiFileText, FiSliders, FiShoppingBag, FiTag, FiInbox, FiKey, FiBookOpen, FiLink, FiCheckSquare, FiSend, FiStar, FiUserCheck, FiMessageSquare,
} from "react-icons/fi";
import { pagePermissions, type Permission } from "./access";

export type SidebarBadge = "newTeamRequests" | "submittedPayments" | "newContactMessages";

export interface NavTab { name: string; path: string }

export interface NavItem {
  name: string;
  icon: IconType;
  path: string;
  badge?: SidebarBadge;
  /** Other pages of the same section, shown as tabs above the page. */
  tabs?: NavTab[];
  /** The part of the address that belongs to this item, when it is not `path`. */
  under?: string;
}

export interface NavGroup { name: string; items: NavItem[] }

export const navGroups: NavGroup[] = [
  { name: "", items: [{ name: "Dashboard", icon: FiGrid, path: "/admin" }] },
  {
    name: "Events",
    items: [
      { name: "Events", icon: FiCalendar, path: "/admin/events", tabs: [{ name: "Overview", path: "/admin/events" }, { name: "All events", path: "/admin/events/list" }] },
      {
        name: "Registrations", icon: FiClipboard, path: "/admin/registration",
        tabs: [{ name: "Overview", path: "/admin/registration" }, { name: "All registrations", path: "/admin/registration/events" }, { name: "Export", path: "/admin/registration/export" }],
      },
      { name: "Workshops", icon: FiBookOpen, path: "/admin/fest/workshops" },
      { name: "Forms", icon: FiFileText, path: "/admin/forms" },
      { name: "Team requests", icon: FiInbox, path: "/admin/fest/requests", badge: "newTeamRequests" },
    ],
  },
  {
    name: "People",
    items: [
      { name: "Users", icon: FiUsers, path: "/admin/users", tabs: [{ name: "All users", path: "/admin/users" }, { name: "Statistics", path: "/admin/users/dashboard" }] },
      { name: "Campus Ambassadors", icon: FiAward, path: "/admin/ca" },
      { name: "Social Icons", icon: FiStar, path: "/admin/social-icon" },
    ],
  },
  {
    name: "Passes and stay",
    items: [
      { name: "Orders", icon: FiShoppingBag, path: "/admin/fest/orders" },
      { name: "Pass lookup", icon: FiTag, path: "/admin/fest/passes" },
      { name: "Accommodation", icon: FiHome, path: "/admin/accommodation" },
      { name: "Fest", icon: FiSliders, path: "/admin/fest" },
    ],
  },
  {
    name: "Payments",
    items: [
      { name: "Payments", icon: FiCreditCard, path: "/admin/payment", tabs: [{ name: "Overview", path: "/admin/payment" }, { name: "All payments", path: "/admin/payment/list" }] },
      { name: "Verify payments", icon: FiCheckSquare, path: "/admin/payment/verification", badge: "submittedPayments" },
      { name: "Payment links", icon: FiLink, path: "/admin/fest/payment-links" },
    ],
  },
  {
    name: "Gate",
    items: [
      { name: "Scanner", icon: FiMaximize, path: "/admin/scanner" },
      { name: "Attendees", icon: FiUserCheck, path: "/admin/gate/attendees" },
      { name: "Manual entry", icon: FiUserPlus, path: "/admin/manual-entry" },
    ],
  },
  {
    name: "Messages",
    items: [
      { name: "Contact messages", icon: FiMessageSquare, path: "/admin/contact", badge: "newContactMessages" },
      { name: "Broadcasts", icon: FiRadio, path: "/admin/broadcast/list", under: "/admin/broadcast" },
      { name: "Send tickets", icon: FiSend, path: "/admin/tickets" },
    ],
  },
  {
    name: "System",
    items: [
      { name: "Roles", icon: FiKey, path: "/admin/roles", tabs: [{ name: "Roles", path: "/admin/roles" }, { name: "People", path: "/admin/roles/users" }] },
      { name: "Logs", icon: FiActivity, path: "/admin/logs" },
    ],
  },
];

const allItems = navGroups.flatMap((group) => group.items);
const contains = (base: string, path: string) => path === base || (base !== "/admin" && path.startsWith(`${base}/`));

/** The item a page belongs to: the longest address that contains it, so a sub-page keeps its item marked. */
export const findNavItem = (path: string): NavItem | undefined =>
  allItems
    .filter((item) => contains(item.under || item.path, path))
    .sort((a, b) => (b.under || b.path).length - (a.under || a.path).length)[0];

export const findTab = (item: NavItem | undefined, path: string): NavTab | undefined => item?.tabs?.find((tab) => tab.path === path);

/** Groups with only what this person may open. An item stays when any of its tabs is allowed, and leads to that tab. */
export const visibleGroups = (can: (permission: Permission[]) => boolean): NavGroup[] =>
  navGroups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item) => {
        const pages = item.tabs || [{ name: item.name, path: item.path }];
        const first = pages.find((page) => can(pagePermissions(page.path)));
        return first ? [{ ...item, path: first.path, under: item.under || item.path }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);

const PAGE_NAMES: [RegExp, string][] = [
  [/\/users\/invite$/, "Invite"], [/\/upload-document$/, "Upload document"], [/^\/admin\/users\/[^/]+$/, "Profile"],
  [/\/events\/add$/, "New event"], [/\/edit$/, "Edit"], [/^\/admin\/events\/[^/]+$/, "Event"], [/\/registration\/team\//, "Team"],
  [/\/roles\/create$/, "New role"], [/^\/admin\/broadcast\/?$/, "New broadcast"], [/^\/admin\/broadcast\/[^/]+$/, "Broadcast"],
  [/^\/admin\/fest\/people$/, "Fest people"], [/^\/admin\/forms\/[^/]+$/, "Form"], [/\/workshops\/[^/]+$/, "Workshop"], [/^\/admin\/profile$/, "My profile"],
  [/^\/admin\/change-password$/, "Change password"], [/^\/admin\/appearance$/, "Appearance"], [/^\/admin\/quick-links$/, "Quick links"],
];

/** The name of a page that is not in the menu itself. */
export const subPageName = (path: string): string | undefined => PAGE_NAMES.find(([pattern]) => pattern.test(path))?.[1];
