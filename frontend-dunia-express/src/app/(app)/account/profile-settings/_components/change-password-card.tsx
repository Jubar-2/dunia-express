"use client";

import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { PasswordFormValues } from "../_types";

function SolidPadlockIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute left-[12px] top-1/2 h-[20px] w-[20px] -translate-y-1/2"
    >
      <path
        d="M14 1.75C15.8565 1.75 17.637 2.4875 18.9497 3.80025C20.2625 5.11301 21 6.89348 21 8.75V12.25L21.357 12.2675C22.2191 12.3559 23.0177 12.7609 23.5983 13.4043C24.1789 14.0476 24.5002 14.8834 24.5 15.75V22.75C24.5 23.6783 24.1313 24.5685 23.4749 25.2249C22.8185 25.8813 21.9283 26.25 21 26.25H7C6.07174 26.25 5.1815 25.8813 4.52513 25.2249C3.86875 24.5685 3.5 23.6783 3.5 22.75V15.75C3.5 14.8217 3.86875 13.9315 4.52513 13.2751C5.1815 12.6187 6.07174 12.25 7 12.25V8.75C7 6.89348 7.7375 5.11301 9.05025 3.80025C10.363 2.4875 12.1435 1.75 14 1.75ZM14 15.75C13.5359 15.75 13.0908 15.9344 12.7626 16.2626C12.4344 16.5908 12.25 17.0359 12.25 17.5V21C12.25 21.4641 12.4344 21.9092 12.7626 22.2374C13.0908 22.5656 13.5359 22.75 14 22.75C14.4641 22.75 14.9092 22.5656 15.2374 22.2374C15.5656 21.9092 15.75 21.4641 15.75 21V17.5C15.75 17.0359 15.5656 16.5908 15.2374 16.2626C14.9092 15.9344 14.4641 15.75 14 15.75ZM14 5.25C13.0717 5.25 12.1815 5.61875 11.5251 6.27513C10.8687 6.9315 10.5 7.82174 10.5 8.75V12.25H17.5V8.75C17.5 7.82174 17.1313 6.9315 16.4749 6.27513C15.8185 5.61875 14.9283 5.25 14 5.25Z"
        fill="#4A4A4A"
      />
    </svg>
  );
}

export interface ChangePasswordCardProps {
  values: PasswordFormValues;
  feedback: { type: "success" | "error"; message: string } | null;
  onChange: (patch: Partial<PasswordFormValues>) => void;
  onSubmit: () => void;
}

const FIELDS: {
  key: keyof PasswordFormValues;
  id: string;
  placeholder: string;
  autoComplete: string;
}[] = [
  {
    key: "currentPassword",
    id: "current-password",
    placeholder: "Current Password",
    autoComplete: "current-password",
  },
  {
    key: "newPassword",
    id: "new-password",
    placeholder: "New Password",
    autoComplete: "new-password",
  },
  {
    key: "confirmPassword",
    id: "confirm-new-password",
    placeholder: "Confirm New Password",
    autoComplete: "new-password",
  },
];

export function ChangePasswordCard({
  values,
  feedback,
  onChange,
  onSubmit,
}: ChangePasswordCardProps) {
  const [visibleMap, setVisibleMap] = useState<
    Record<keyof PasswordFormValues, boolean>
  >({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const toggleVisibility = (key: keyof PasswordFormValues) => {
    setVisibleMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section
      aria-labelledby="change-password-heading"
      className="flex flex-col rounded-[12px] border border-[#E0E0E0] bg-white px-[18px] pb-[24px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[16px] pb-[18px]">
        <Image
          src="/figma/Vector (10).svg"
          alt=""
          width={32}
          height={40}
          unoptimized
          aria-hidden="true"
          className="h-[40px] w-[32px] shrink-0 object-contain"
        />
        <div>
          <h2
            id="change-password-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#000000]"
          >
            Change Password
          </h2>
          <p className="mt-[3px] font-sans text-[12px] leading-[1.35] text-[#7A7A7A]">
            Keep your account secure.
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col pt-[10px]">
        <div className="flex flex-col gap-[16px]">
          {FIELDS.map((field) => {
            const isVisible = visibleMap[field.key];
            return (
              <div key={field.key} className="relative">
                <label htmlFor={field.id} className="sr-only">
                  {field.placeholder}
                </label>
                <SolidPadlockIcon />
                <input
                  id={field.id}
                  name={field.key}
                  type={isVisible ? "text" : "password"}
                  autoComplete={field.autoComplete}
                  required
                  value={values[field.key]}
                  onChange={(e) => onChange({ [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="h-[36px] w-full rounded-[6px] border border-[#DFDFDF] bg-white pl-[44px] pr-[42px] font-sans text-[14px] text-[#111111] placeholder:text-[#6B6B6B] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility(field.key)}
                  aria-label={
                    isVisible
                      ? `Hide ${field.placeholder.toLowerCase()}`
                      : `Show ${field.placeholder.toLowerCase()}`
                  }
                  className="absolute right-[10px] top-1/2 inline-flex h-[26px] w-[26px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#333333] transition-colors hover:bg-[#F4F4F4] hover:text-[#111111]"
                >
                  {isVisible ? (
                    <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  ) : (
                    <Eye className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {feedback && (
          <p
            role="status"
            className={`mt-[12px] text-center font-sans text-[12px] font-medium ${
              feedback.type === "success" ? "text-[#15803D]" : "text-[#D20808]"
            }`}
          >
            {feedback.message}
          </p>
        )}

        <div className="mt-[20px] flex justify-center">
          <button
            type="submit"
            className="inline-flex h-[34px] w-full max-w-[336px] cursor-pointer items-center justify-center gap-[10px] rounded-full bg-[#D90406] px-6 font-sans text-[15px] font-bold text-white transition-colors hover:bg-[#B80406] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D90406]/40"
          >
            <Image
              src="/figma/at-icons_lock.svg"
              alt=""
              width={18}
              height={18}
              unoptimized
              aria-hidden="true"
              className="h-[18px] w-[18px] shrink-0 object-contain"
            />
            <span>Update Password</span>
          </button>
        </div>
      </form>
    </section>
  );
}
