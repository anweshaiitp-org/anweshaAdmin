'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import {
  FiKey,
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiShield,
  FiLock,
  FiTrash2,
  FiEdit3,
  FiUserCheck
} from 'react-icons/fi';

interface RoleRecord {
  id: string;
  role_id?: string;
  name: string;
  description: string;
  permissions: string[];
  is_system?: boolean;
  created_at?: string;
  updated_at?: string;
}

export default function RolesManagementPage() {
  const { isDarkMode: dark, user, isLoading } = useAuth();
  const router = useRouter();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');

  useEffect(() => {
    if (!isLoading && user && !isSuperAdmin) {
      router.replace('/unauthorised?permission=roles:manage');
    }
  }, [isLoading, user, isSuperAdmin, router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/roles');
      if (res.ok) {
        const rData = await res.json();
        const rawList = rData.data || [];
        const normalizedList: RoleRecord[] = rawList.map((r: any) => {
          const rId = r.role_id || r.id || '';
          return {
            ...r,
            id: rId,
            role_id: rId,
          };
        });
        setRoles(normalizedList);
      } else {
        toast.error('Failed to load roles');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error fetching roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      const roleIdStr = r.role_id || r.id || '';
      const matchSearch =
        (r.name && r.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        roleIdStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchSearch) return false;
      if (filterType === 'SYSTEM') return Boolean(r.is_system);
      if (filterType === 'CUSTOM') return !r.is_system;
      return true;
    });
  }, [roles, searchQuery, filterType]);

  const handleDeleteRole = async (roleId: string, isSystem?: boolean) => {
    if (isSystem) {
      toast.error('System roles cannot be deleted');
      return;
    }

    if (!confirm(`Are you sure you want to delete role "${roleId}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/roles/${encodeURIComponent(roleId)}`, {
        method: 'DELETE'
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Failed to delete role');
      }

      toast.success('Role deleted successfully');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Error deleting role');
    }
  };

  if (!isLoading && user && !isSuperAdmin) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <FiLock size={24} />
          </div>
          <h2 className="text-xl font-bold">Access Restricted</h2>
          <p className="text-sm text-gray-400">Only Super Administrators have permission to manage roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 md:p-10 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <Toaster position="top-right" />

      {/* Header Section */}
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 border-gray-200 dark:border-gray-800">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600/10 text-blue-600 rounded-2xl">
                <FiShield size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Roles & Permissions</h1>
                <p className={`text-sm mt-1 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Manage system and custom roles, configure permission assignments, and manage person-specific overrides.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/roles/users"
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                dark
                  ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200'
                  : 'bg-white border-gray-300 hover:bg-gray-100 text-gray-700 shadow-sm'
              }`}
            >
              <FiUserCheck size={16} />
              <span>User Overrides</span>
            </Link>

            <Link
              href="/admin/roles/create"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <FiPlus size={16} />
              <span>Create Role</span>
            </Link>
          </div>
        </div>

        {/* Filters and Stats */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <FiSearch className="absolute left-3.5 top-3 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search roles by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm border outline-none transition-all ${
                dark
                  ? 'bg-gray-800 border-gray-700 text-gray-100 focus:border-blue-500'
                  : 'bg-white border-gray-300 text-gray-900 focus:border-blue-600'
              }`}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {(['ALL', 'SYSTEM', 'CUSTOM'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterType === type
                    ? 'bg-blue-600 text-white'
                    : dark
                    ? 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                {type === 'ALL' ? 'All Roles' : type === 'SYSTEM' ? 'System Roles' : 'Custom Roles'}
              </button>
            ))}

            <button
              onClick={loadData}
              title="Refresh"
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                dark ? 'border-gray-700 text-gray-400 hover:bg-gray-800' : 'border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <FiRefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Roles Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className={`text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>Loading roles...</p>
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className={`text-center py-16 rounded-2xl border ${dark ? 'border-gray-800 bg-gray-800/40' : 'border-gray-200 bg-white'}`}>
            <FiShield size={40} className="mx-auto text-gray-400 mb-3" />
            <h3 className="font-semibold text-lg">No roles found</h3>
            <p className={`text-sm mt-1 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
              Try adjusting your search filter or create a new role.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRoles.map((role) => {
              const roleIdentifier = role.role_id || role.id;
              const hasWildcard = role.permissions.includes('*');

              return (
                <div
                  key={roleIdentifier}
                  className={`flex flex-col justify-between p-6 rounded-2xl border shadow-sm transition-all hover:shadow-md ${
                    dark ? 'bg-gray-800/80 border-gray-700/80 hover:border-gray-600' : 'bg-white border-gray-200 hover:border-blue-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{role.name}</h3>
                          {role.is_system && (
                            <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                              <FiLock size={10} /> SYSTEM
                            </span>
                          )}
                        </div>
                        <p className={`text-xs font-mono mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{roleIdentifier}</p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                        <FiKey size={18} />
                      </div>
                    </div>

                    <p className={`text-sm mb-4 line-clamp-2 ${dark ? 'text-gray-300' : 'text-gray-600'}`}>
                      {role.description || 'No description provided.'}
                    </p>

                    <div className="space-y-2 mb-6">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-gray-500">Permissions</span>
                        <span className="font-mono font-semibold text-blue-500">
                          {hasWildcard ? 'Full Access (*)' : `${role.permissions.length} actions`}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {hasWildcard ? (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20">
                            * (Super Admin Full Access)
                          </span>
                        ) : role.permissions.length === 0 ? (
                          <span className="text-[11px] text-gray-400 italic">No permissions assigned</span>
                        ) : (
                          role.permissions.slice(0, 6).map((perm) => (
                            <span
                              key={perm}
                              className={`text-[11px] font-mono px-2 py-0.5 rounded-md ${
                                dark ? 'bg-gray-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {perm}
                            </span>
                          ))
                        )}
                        {!hasWildcard && role.permissions.length > 6 && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 font-semibold">
                            +{role.permissions.length - 6} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700/60 mt-auto">
                    <Link
                      href={`/admin/roles/${encodeURIComponent(roleIdentifier)}/edit`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 py-1.5 px-3 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all cursor-pointer"
                    >
                      <FiEdit3 size={14} />
                      <span>Configure Permissions</span>
                    </Link>

                    {!role.is_system && (
                      <button
                        onClick={() => handleDeleteRole(roleIdentifier, role.is_system)}
                        className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-all cursor-pointer"
                        title="Delete Role"
                      >
                        <FiTrash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
