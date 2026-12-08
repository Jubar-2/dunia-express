"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { fetchCurrentUser } from "@/app/auth/_api/auth.api";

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

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-admin" aria-label="Checking your session">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    );
  }

  return authorized ? children : null;
}
