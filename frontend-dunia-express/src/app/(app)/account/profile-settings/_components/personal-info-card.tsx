"use client";

import Image from "next/image";
import { Lock, Phone, User } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import type { PersonalInfoValues } from "../_types";

export interface PersonalInfoCardProps {
  values: PersonalInfoValues;
  onChange: (patch: Partial<PersonalInfoValues>) => void;
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
      *
    </span>
  );
}

export function PersonalInfoCard({ values, onChange }: PersonalInfoCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ avatarSrc: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section
      aria-labelledby="personal-info-heading"
      className="rounded-[12px] border border-[#E0E0E0] bg-white px-[18px] pb-[24px] pt-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[14px]">
        <div
          aria-hidden="true"
          className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#D20808] text-white"
        >
          <User className="h-[22px] w-[22px] fill-white" strokeWidth={1.6} />
        </div>
        <div>
          <h2
            id="personal-info-heading"
            className="font-sans text-[19px] font-bold leading-[1.2] text-[#111111]"
          >
            Personal Information
          </h2>
          <p className="mt-[3px] font-sans text-[12px] leading-[1.35] text-[#7A7A7A]">
            Update your personal details.
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="mt-[22px] flex flex-col items-center gap-[22px] sm:flex-row sm:items-start sm:gap-[34px] sm:pl-[24px] sm:pr-[8px]">
        {/* Avatar + Change Photo */}
        <div className="flex shrink-0 flex-col items-center sm:pt-[8px]">
          <div className="relative h-[146px] w-[136px]">
            <Image
              src={values.avatarSrc}
              alt={values.fullName}
              fill
              sizes="136px"
              unoptimized
              className="object-contain"
            />

            <button
              type="button"
              onClick={handleOpenFilePicker}
              aria-label="Upload profile photo"
              className="absolute bottom-1 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#D20808] shadow-sm transition-colors hover:bg-[#B80707]"
            >
              <Image
                src="/figma/ant-design_camera-filled.svg"
                alt=""
                width={17}
                height={17}
                unoptimized
                aria-hidden="true"
                className="h-[17px] w-[17px] object-contain"
              />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={handleOpenFilePicker}
            className="mt-3 inline-flex h-7 cursor-pointer items-center justify-center rounded-full border border-[#525252] bg-white px-[16px] font-sans text-[11.5px] font-semibold text-[#111111] transition-colors hover:border-[#D20808] hover:text-[#D20808]"
          >
            Change Photo
          </button>
        </div>

        {/* Input Fields */}
        <div className="flex w-full min-w-0 flex-1 flex-col gap-3.5">
          {/* Full Name */}
          <div>
            <label
              htmlFor="profile-full-name"
              className="block font-sans text-[13px] font-semibold leading-[1.3] text-[#111111]"
            >
              Full Name
              <RequiredMark />
            </label>
            <input
              id="profile-full-name"
              name="fullName"
              type="text"
              required
              value={values.fullName}
              onChange={(e) => onChange({ fullName: e.target.value })}
              placeholder="Enter your full name"
              className="mt-[6px] h-[30px] w-full rounded-[4px] border border-[#E0E0E0] bg-white px-[12px] font-sans text-[11.5px] font-semibold text-[#111111] placeholder:font-normal placeholder:text-[#9CA3AF] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20"
            />
          </div>

          {/* Email Address (Read-only) */}
          <div>
            <label
              htmlFor="profile-email"
              className="block font-sans text-[13px] font-semibold leading-[1.3] text-[#111111]"
            >
              Email Address
              <RequiredMark />
            </label>
            <div className="relative mt-[6px]">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-[14px] top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-[#111111]"
                strokeWidth={2}
              />
              <input
                id="profile-email"
                name="email"
                type="email"
                readOnly
                value={values.email}
                className="h-[30px] w-full cursor-not-allowed rounded-[4px] border border-[#D4D4D4] bg-[#D8D8D8] pl-[38px] pr-[12px] font-sans text-[11.5px] font-medium text-[#222222] focus:outline-none"
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label
              htmlFor="profile-phone"
              className="block font-sans text-[13px] font-semibold leading-[1.3] text-[#111111]"
            >
              Phone Number
              <RequiredMark />
            </label>
            <div className="relative mt-[6px]">
              <Phone
                aria-hidden="true"
                className="pointer-events-none absolute left-[14px] top-1/2 h-[13px] w-[13px] -translate-y-1/2 fill-[#111111] text-[#111111]"
                strokeWidth={1.5}
              />
              <input
                id="profile-phone"
                name="phoneNumber"
                type="tel"
                required
                value={values.phoneNumber}
                onChange={(e) => onChange({ phoneNumber: e.target.value })}
                placeholder="+880 1988 378157"
                className="h-[30px] w-full rounded-[4px] border border-[#E0E0E0] bg-white pl-[38px] pr-[12px] font-sans text-[11.5px] text-[#111111] tabular-nums placeholder:text-[#8E8E8E] focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
