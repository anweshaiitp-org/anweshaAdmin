import React from 'react';
import Link from 'next/link';
import { FiRefreshCw } from 'react-icons/fi';

interface FestPageHeaderProps {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  links?: { href: string; label: string; icon: React.ElementType }[];
  actions?: React.ReactNode;
}

export default function FestPageHeader({ icon: Icon, title, subtitle, refreshing, onRefresh, links = [], actions }: FestPageHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-violet-600 to-indigo-700 p-6 rounded-3xl text-white shadow-xl shadow-violet-600/20">
      <div className="flex items-center gap-3 min-w-0">
        <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl shrink-0">
          <Icon size={28} className="text-violet-100" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">{title}</h1>
          <p className="text-sm text-violet-100 mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {links.map(({ href, label, icon: LinkIcon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/20 backdrop-blur-md transition-colors"
          >
            <LinkIcon size={16} /> {label}
          </Link>
        ))}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-violet-700 hover:bg-violet-50 shadow-md transition-colors cursor-pointer disabled:opacity-70"
          >
            <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}
