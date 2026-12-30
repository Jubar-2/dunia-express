"use client";

import Image from "next/image";
import { CalendarDays, LogOut } from "lucide-react";
import { useState } from "react";
import { resolveApiMediaUrl } from "@/lib/axios";
import type { CustomerProfile } from "../_types";

export interface AccountWelcomeHeaderProps {
  customer: CustomerProfile;
  isSigningOut: boolean;
  onSignOut: () => void;
}

function getInitials(fullName: string, email: string): string {
  const source = fullName.trim() || email.trim();
  if (!source) return "C";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] || "there";
}

function formatMemberSince(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function AccountWelcomeHeader({
  customer,
  isSigningOut,
  onSignOut,
}: AccountWelcomeHeaderProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const avatarUrl = resolveApiMediaUrl(customer.avatar);
  const showAvatar = Boolean(avatarUrl) && !avatarFailed;
  const initials = getInitials(customer.fullName, customer.email);
  const firstName = getFirstName(customer.fullName);
  const memberSince = formatMemberSince(customer.createdAt);

  return (
    <section
      aria-labelledby="account-welcome-heading"
      className="flex flex-col gap-4 rounded-[14px] border border-[#e0e0e0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-center gap-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#ebebeb] bg-[#ffd9d9] font-sans text-[20px] font-bold text-[#d20808]">
          {showAvatar ? (
            <Image
              src={avatarUrl}
              alt={customer.fullName}
              fill
              sizes="64px"
              unoptimized
              className="object-cover"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>

        <div className="min-w-0">
          <h1
            id="account-welcome-heading"
            className="truncate font-sans text-[22px] font-bold leading-[1.2] tracking-[-0.015em] text-[#111111] sm:text-[26px]"
          >
            Welcome back, {firstName}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-[13.5px] text-[#666666]">
            <span className="truncate">{customer.email}</span>
            {memberSince && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] text-[#7a7a7a]">
                <CalendarDays
                  className="h-3.5 w-3.5 text-[#d20808]"
                  aria-hidden="true"
                />
                Member since {memberSince}
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        disabled={isSigningOut}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-lg border border-[#d20808] bg-white px-4 font-sans text-[13.5px] font-semibold text-[#d20808] transition-colors hover:bg-[#d20808] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {isSigningOut ? "Signing out..." : "Sign Out"}
      </button>
    </section>
  );
}
