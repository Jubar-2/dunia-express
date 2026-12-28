"use client";

import * as React from "react";
import {
  QueryClient,
  QueryClientProvider,
  timeoutManager,
  type ManagedTimerId,
  type TimeoutProvider,
} from "@tanstack/react-query";

// Browser/Node setTimeout delays above 2^31 - 1 ms (~24.85 days) overflow to 1ms.
// Chunk longer delays (such as 30-day gcTime) so cached entries are never evicted early.
const MAX_SET_TIMEOUT_MS = 2_147_483_647;

type ChunkedTimerHandle = {
  id: ReturnType<typeof setTimeout> | null;
  cancelled: boolean;
};

let nextSyntheticId = -1;
const chunkedTimers = new Map<number, ChunkedTimerHandle>();
let timeoutProviderConfigured = false;

function configureLongTimeoutSupport() {
  if (timeoutProviderConfigured) return;
  timeoutProviderConfigured = true;

  const provider: TimeoutProvider<ManagedTimerId> = {
    setTimeout(callback, delay) {
      if (delay <= MAX_SET_TIMEOUT_MS) {
        return setTimeout(callback, delay);
      }

      const syntheticId = nextSyntheticId--;
      const handle: ChunkedTimerHandle = { id: null, cancelled: false };
      chunkedTimers.set(syntheticId, handle);
      let remaining = delay;

      const scheduleStep = () => {
        if (handle.cancelled) return;
        const step = Math.min(remaining, MAX_SET_TIMEOUT_MS);
        remaining -= step;
        handle.id = setTimeout(() => {
          if (handle.cancelled) return;
          if (remaining > 0) {
            scheduleStep();
          } else {
            chunkedTimers.delete(syntheticId);
            callback();
          }
        }, step);
      };

      scheduleStep();
      return syntheticId;
    },
    clearTimeout(timeoutId) {
      if (typeof timeoutId === "number" && timeoutId < 0) {
        const handle = chunkedTimers.get(timeoutId);
        if (handle) {
          handle.cancelled = true;
          if (handle.id !== null) {
            clearTimeout(handle.id);
          }
          chunkedTimers.delete(timeoutId);
        }
        return;
      }
      clearTimeout(timeoutId as ReturnType<typeof setTimeout> | undefined);
    },
    setInterval(callback, delay) {
      return setInterval(callback, delay);
    },
    clearInterval(intervalId) {
      clearInterval(intervalId as ReturnType<typeof setInterval> | undefined);
    },
  };

  timeoutManager.setTimeoutProvider(provider);
}

configureLongTimeoutSupport();

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
