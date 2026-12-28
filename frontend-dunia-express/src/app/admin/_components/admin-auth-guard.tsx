"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAdminAuthStore } from "@/stores/admin-auth.store";
import type { AuthenticatedUser } from "@/app/auth/_api/auth.api";

interface AdminAuthState {
  authorized: boolean;
  checking: boolean;
  user: AuthenticatedUser | null;
}

export function useAdminAuth(): AdminAuthState {
  const authorized = useAdminAuthStore((state) => state.isAuthenticated);
  const checking = useAdminAuthStore((state) => state.isChecking);
  const user = useAdminAuthStore((state) => state.user);
  return { authorized, checking, user };
}

const ADMIN_LOGIN_PATH = "/admin/login";

export function AdminAuthGuard({
  children,
  header,
  sidebar,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  sidebar?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === ADMIN_LOGIN_PATH;

  const isAuthenticated = useAdminAuthStore((state) => state.isAuthenticated);
  const isChecking = useAdminAuthStore((state) => state.isChecking);
  const checkAuth = useAdminAuthStore((state) => state.checkAuth);

  React.useEffect(() => {
    if (isLoginPage || isAuthenticated) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    void checkAuth(controller.signal).then((authenticated) => {
      if (!active || controller.signal.aborted || authenticated) return;
      const currentPath = `${window.location.pathname}${window.location.search}`;
      router.replace(`${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(currentPath)}`);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isLoginPage, isAuthenticated, checkAuth, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <>
      <div
        inert={!isAuthenticated}
        aria-hidden={!isAuthenticated}
        className="flex min-h-screen w-full flex-col"
      >
        <div className="flex h-screen w-full flex-col bg-white text-sm text-neutral-900">
          {header}
          <div className="flex min-h-0 flex-1">
            {sidebar}
            <main className="flex-1 overflow-y-auto bg-bg-admin">
              {children}
            </main>
          </div>
        </div>
      </div>
      {!isAuthenticated && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg-admin"
          aria-label="Checking your session"
        >
          {isChecking && (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
          )}
        </div>
      )}
    </>
  );
}
