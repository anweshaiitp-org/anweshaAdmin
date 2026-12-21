'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import {
  FiArrowLeft,
  FiUserCheck,
  FiSearch,
  FiCheck,
  FiShield,
  FiLock,
  FiPlus,
  FiMinus,
  FiRefreshCw,
  FiAlertCircle,
  FiUser,
  FiMail,
  FiHash
} from 'react-icons/fi';

export default function UserPermissionsOverridePage() {
  const { isDarkMode: dark, user, isLoading } = useAuth();
  const router = useRouter();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [allPermissions, setAllPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [matchingUsers, setMatchingUsers] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Selected User State
  const [selectedUser, setSelectedUser] = useState<{
    user_id: string;
    name?: string;
    email?: string;
    anwesha_id?: string;
    role: string;
    role_permissions: string[];
    custom_permissions: string[];
    denied_permissions: string[];
    effective_permissions: string[];
  } | null>(null);

  const [editCustom, setEditCustom] = useState<string[]>([]);
  const [editDenied, setEditDenied] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isLoading && user && !isSuperAdmin) {
      router.replace('/unauthorised?permission=roles:manage');
    }
  }, [isLoading, user, isSuperAdmin, router]);

  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        const res = await fetch('/api/admin/permissions');
        if (res.ok) {
          const data = await res.json();
          setAllPermissions(data.data || []);
        }
      } catch (err: any) {
        toast.error('Failed to load permissions catalogue');
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, []);

  const permissionCategories = useMemo(() => {
    const cats: Record<string, string[]> = {
      'User Management': [],
      'Events': [],
      'Forms': [],
      'Accommodation': [],
      'Payments': [],
      'Registrations & Gate': [],
      'Broadcast': [],
      'Campus Ambassador': [],
      'Social Icon': [],
      'Roles & System': []
    };

    allPermissions.forEach((p) => {
      if (p === '*') {
        cats['Roles & System'].unshift(p);
      } else if (p.startsWith('users:')) {
        cats['User Management'].push(p);
      } else if (p.startsWith('events:')) {
        cats['Events'].push(p);
      } else if (p.startsWith('forms:')) {
        cats['Forms'].push(p);
      } else if (p.startsWith('accommodation:')) {
        cats['Accommodation'].push(p);
      } else if (p.startsWith('payments:')) {
        cats['Payments'].push(p);
      } else if (p.startsWith('registration:') || p.startsWith('gate:') || p.startsWith('scanner:')) {
        cats['Registrations & Gate'].push(p);
      } else if (p.startsWith('broadcast:')) {
        cats['Broadcast'].push(p);
      } else if (p.startsWith('ca:')) {
        cats['Campus Ambassador'].push(p);
      } else if (p.startsWith('si:')) {
        cats['Social Icon'].push(p);
      } else {
        cats['Roles & System'].push(p);
      }
    });

    return cats;
  }, [allPermissions]);

  // Live Effective calculation
  const calculatedEffective = useMemo(() => {
    if (!selectedUser) return [];
    if (selectedUser.role === 'SUPER_ADMIN') return ['*'];

    const baseSet = new Set(selectedUser.role_permissions || []);
    editCustom.forEach((p) => baseSet.add(p));
    editDenied.forEach((p) => baseSet.delete(p));
    return Array.from(baseSet);
  }, [selectedUser, editCustom, editDenied]);

  // Search User Handler
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setMatchingUsers([]);
    try {
      // 1. Try search API (matches email, name, anwesha_id, phone)
      const searchRes = await fetch(`/api/admin/users/search?q=${encodeURIComponent(q)}`);
      if (searchRes.ok) {
        const sData = await searchRes.json();
        const found = sData.users || [];
        if (found.length > 1) {
          setMatchingUsers(found);
          setIsSearching(false);
          return;
        } else if (found.length === 1) {
          await loadUserPermissions(found[0].user_id, found[0]);
          return;
        }
      }

      // 2. Direct lookup by ID or exact email
      await loadUserPermissions(q);
    } catch (err: any) {
      toast.error(err.message || 'User not found');
      setSelectedUser(null);
    } finally {
      setIsSearching(false);
    }
  };

  const loadUserPermissions = async (identifier: string, candidateUser?: any) => {
    setIsSearching(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(identifier)}/permissions`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to fetch user permissions');
      }

      setSelectedUser({
        ...data.data,
        name: data.data.name || candidateUser?.full_name || candidateUser?.name || '',
        email: data.data.email || candidateUser?.email_id || candidateUser?.email || '',
        anwesha_id: data.data.anwesha_id || candidateUser?.anwesha_id || ''
      });
      setEditCustom(data.data.custom_permissions || []);
      setEditDenied(data.data.denied_permissions || []);
      setMatchingUsers([]);
      toast.success(`Loaded permissions for ${data.data.name || data.data.email || identifier}`);
    } catch (err: any) {
      toast.error(err.message || `Failed to load user "${identifier}"`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveOverrides = async () => {
    if (!selectedUser) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(selectedUser.user_id)}/permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          custom_permissions: editCustom,
          denied_permissions: editDenied
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to save user permissions');
      }

      toast.success('User permission overrides saved successfully!');
      setSelectedUser({
        ...selectedUser,
        custom_permissions: editCustom,
        denied_permissions: editDenied,
        effective_permissions: data.data?.effective_permissions || calculatedEffective
      });
    } catch (err: any) {
      toast.error(err.message || 'Error saving permissions');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefaults = () => {
    if (!selectedUser) return;
    setEditCustom([]);
    setEditDenied([]);
    toast.success('Reset overrides to base role defaults (click Save to persist)');
  };

  const handleSelectCategory = (categoryPerms: string[]) => {
    const allGranted = categoryPerms.length > 0 && categoryPerms.every((p) => editCustom.includes(p));
    if (allGranted) {
      // Deselect Category: remove all from editCustom
      setEditCustom(editCustom.filter((p) => !categoryPerms.includes(p)));
    } else {
      // Select Category: add all to editCustom, clear from editDenied
      setEditCustom(Array.from(new Set([...editCustom, ...categoryPerms])));
      setEditDenied(editDenied.filter((p) => !categoryPerms.includes(p)));
    }
  };

  const handleDenyCategory = (categoryPerms: string[]) => {
    const allDenied = categoryPerms.length > 0 && categoryPerms.every((p) => editDenied.includes(p));
    if (allDenied) {
      // Un-deny Category: remove all from editDenied
      setEditDenied(editDenied.filter((p) => !categoryPerms.includes(p)));
    } else {
      // Deny Category: add all to editDenied, clear from editCustom
      setEditDenied(Array.from(new Set([...editDenied, ...categoryPerms])));
      setEditCustom(editCustom.filter((p) => !categoryPerms.includes(p)));
    }
  };

  const handleResetCategory = (categoryPerms: string[]) => {
    // Clear both custom and denied for this category
    setEditCustom(editCustom.filter((p) => !categoryPerms.includes(p)));
    setEditDenied(editDenied.filter((p) => !categoryPerms.includes(p)));
  };

  if (!isLoading && user && !isSuperAdmin) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <FiLock size={24} />
          </div>
          <h2 className="text-xl font-bold">Access Restricted</h2>
          <p className="text-sm text-gray-400">Only Super Administrators have access to Role Management.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 md:p-10 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <Toaster position="top-right" />

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div>
          <Link
            href="/admin/roles"
            className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors mb-2"
          >
            <FiArrowLeft size={14} />
            <span>Back to Roles & Permissions</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600/10 text-blue-600 rounded-2xl">
              <FiUserCheck size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">User Permission Overrides</h1>
              <p className={`text-xs mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                Lookup any user by Email, Full Name, or User ID to inspect their permissions, grant custom privileges, or revoke access.
              </p>
            </div>
          </div>
        </div>

        {/* Search Card */}
        <div className={`p-6 rounded-2xl border shadow-sm space-y-4 ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'}`}>
          <form onSubmit={handleSearch} className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400">
              Lookup User (by Email, Full Name, Anwesha ID, or User ID)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <FiSearch className="absolute left-3.5 top-3.5 text-gray-400" size={16} />
                <input
                  type="text"
                  required
                  placeholder="e.g. rahul@example.com, Rahul Sharma, ANW1234, or USR-12345..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm border outline-none transition-all ${
                    dark ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500' : 'bg-white border-gray-300 text-gray-900 focus:border-blue-600'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 shrink-0 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                {isSearching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <FiSearch size={16} />
                    <span>Lookup User</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Multiple Matching Candidates */}
          {matchingUsers.length > 1 && (
            <div className="space-y-2.5 pt-2 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs font-semibold text-blue-500">
                Found {matchingUsers.length} matching users. Please select one:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {matchingUsers.map((u) => (
                  <div
                    key={u.user_id}
                    onClick={() => loadUserPermissions(u.user_id, u)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      dark
                        ? 'bg-gray-700/50 border-gray-700 hover:border-blue-500 hover:bg-gray-700'
                        : 'bg-gray-50 border-gray-200 hover:border-blue-500 hover:bg-blue-50/50'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm">{u.full_name || u.name || 'User'}</div>
                      <div className="text-xs text-gray-400">
                        {u.email_id || u.email || 'No email'}
                      </div>
                      <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                        {u.anwesha_id ? `${u.anwesha_id} • ` : ''}ID: {u.user_id}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500">
                        {u.role || 'USER'}
                      </span>
                      <span className="text-xs text-blue-600 font-semibold">Select →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Selected User Details & Permissions Editor */}
        {selectedUser ? (
          <div className="space-y-6">
            {/* User Profile Card */}
            <div className={`p-6 rounded-2xl border shadow-sm ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center text-xl font-black">
                    {(selectedUser.name || selectedUser.email || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">{selectedUser.name || 'User Profile'}</h2>
                    <p className={`text-xs ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {selectedUser.email || 'No Email'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono text-gray-400">
                      {selectedUser.anwesha_id && <span>{selectedUser.anwesha_id} •</span>}
                      <span>User ID: {selectedUser.user_id}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">Base Role:</span>
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      {selectedUser.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Effective access: <span className="font-semibold text-emerald-500">{calculatedEffective.includes('*') ? 'Full System Access (*)' : `${calculatedEffective.length} actions`}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Overrides Configuration Card */}
            <div className={`p-6 rounded-2xl border shadow-sm space-y-6 ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 border-gray-200 dark:border-gray-700">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                    Fine-Grained Permission Overrides
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Grant extra permissions beyond <span className="font-semibold text-blue-500">{selectedUser.role}</span> or explicitly deny actions.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetToDefaults}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-all cursor-pointer"
                  >
                    Reset Overrides
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveOverrides}
                    className="px-5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    {isSaving ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <FiCheck size={14} />
                        <span>Save Overrides</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Overrides Table / Grid */}
              <div className="space-y-6">
                {Object.entries(permissionCategories).map(([category, perms]) => {
                  const allGranted = perms.length > 0 && perms.every((p) => editCustom.includes(p));
                  const allDenied = perms.length > 0 && perms.every((p) => editDenied.includes(p));
                  const someCustom = perms.some((p) => editCustom.includes(p));
                  const someDenied = perms.some((p) => editDenied.includes(p));

                  return (
                    <div key={category} className="space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                          <span>{category}</span>
                          <span className="text-[10px] text-gray-400 font-normal">({perms.length})</span>
                        </h4>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectCategory(perms)}
                            className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 cursor-pointer transition-colors"
                            title={allGranted ? "Deselect this entire category" : "Select (grant) all permissions in this category"}
                          >
                            {allGranted ? 'Deselect Category' : 'Select Category'}
                          </button>
                          <span className="text-gray-300 dark:text-gray-600 text-xs">•</span>
                          <button
                            type="button"
                            onClick={() => handleDenyCategory(perms)}
                            className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 dark:text-rose-400 cursor-pointer transition-colors"
                            title={allDenied ? "Remove explicit denial for this category" : "Explicitly deny all permissions in this category"}
                          >
                            {allDenied ? 'Un-deny Category' : 'Deny Category'}
                          </button>
                          {(someCustom || someDenied) && (
                            <>
                              <span className="text-gray-300 dark:text-gray-600 text-xs">•</span>
                              <button
                                type="button"
                                onClick={() => handleResetCategory(perms)}
                                className="text-[11px] font-semibold text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer transition-colors"
                                title="Reset all overrides in this category to user's role defaults"
                              >
                                Reset
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {perms.map((perm) => {
                        const isInherited = selectedUser.role === 'SUPER_ADMIN' || (selectedUser.role_permissions || []).includes(perm) || (selectedUser.role_permissions || []).includes('*');
                        const isCustom = editCustom.includes(perm);
                        const isDenied = editDenied.includes(perm);
                        const isEffective = calculatedEffective.includes('*') || (calculatedEffective.includes(perm) && !isDenied);

                        return (
                          <div
                            key={perm}
                            className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
                              isDenied
                                ? 'bg-rose-500/10 border-rose-500/40 text-rose-500'
                                : isCustom
                                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
                                : isInherited
                                ? dark
                                  ? 'bg-blue-900/10 border-blue-900/40 text-blue-300'
                                  : 'bg-blue-50/50 border-blue-200 text-blue-700'
                                : dark
                                ? 'bg-gray-700/30 border-gray-700/60 text-gray-400'
                                : 'bg-gray-50 border-gray-200 text-gray-600'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-mono text-xs font-semibold break-all">{perm}</span>
                              {isDenied ? (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500 text-white shrink-0">DENIED</span>
                              ) : isCustom ? (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-white shrink-0">CUSTOM</span>
                              ) : isInherited ? (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-500 shrink-0">ROLE</span>
                              ) : null}
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-black/5 dark:border-white/5">
                              {/* Grant Custom Toggle */}
                              <button
                                type="button"
                                title="Grant Custom Permission"
                                onClick={() => {
                                  if (isCustom) {
                                    setEditCustom(editCustom.filter((p) => p !== perm));
                                  } else {
                                    setEditCustom([...editCustom, perm]);
                                    setEditDenied(editDenied.filter((p) => p !== perm));
                                  }
                                }}
                                className={`px-2 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                  isCustom
                                    ? 'bg-emerald-600 text-white'
                                    : dark
                                    ? 'bg-gray-800 hover:bg-emerald-950/60 text-gray-400 hover:text-emerald-400'
                                    : 'bg-white hover:bg-emerald-50 text-gray-600 hover:text-emerald-700 border border-gray-200'
                                }`}
                              >
                                + Grant
                              </button>

                              {/* Deny Permission Toggle */}
                              <button
                                type="button"
                                title="Explicitly Deny Permission"
                                onClick={() => {
                                  if (isDenied) {
                                    setEditDenied(editDenied.filter((p) => p !== perm));
                                  } else {
                                    setEditDenied([...editDenied, perm]);
                                    setEditCustom(editCustom.filter((p) => p !== perm));
                                  }
                                }}
                                className={`px-2 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                  isDenied
                                    ? 'bg-rose-600 text-white'
                                    : dark
                                    ? 'bg-gray-800 hover:bg-rose-950/60 text-gray-400 hover:text-rose-400'
                                    : 'bg-white hover:bg-rose-50 text-gray-600 hover:text-rose-700 border border-gray-200'
                                }`}
                              >
                                - Deny
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              </div>

              {/* Bottom Save Bar */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                <span className="text-xs text-gray-400">
                  {editCustom.length} custom granted • {editDenied.length} explicitly denied
                </span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveOverrides}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer transition-all"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Overrides...</span>
                    </>
                  ) : (
                    <>
                      <FiCheck size={16} />
                      <span>Save Permission Overrides</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          !isSearching && (
            <div className={`p-12 rounded-2xl border text-center ${dark ? 'bg-gray-800/40 border-gray-800' : 'bg-white border-gray-200 shadow-sm'}`}>
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center mb-3">
                <FiUserCheck size={24} />
              </div>
              <h3 className="font-bold text-base">Search for a user to manage overrides</h3>
              <p className={`text-xs mt-1 max-w-sm mx-auto ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                Enter an Email address, Full Name, or User ID in the search box above to view their role permissions and configure custom access.
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
