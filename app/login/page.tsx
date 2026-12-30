"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FiArrowRight, FiEye, FiEyeOff, FiLoader } from "react-icons/fi";
import AnweshaLogo from "@/components/AnweshaLogo";
import Notices from "@/components/shell/Notices";
import { useAuth } from "@/context/AuthContext";
import { safeReturnPath } from "@/lib/safePath";

const field = "block h-12 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:opacity-60 sm:text-sm";

function LoginForm() {
  const params = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setProblem("Enter your email and your password.");
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      await login(email.trim(), password, safeReturnPath(params.get("callbackUrl"), "/admin"));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Sign-in failed. Try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-5">
      {problem && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">{problem}</p>
      )}
      <div>
        <label htmlFor="email" className="needed mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" aria-required type="email" autoComplete="username" autoFocus value={email} onChange={(event) => setEmail(event.target.value)} disabled={busy} className={field} />
      </div>
      <div>
        <label htmlFor="password" className="needed mb-1.5 block text-sm font-medium">Password</label>
        <div className="relative">
          <input id="password" aria-required type={visible ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} className={`${field} pr-11`} />
          <button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? "Hide password" : "Show password"} data-tip={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-3 hover:text-ink">
            {visible ? <FiEyeOff size={17} /> : <FiEye size={17} />}
          </button>
        </div>
      </div>
      <button type="submit" disabled={busy} className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_10px_24px_-10px_var(--accent)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60">
        {busy ? "Signing in" : "Sign in"}
        {busy ? <FiLoader className="animate-spin" size={16} aria-hidden /> : <FiArrowRight className="transition-transform group-hover:translate-x-0.5" size={16} aria-hidden />}
      </button>
    </form>
  );
}

/** The logo is white, so it always stands on the deep colour. On phones the form is a sheet from the bottom, else a card. */
export default function LoginPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-nav sm:items-center sm:justify-center sm:px-6 sm:py-12">
      <div aria-hidden className="motion-drift pointer-events-none absolute -left-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--b-500)_45%,transparent),color-mix(in_oklab,var(--b-500)_15%,transparent)_50%,transparent)]" />
      <div aria-hidden className="motion-drift pointer-events-none absolute -bottom-52 -right-32 h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--glow)_32%,transparent),color-mix(in_oklab,var(--glow)_10%,transparent)_50%,transparent)] [animation-direction:alternate-reverse]" />
      <div className="fixed inset-x-0 top-0 z-10"><Notices /></div>
      <AnweshaLogo aria-hidden className="pointer-events-none absolute -right-28 -top-20 h-[30rem] w-[30rem] text-white/[0.045] sm:-right-40 sm:-top-32 sm:h-[60rem] sm:w-[60rem]" />
      <div className="motion-fade relative flex flex-1 items-center justify-center px-8 py-12 sm:flex-none sm:p-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/anwesha-logo.svg" alt="Anwesha, IIT Patna" width={118} height={42} fetchPriority="high" className="h-auto w-64 max-w-full sm:w-72" />
      </div>
      <main className="motion-page relative w-full rounded-t-3xl bg-surface px-6 pb-10 pt-8 shadow-2xl sm:mt-10 sm:max-w-[26rem] sm:rounded-3xl sm:p-9 dark:border dark:border-line">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Admin sign in</h1>
        <Suspense fallback={<div className="skeleton mt-6 h-64" />}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
