"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { fetchCurrentUser } from "@/app/auth/_api/auth.api";

interface AdminAuthState {
  authorized: boolean;
  checking: boolean;
}

const AdminAuthContext = React.createContext<AdminAuthState>({
  authorized: false,
  checking: true,
});

export function useAdminAuth(): AdminAuthState {
  return React.useContext(AdminAuthContext);
}

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = React.useState(false);
  const [checking, setChecking] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetchCurrentUser(controller.signal)
      .then(() => {
        if (active) setAuthorized(true);
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        const currentPath = `${window.location.pathname}${window.location.search}`;
        router.replace(`/login?next=${encodeURIComponent(currentPath)}`);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  const value = React.useMemo(
    () => ({ authorized, checking }),
    [authorized, checking],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      <div
        inert={!authorized}
        aria-hidden={!authorized}
        className="flex min-h-screen w-full flex-col"
      >
        {children}
      </div>
      {!authorized && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg-admin"
          aria-label="Checking your session"
        >
          {checking && (
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
          )}
        </div>
      )}
    </AdminAuthContext.Provider>
  );
}
