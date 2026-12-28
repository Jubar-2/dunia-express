"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAuthStore } from "@/stores/admin-auth.store";
import DuniaLogo from "@/assets/logo/DuniaLogo.png";

function getPostLoginPath(): string {
  const requestedPath = new URLSearchParams(window.location.search).get("next");
  if (
    requestedPath?.startsWith("/") &&
    !requestedPath.startsWith("//") &&
    !requestedPath.startsWith("/admin/login")
  ) {
    return requestedPath;
  }
  return "/admin";
}

export default function LoginPage() {
  const router = useRouter();
  const checkAuth = useAdminAuthStore((state) => state.checkAuth);
  const login = useAdminAuthStore((state) => state.login);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [checkingSession, setCheckingSession] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void checkAuth(controller.signal)
      .then((authenticated) => {
        if (active && authenticated) {
          router.replace("/admin");
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [checkAuth, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace(getPostLoginPath());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg-admin" aria-label="Checking your session">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-admin px-4 py-10 sm:px-6">
      <section className="w-full max-w-105 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-9">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src={DuniaLogo} alt="Dunia Express" width={200} height={40} priority className="h-auto w-44 sm:w-48" />
          <div className="mt-7 flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-800">
            <LockKeyhole className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">Admin sign in</h1>
          <p className="mt-1.5 text-sm text-neutral-500">Sign in to manage your Dunia Express store.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-neutral-800">Email address</label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(event) => { setEmail(event.target.value); setError(""); }}
              className="h-10 border-neutral-300 bg-white text-sm placeholder:text-neutral-400 focus-visible:ring-neutral-900/15"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-neutral-800">Password</label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(event) => { setPassword(event.target.value); setError(""); }}
                className="h-10 border-neutral-300 bg-white pr-11 text-sm placeholder:text-neutral-400 focus-visible:ring-neutral-900/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-neutral-500 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

          <Button type="submit" disabled={isSubmitting} className="h-10 w-full bg-neutral-900 text-sm text-white hover:bg-neutral-800">
            {isSubmitting ? <><LoaderCircle className="h-4 w-4 animate-spin" />Signing in…</> : "Sign in"}
          </Button>
        </form>

        <p className="mt-7 text-center text-xs text-neutral-500">Dunia Express Admin</p>
      </section>
    </main>
  );
}
