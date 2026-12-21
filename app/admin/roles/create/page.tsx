'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import {
  FiPlus,
  FiArrowLeft,
  FiShield,
  FiCheck,
  FiLock,
  FiKey
} from 'react-icons/fi';

export default function CreateRolePage() {
  const { isDarkMode: dark, user, isLoading } = useAuth();
  const router = useRouter();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [allPermissions, setAllPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    description: '',
    permissions: [] as string[]
  });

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
        } else {
          toast.error('Failed to load permissions list');
        }
      } catch (err: any) {
        toast.error(err.message || 'Error fetching permissions');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.id.trim() || !formData.name.trim()) {
      toast.error('Role ID and Name are required');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role_id: formData.id.trim().toUpperCase().replace(/\s+/g, '_'),
          name: formData.name.trim(),
          description: formData.description.trim(),
          permissions: formData.permissions
        })
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Failed to create role');
      }

      toast.success('Role created successfully!');
      setTimeout(() => {
        router.push('/admin/roles');
      }, 700);
    } catch (err: any) {
      toast.error(err.message || 'Error creating role');
      setIsSubmitting(false);
    }
  };

  const toggleCategory = (categoryPerms: string[]) => {
    const allSelected = categoryPerms.every((p) => formData.permissions.includes(p));
    if (allSelected) {
      setFormData({
        ...formData,
        permissions: formData.permissions.filter((p) => !categoryPerms.includes(p))
      });
    } else {
      const combined = Array.from(new Set([...formData.permissions, ...categoryPerms]));
      setFormData({
        ...formData,
        permissions: combined
      });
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
          <p className="text-sm text-gray-400">Only Super Administrators have access to Role Management.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 md:p-10 ${dark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <Toaster position="top-right" />

      <div className="max-w-4xl mx-auto space-y-6">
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
              <FiPlus size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight">Create New Role</h1>
              <p className={`text-xs mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
                Define a custom role with a unique identifier and assign granular access permissions.
              </p>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card: Basic Details */}
          <div className={`p-6 rounded-2xl border shadow-sm space-y-4 ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'}`}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Role Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-gray-500">
                  Role Code / ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FINANCE_ADMIN"
                  value={formData.id}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      id: e.target.value.toUpperCase().replace(/\s+/g, '_')
                    })
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm border font-mono outline-none ${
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
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                    dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-500">Description</label>
              <textarea
                rows={3}
                placeholder="Explain the scope and responsibilities of this role..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                  dark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                }`}
              />
            </div>
          </div>

          {/* Card: Permissions Selection */}
          <div className={`p-6 rounded-2xl border shadow-sm space-y-5 ${dark ? 'bg-gray-800/80 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4 border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400">Permissions Matrix</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Selected: <span className="font-mono font-bold text-blue-500">{formData.permissions.length}</span> of {allPermissions.length} permissions
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, permissions: [...allPermissions] })}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-blue-200 dark:border-blue-800 transition-all cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, permissions: [] })}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-all cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-gray-400">Loading permissions catalogue...</div>
            ) : (
              <div className="space-y-6">
                {Object.entries(permissionCategories).map(([category, perms]) => {
                  const allCatSelected = perms.length > 0 && perms.every((p) => formData.permissions.includes(p));
                  return (
                    <div key={category} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                          <span>{category}</span>
                          <span className="text-[10px] text-gray-400 font-normal">({perms.length})</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => toggleCategory(perms)}
                          className="text-[11px] font-semibold text-gray-400 hover:text-blue-500 transition-colors"
                        >
                          {allCatSelected ? 'Deselect Category' : 'Select Category'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {perms.map((perm) => {
                          const isSelected = formData.permissions.includes(perm);
                          return (
                            <label
                              key={perm}
                              className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-mono cursor-pointer border transition-all ${
                                isSelected
                                  ? 'bg-blue-500/10 border-blue-500 text-blue-600 font-semibold shadow-xs'
                                  : dark
                                  ? 'bg-gray-700/40 border-gray-700/80 text-gray-300 hover:bg-gray-700'
                                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  const updated = e.target.checked
                                    ? [...formData.permissions, perm]
                                    : formData.permissions.filter((p) => p !== perm);
                                  setFormData({ ...formData, permissions: updated });
                                }}
                                className="rounded text-blue-600 focus:ring-blue-500"
                              />
                              <span className="truncate">{perm}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/admin/roles"
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                dark ? 'border-gray-700 hover:bg-gray-800 text-gray-300' : 'border-gray-300 hover:bg-gray-100 text-gray-700'
              }`}
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Creating Role...</span>
                </>
              ) : (
                <>
                  <FiCheck size={16} />
                  <span>Create Role</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
