'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowRight, FiRefreshCw, FiSearch, FiUser } from 'react-icons/fi';
import type { User } from '@/types/users';
import { searchAdminUsers } from '@/lib/userService';
import { errorMessage } from '@/lib/festFormat';
import { festCard, festGhostButton, festInput, festMuted, festPrimaryButton } from '../styles';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface UserSearchPanelProps {
  dark: boolean;
  selectedUserId: string | null;
  onSelect: (userId: string) => void;
}

export default function UserSearchPanel({ dark, selectedUserId, onSelect }: UserSearchPanelProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[] | null>(null);
  const [nextKey, setNextKey] = useState<string | undefined>();
  const [searching, setSearching] = useState(false);
  const [lastQuery, setLastQuery] = useState('');

  const runSearch = async (term: string, lastKey?: string) => {
    setSearching(true);
    try {
      const res = await searchAdminUsers({ q: term, limit: 20, lastKey });
      setResults((current) => (lastKey && current ? [...current, ...res.users] : res.users));
      setNextKey(res.pagination?.nextLastKey || undefined);
      setLastQuery(term);
    } catch (error) {
      toast.error(errorMessage(error, 'User search failed'));
    } finally {
      setSearching(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    if (UUID_PATTERN.test(term)) {
      setResults(null);
      onSelect(term);
      return;
    }
    void runSearch(term);
  };

  return (
    <section className={`p-5 space-y-4 ${festCard(dark)}`}>
      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Anwesha ID, email, name, phone or user ID"
            className={festInput(dark, { icon: true })}
          />
        </div>
        <button type="submit" disabled={searching || !query.trim()} className={festPrimaryButton}>
          {searching ? <FiRefreshCw className="animate-spin" size={16} /> : <FiSearch size={16} />}
          Look up
        </button>
      </form>
      <p className={`text-[11px] ${festMuted(dark)}`}>Paste a user ID to open it directly, or search by Anwesha ID, email, name or phone and pick the person.</p>

      {results && (
        <div className="space-y-2">
          {results.length === 0 ? (
            <p className={`text-sm py-4 text-center ${festMuted(dark)}`}>No users found for “{lastQuery}”.</p>
          ) : (
            <ul className={`divide-y rounded-xl border overflow-hidden ${dark ? 'divide-gray-700/60 border-gray-700/60' : 'divide-gray-200 border-gray-200'}`}>
              {results.map((user) => {
                const active = selectedUserId === user.id;
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(user.id)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                        active ? 'bg-violet-500/10' : dark ? 'hover:bg-gray-700/40' : 'hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="p-2 rounded-full bg-violet-500/10 text-violet-500 shrink-0">
                          <FiUser size={14} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold truncate">{user.full_name}</span>
                          <span className={`block text-xs truncate ${festMuted(dark)}`}>
                            <span className="font-mono text-violet-500">{user.anwesha_id || 'No Anwesha ID'}</span> · {user.email_id}
                          </span>
                        </span>
                      </span>
                      <FiArrowRight size={16} className={active ? 'text-violet-500' : 'text-gray-400'} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {nextKey && (
            <div className="flex justify-center">
              <button type="button" disabled={searching} onClick={() => void runSearch(lastQuery, nextKey)} className={festGhostButton(dark)}>
                {searching && <FiRefreshCw className="animate-spin" size={14} />} Search further
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
