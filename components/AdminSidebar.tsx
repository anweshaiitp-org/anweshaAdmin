"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sidebarItems, type SidebarBadge } from "../lib/navConfig";
import { FiChevronRight, FiChevronLeft, FiX } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext"; // 1. Import the global brain
import { useFestAccess } from "@/hooks/useFestAccess";
import { useNewTeamRequestCount } from "@/hooks/useNewTeamRequestCount";
import { useSubmittedPaymentCount } from "@/hooks/useSubmittedPaymentCount";
import { PAYMENT_ADMIN_ROLES } from "@/lib/paymentLinks";

// 2. Remove isDarkMode from the interface
interface AdminSidebarProps {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

// 3. Remove isDarkMode from the function parameters
export default function AdminSidebar({ isSidebarOpen, toggleSidebar }: AdminSidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false); 
  
  // 4. Extract isDarkMode and user directly from the AuthContext
  const { isDarkMode, user } = useAuth();
  const role = user?.role || '';
  const { canView: canViewFest } = useFestAccess();
  const canVerifyPayments = PAYMENT_ADMIN_ROLES.includes(role);
  const newTeamRequests = useNewTeamRequestCount(canViewFest);
  const submittedPayments = useSubmittedPaymentCount(canVerifyPayments);
  const badgeCounts: Record<SidebarBadge, number> = {
    newTeamRequests,
    submittedPayments
  };

  const visibleSidebarItems = sidebarItems.filter((item) => !item.roles || item.roles.includes(role));

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50 w-64 h-screen transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} 
        md:relative md:z-40 md:h-full md:translate-x-0 ${isCollapsed ? "md:w-20" : "md:w-56"} flex flex-col
      `}
    >
      <div className={`
        h-full w-full flex-1 flex flex-col shadow-2xl overflow-hidden
        ${isDarkMode ? 'bg-gray-800' : 'bg-white'}
        /* Kept the reduced left margin here (md:ml-2) */
        md:mt-2 md:ml-2 md:mb-4 md:rounded-[2rem] md:shadow-sm
      `}>
        
        <div className="flex items-center justify-between md:justify-center p-4 border-b border-gray-100/10">
          <button 
            onClick={toggleSidebar} 
            className="md:hidden p-2 rounded-full hover:bg-gray-100"
          >
            <FiX size={24} className={isDarkMode ? 'text-white' : 'text-gray-900'} />
          </button>

          <button 
            onClick={() => setIsCollapsed(!isCollapsed)} 
            className={`hidden md:flex p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            {isCollapsed ? <FiChevronRight size={20} /> : <FiChevronLeft size={20} />}
          </button>
        </div>

        <nav className="p-2 space-y-2 flex-1 overflow-y-auto mt-2">
          {visibleSidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            const badge = item.badge ? badgeCounts[item.badge] : 0;
            const badgeLabel = badge > 99 ? "99+" : String(badge);

            return (
              <Link href={item.path} key={item.name} onClick={() => {
                if (window.innerWidth < 768) toggleSidebar(); 
              }}>
                <div
                  title={isCollapsed ? (badge ? `${item.name} (${badge} new)` : item.name) : ""}
                  className={`flex items-center transition-all duration-200 cursor-pointer 
                    /* Properly reduced padding here: px-3 */
                    px-3 py-3 rounded-2xl w-full
                    ${isCollapsed ? 'md:justify-center md:w-12 md:h-12 md:rounded-full md:px-0 md:py-0 md:mx-auto' : 'md:px-3 md:py-3 md:rounded-full'} 
                    ${
                    isActive
                      ? "bg-gray-900 text-white shadow-md" 
                      : `${isDarkMode ? 'text-gray-400 hover:bg-gray-700 hover:text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'}`
                  }`}
                >
                  <span className={`relative flex ${isCollapsed ? 'md:mr-0' : 'md:mr-3'} mr-3 flex-shrink-0`}>
                    <Icon size={20} />
                    {badge > 0 && (
                      <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ${isDarkMode ? 'ring-gray-800' : 'ring-white'} ${isCollapsed ? 'hidden md:block' : 'hidden'}`} />
                    )}
                  </span>
                  
                  <span className={`text-sm font-medium whitespace-nowrap ${isCollapsed ? 'md:hidden' : 'block'}`}>
                    {item.name}
                  </span>
                  {badge > 0 && (
                    <span
                      aria-label={`${badge} new`}
                      className={`ml-auto min-w-[1.25rem] px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold text-center leading-none ${isCollapsed ? 'md:hidden' : ''}`}
                    >
                      {badgeLabel}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}