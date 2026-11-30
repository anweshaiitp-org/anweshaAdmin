'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import {
  FiKey,
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiCheckCircle,
  FiShield,
  FiLock,
  FiTrash2,
  FiEdit3,
  FiX,
  FiCheck,
  FiUserCheck,
  FiAlertCircle,
  FiInfo
} from 'react-icons/fi';

interface RoleRecord {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  is_system?: boolean;
  created_at?: string;
  updated_at?: string;
}

export default function RolesManagementPage() {
  const { isDarkMode: dark } = useAuth();

  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [allPermissions, setAllPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');

  // Modal States
  const [editRole, setEditRole] = useState<RoleRecord | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // User Overrides Modal
  const [isUserOverrideOpen, setIsUserOverrideOpen] = useState(false);
  const [lookupUserId, setLookupUserId] = useState('');
  const [matchingUsers, setMatchingUsers] = useState<any[]>([]);
  const [userEffectiveData, setUserEffectiveData] = useState<{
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
  const [isUserLookupLoading, setIsUserLookupLoading] = useState(false);
  const [userEditCustom, setUserEditCustom] = useState<string[]>([]);
  const [userEditDenied, setUserEditDenied] = useState<string[]>([]);

  // Create Form State
  const [createRoleData, setCreateRoleData] = useState({
    id: '',
    name: '',
    description: '',
    permissions: [] as string[]
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        fetch('/api/admin/roles'),
        fetch('/api/admin/permissions')
      ]);

      if (rolesRes.ok) {
        const rData = await rolesRes.json();
        setRoles(rData.data || []);
      } else {
        toast.error('Failed to load roles');
      }

      if (permsRes.ok) {
        const pData = await permsRes.json();
        setAllPermissions(pData.data || []);
      }
    } catch (err: any) {
      toast.error(err.message || 'Error fetching data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Categorize permissions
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
      } else {
        cats['Roles & System'].push(p);
      }
    });

    return cats;
  }, [allPermissions]);

  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchSearch) return false;
      if (filterType === 'SYSTEM') return Boolean(r.is_system);
      if (filterType === 'CUSTOM') return !r.is_system;
      return true;
    });
  }, [roles, searchQuery, filterType]);

  // Create Role Handler
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createRoleData.id.trim() || !createRoleData.name.trim()) {
      toast.error('Role ID and Name are required');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: createRoleData.id.trim().toUpperCase().replace(/\s+/g, '_'),
          name: createRoleData.name.trim(),
          description: createRoleData.description.trim(),
          permissions: createRoleData.permissions
        })
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Failed to create role');
      }

      toast.success('Role created successfully');
      setIsCreateOpen(false);
      setCreateRoleData({ id: '', name: '', description: '', permissions: [] });
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Error creating role');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update Role Handler
  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRole) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/roles/${encodeURIComponent(editRole.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editRole.name.trim(),
          description: editRole.description.trim(),
          permissions: editRole.permissions
        })
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Failed to update role');
      }

      toast.success('Role updated successfully');
      setEditRole(null);
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Error updating role');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Role Handler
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

  // User Permissions Override Lookup (by Email, Name, or User ID)
  const handleLookupUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = lookupUserId.trim();
    if (!query) return;

    setIsUserLookupLoading(true);
    setMatchingUsers([]);
    try {
      // 1. If not clearly an exact UUID or ID, try user search API first (matches name, email, anwesha_id)
      const searchRes = await fetch(`/api/admin/users/search?q=${encodeURIComponent(query)}`);
      if (searchRes.ok) {
        const sData = await searchRes.json();
        const found = sData.users || [];
        if (found.length > 1) {
          setMatchingUsers(found);
          setIsUserLookupLoading(false);
          return;
        } else if (found.length === 1) {
          await loadUserPermissions(found[0].user_id, found[0]);
          return;
        }
      }

      // 2. Direct lookup by ID or exact email
      await loadUserPermissions(query);
    } catch (err: any) {
      toast.error(err.message || 'User not found');
      setUserEffectiveData(null);
    } finally {
      setIsUserLookupLoading(false);
    }
  };

  const loadUserPermissions = async (identifier: string, candidateUser?: any) => {
    setIsUserLookupLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(identifier)}/permissions`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to fetch user permissions');
      }

      setUserEffectiveData({
        ...data.data,
        name: data.data.name || candidateUser?.full_name || candidateUser?.name || '',
        email: data.data.email || candidateUser?.email_id || candidateUser?.email || '',
      });
      setUserEditCustom(data.data.custom_permissions || []);
      setUserEditDenied(data.data.denied_permissions || []);
      setMatchingUsers([]);
    } catch (err: any) {
      toast.error(err.message || `Failed to load permissions for "${identifier}"`);
    } finally {
      setIsUserLookupLoading(false);
    }
  };

  // Save User Permissions Override
  const handleSaveUserPermissions = async () => {
    if (!userEffectiveData) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userEffectiveData.user_id)}/permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          custom_permissions: userEditCustom,
          denied_permissions: userEditDenied
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to save user permissions');
      }

      toast.success('User specific permissions saved successfully');
      // Refresh lookup
      setUserEffectiveData(data.data);
    } catch (err: any) {
      toast.error(err.message || 'Error saving user permissions');
    } finally {
      setIsSubmitting(false);
    }
  };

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
                  Manage system and custom roles, grant or revoke granular permissions, and customize access per person.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsUserOverrideOpen(true)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                dark
                  ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-200'
                  : 'bg-white border-gray-300 hover:bg-gray-100 text-gray-700 shadow-sm'
              }`}
            >
              <FiUserCheck size={16} />
              <span>User Overrides</span>
            </button>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all"
            >
              <FiPlus size={16} />
              <span>Create Role</span>
            </button>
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
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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
              className={`p-2 rounded-lg border transition-all ${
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
            <p className={`text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>Loading roles and permissions...</p>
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
              const isSuperAdmin = role.id === 'SUPER_ADMIN';
              const hasWildcard = role.permissions.includes('*');

              return (
                <div
                  key={role.id}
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
                        <p className={`text-xs font-mono mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{role.id}</p>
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
                    <button
                      onClick={() => setEditRole({ ...role })}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 py-1.5 px-3 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all"
                    >
                      <FiEdit3 size={14} />
                      <span>Configure Permissions</span>
                    </button>

                    {!role.is_system && (
                      <button
                        onClick={() => handleDeleteRole(role.id, role.is_system)}
                        className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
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

      {/* Create Role Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div
            className={`w-full max-w-2xl rounded-2xl p-6 shadow-2xl my-8 max-h-[90vh] flex flex-col ${
              dark ? 'bg-gray-800 text-gray-100' : 'bg-white text-gray-900'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-600/10 text-blue-600 rounded-xl">
                  <FiPlus size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Create New Role</h2>
                  <p className="text-xs text-gray-400">Define a custom role and assign specific actions.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiX size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="flex-1 overflow-y-auto py-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">
                    Role ID / Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FINANCE_ADMIN"
                    value={createRoleData.id}
                    onChange={(e) =>
                      setCreateRoleData({
                        ...createRoleData,
                        id: e.target.value.toUpperCase().replace(/\s+/g, '_')
                      })
                    }
                    className={`w-full px-3 py-2 rounded-xl text-sm border font-mono outline-none ${
                      dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                    }`}
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Uppercase letters and underscores only.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">
                    Display Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Finance Administrator"
                    value={createRoleData.name}
                    onChange={(e) => setCreateRoleData({ ...createRoleData, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${
                      dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-gray-500">Description</label>
                <textarea
                  rows={2}
                  placeholder="Explain responsibilities or scope of this role..."
                  value={createRoleData.description}
                  onChange={(e) => setCreateRoleData({ ...createRoleData, description: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${
                    dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-gray-500">
                    Permissions ({createRoleData.permissions.length} selected)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (createRoleData.permissions.length === allPermissions.length) {
                        setCreateRoleData({ ...createRoleData, permissions: [] });
                      } else {
                        setCreateRoleData({ ...createRoleData, permissions: [...allPermissions] });
                      }
                    }}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {createRoleData.permissions.length === allPermissions.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="space-y-4 max-h-72 overflow-y-auto pr-2 border rounded-xl p-3 border-gray-200 dark:border-gray-700">
                  {Object.entries(permissionCategories).map(([category, perms]) => (
                    <div key={category} className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">{category}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {perms.map((perm) => {
                          const isSelected = createRoleData.permissions.includes(perm);
                          return (
                            <label
                              key={perm}
                              className={`flex items-center gap-2 p-2 rounded-lg text-xs font-mono cursor-pointer border transition-all ${
                                isSelected
                                  ? 'bg-blue-500/10 border-blue-500 text-blue-600 font-semibold'
                                  : dark
                                  ? 'bg-gray-700/40 border-gray-700 text-gray-300 hover:bg-gray-700'
                                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  const updated = e.target.checked
                                    ? [...createRoleData.permissions, perm]
                                    : createRoleData.permissions.filter((p) => p !== perm);
                                  setCreateRoleData({ ...createRoleData, permissions: updated });
                                }}
                                className="rounded text-blue-600 focus:ring-blue-500"
                              />
                              <span className="truncate">{perm}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
                    dark ? 'border-gray-700 hover:bg-gray-700 text-gray-300' : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role Modal */}
      {editRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div
            className={`w-full max-w-2xl rounded-2xl p-6 shadow-2xl my-8 max-h-[90vh] flex flex-col ${
              dark ? 'bg-gray-800 text-gray-100' : 'bg-white text-gray-900'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-600/10 text-blue-600 rounded-xl">
                  <FiEdit3 size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Configure Role: {editRole.name}</h2>
                  <p className="text-xs text-gray-400 font-mono">
                    ID: {editRole.id} {editRole.is_system && '• System Protected Role'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditRole(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiX size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateRole} className="flex-1 overflow-y-auto py-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">Display Name</label>
                  <input
                    type="text"
                    required
                    value={editRole.name}
                    onChange={(e) => setEditRole({ ...editRole, name: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${
                      dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-500">Role ID</label>
                  <input
                    type="text"
                    disabled
                    value={editRole.id}
                    className={`w-full px-3 py-2 rounded-xl text-sm border font-mono opacity-60 cursor-not-allowed ${
                      dark ? 'bg-gray-900 border-gray-700 text-gray-400' : 'bg-gray-100 border-gray-300 text-gray-500'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-gray-500">Description</label>
                <textarea
                  rows={2}
                  value={editRole.description || ''}
                  onChange={(e) => setEditRole({ ...editRole, description: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${
                    dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-gray-500">
                    Permissions ({editRole.permissions.length} active)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (editRole.permissions.length === allPermissions.length) {
                        setEditRole({ ...editRole, permissions: [] });
                      } else {
                        setEditRole({ ...editRole, permissions: [...allPermissions] });
                      }
                    }}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {editRole.permissions.length === allPermissions.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="space-y-4 max-h-72 overflow-y-auto pr-2 border rounded-xl p-3 border-gray-200 dark:border-gray-700">
                  {Object.entries(permissionCategories).map(([category, perms]) => (
                    <div key={category} className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">{category}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {perms.map((perm) => {
                          const isSelected = editRole.permissions.includes(perm);
                          return (
                            <label
                              key={perm}
                              className={`flex items-center gap-2 p-2 rounded-lg text-xs font-mono cursor-pointer border transition-all ${
                                isSelected
                                  ? 'bg-blue-500/10 border-blue-500 text-blue-600 font-semibold'
                                  : dark
                                  ? 'bg-gray-700/40 border-gray-700 text-gray-300 hover:bg-gray-700'
                                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  const updated = e.target.checked
                                    ? [...editRole.permissions, perm]
                                    : editRole.permissions.filter((p) => p !== perm);
                                  setEditRole({ ...editRole, permissions: updated });
                                }}
                                className="rounded text-blue-600 focus:ring-blue-500"
                              />
                              <span className="truncate">{perm}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setEditRole(null)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
                    dark ? 'border-gray-700 hover:bg-gray-700 text-gray-300' : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Overrides Modal */}
      {isUserOverrideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div
            className={`w-full max-w-2xl rounded-2xl p-6 shadow-2xl my-8 max-h-[90vh] flex flex-col ${
              dark ? 'bg-gray-800 text-gray-100' : 'bg-white text-gray-900'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-600/10 text-blue-600 rounded-xl">
                  <FiUserCheck size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Individual User Permission Overrides</h2>
                  <p className="text-xs text-gray-400">
                    Grant extra permissions beyond their role or explicitly revoke specific actions.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsUserOverrideOpen(false);
                  setUserEffectiveData(null);
                  setLookupUserId('');
                }}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5">
              {/* Search User Form */}
              <form onSubmit={handleLookupUser} className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-400">
                  Search by Email, Full Name, or User ID
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-3.5 top-3 text-gray-400" size={16} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. rahul@example.com, Rahul Sharma, or USR-12345..."
                      value={lookupUserId}
                      onChange={(e) => setLookupUserId(e.target.value)}
                      className={`w-full pl-10 pr-3.5 py-2 rounded-xl text-sm border outline-none ${
                        dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUserLookupLoading}
                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-50 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isUserLookupLoading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Searching...</span>
                      </>
                    ) : (
                      <>
                        <FiSearch size={14} />
                        <span>Find User</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Multiple Matching Users Selection */}
              {matchingUsers.length > 1 && (
                <div className="space-y-2 p-3 rounded-xl border border-blue-500/30 bg-blue-500/5">
                  <p className="text-xs font-semibold text-blue-500">
                    Found {matchingUsers.length} matching users. Select the user to configure:
                  </p>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {matchingUsers.map((u) => (
                      <div
                        key={u.user_id}
                        onClick={() => loadUserPermissions(u.user_id, u)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all ${
                          dark
                            ? 'bg-gray-800 border-gray-700 hover:border-blue-500 hover:bg-gray-700'
                            : 'bg-white border-gray-200 hover:border-blue-500 hover:bg-blue-50/50'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-xs">{u.full_name || u.name || 'User'}</div>
                          <div className="text-[11px] text-gray-400">
                            {u.email_id || u.email || 'No email'} • <span className="font-mono">{u.user_id}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500">
                            {u.role || 'USER'}
                          </span>
                          <span className="text-xs text-blue-600 font-semibold">Select →</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {userEffectiveData && (
                <div className="space-y-4 pt-2">
                  <div className={`p-4 rounded-xl border ${dark ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold">{userEffectiveData.name || 'User'}</div>
                        <div className="text-xs text-gray-400 font-mono mt-0.5">
                          {userEffectiveData.email && `${userEffectiveData.email} • `}
                          ID: {userEffectiveData.user_id}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">Base Role:</span>
                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20">
                          {userEffectiveData.role}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Custom Extra Permissions */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-emerald-500 uppercase tracking-wider">
                        + Custom Granted Permissions (Overrides Role)
                      </label>
                      <span className="text-xs text-gray-400">{userEditCustom.length} granted</span>
                    </div>
                    <div className="max-h-40 overflow-y-auto border rounded-xl p-2.5 border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {allPermissions.map((perm) => {
                        const isGranted = userEditCustom.includes(perm);
                        return (
                          <label
                            key={perm}
                            className={`flex items-center gap-2 p-1.5 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                              isGranted
                                ? 'bg-emerald-500/10 text-emerald-500 font-semibold'
                                : dark
                                ? 'text-gray-400 hover:bg-gray-700/50'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isGranted}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setUserEditCustom([...userEditCustom, perm]);
                                  setUserEditDenied(userEditDenied.filter((p) => p !== perm));
                                } else {
                                  setUserEditCustom(userEditCustom.filter((p) => p !== perm));
                                }
                              }}
                              className="rounded text-emerald-500 focus:ring-emerald-500"
                            />
                            <span className="truncate">{perm}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Denied Specific Permissions */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-rose-500 uppercase tracking-wider">
                        - Explicitly Denied Permissions (Revokes Role Access)
                      </label>
                      <span className="text-xs text-gray-400">{userEditDenied.length} denied</span>
                    </div>
                    <div className="max-h-40 overflow-y-auto border rounded-xl p-2.5 border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {allPermissions.map((perm) => {
                        const isDenied = userEditDenied.includes(perm);
                        return (
                          <label
                            key={perm}
                            className={`flex items-center gap-2 p-1.5 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                              isDenied
                                ? 'bg-rose-500/10 text-rose-500 font-semibold'
                                : dark
                                ? 'text-gray-400 hover:bg-gray-700/50'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isDenied}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setUserEditDenied([...userEditDenied, perm]);
                                  setUserEditCustom(userEditCustom.filter((p) => p !== perm));
                                } else {
                                  setUserEditDenied(userEditDenied.filter((p) => p !== perm));
                                }
                              }}
                              className="rounded text-rose-500 focus:ring-rose-500"
                            />
                            <span className="truncate">{perm}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Effective Summary */}
                  <div className="pt-2">
                    <span className="text-xs text-gray-400 block mb-1">
                      Calculated Effective Permissions: {userEffectiveData.effective_permissions.includes('*') ? 'All (*)' : `${userEffectiveData.effective_permissions.length} actions`}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <button
                      type="button"
                      onClick={() => setUserEffectiveData(null)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
                        dark ? 'border-gray-700 hover:bg-gray-700 text-gray-300' : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleSaveUserPermissions}
                      className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50"
                    >
                      {isSubmitting ? 'Saving...' : 'Save User Overrides'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
