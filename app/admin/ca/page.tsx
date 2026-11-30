'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
  FiAward, 
  FiUsers, 
  FiTrendingUp, 
  FiShare2, 
  FiSearch, 
  FiFilter, 
  FiRefreshCw,
  FiCheckCircle,
  FiClock,
  FiInfo
} from 'react-icons/fi';

export default function CampusAmbassadorAdminPage() {
  const { isDarkMode: dark } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'LEADERBOARD' | 'SUBMISSIONS'>('OVERVIEW');

  return (
    <div className={`min-h-screen p-6 md:p-10 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
              <FiAward size={28} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Campus Ambassador Program</h1>
              <p className={`text-sm mt-1 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                Monitor student ambassador engagement, referral performance, sponsorship leads, and social publicity.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['OVERVIEW', 'LEADERBOARD', 'SUBMISSIONS'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === tab
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                    : dark
                    ? 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                {tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`p-5 rounded-2xl border ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-center justify-between text-gray-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Ambassadors</span>
              <FiUsers size={18} className="text-blue-500" />
            </div>
            <div className="text-2xl font-black">--</div>
            <p className="text-[11px] text-gray-400 mt-1">Registered student representatives</p>
          </div>

          <div className={`p-5 rounded-2xl border ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-center justify-between text-gray-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Colleges Reached</span>
              <FiTrendingUp size={18} className="text-emerald-500" />
            </div>
            <div className="text-2xl font-black">--</div>
            <p className="text-[11px] text-gray-400 mt-1">Partner campuses across India</p>
          </div>

          <div className={`p-5 rounded-2xl border ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-center justify-between text-gray-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Publicity Posts</span>
              <FiShare2 size={18} className="text-purple-500" />
            </div>
            <div className="text-2xl font-black">--</div>
            <p className="text-[11px] text-gray-400 mt-1">Social media submissions</p>
          </div>

          <div className={`p-5 rounded-2xl border ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-center justify-between text-gray-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending Reviews</span>
              <FiClock size={18} className="text-amber-500" />
            </div>
            <div className="text-2xl font-black">--</div>
            <p className="text-[11px] text-gray-400 mt-1">Tasks waiting for admin approval</p>
          </div>
        </div>

        {/* Content Section */}
        <div className={`p-8 rounded-2xl border text-center ${dark ? 'bg-gray-800/60 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <FiAward size={24} />
            </div>
            <h3 className="text-lg font-bold">Campus Ambassador Portal Synchronized</h3>
            <p className={`text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
              Ambassador registrations and offline publicity task verification are active via the Campus Ambassador microservice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
