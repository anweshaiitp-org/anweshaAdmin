"use client";

import { useAuth } from "@/context/AuthContext";
import { FiLock } from "react-icons/fi";

/** For someone who is signed in with a participant account. Staff see refusals on the page itself. */
export default function NoStaffAccount() {
  const { user, logout } = useAuth();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"><FiLock size={20} /></span>
      <h1 className="mt-4 text-xl font-semibold tracking-tight">This account cannot use the admin portal</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-2">
        {user?.email ? <>You are signed in as <span className="font-medium text-ink">{user.email}</span>. </> : null}
        Sign in with a staff account, or ask a Super Admin for access.
      </p>
      <button type="button" onClick={() => void logout()} className="mt-6 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:brightness-110">
        Sign in with another account
      </button>
    </main>
  );
}
