"use client";

import Image from "next/image";
import { ChevronDown, Plus } from "lucide-react";
import type { FormEvent } from "react";
import {
  ADDRESS_TYPE_OPTIONS,
  BANGLADESH_DIVISIONS,
  DISTRICTS_BY_DIVISION,
  UPAZILAS_BY_DISTRICT,
} from "../_data";
import type { AddressFormValues, AddressType } from "../_types";

export interface AddAddressFormCardProps {
  values: AddressFormValues;
  isEditing: boolean;
  onChange: (patch: Partial<AddressFormValues>) => void;
  onSubmit: () => void;
  onCancelEdit: () => void;
}

const INPUT_CLASS =
  "mt-[6px] h-[34px] w-full rounded-[4px] border border-[#DFDFDF] bg-white px-[12px] font-sans text-[12px] text-[#111111] placeholder:text-[#A3A3A3] transition-colors focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20";

const SELECT_CLASS =
  "h-[34px] w-full cursor-pointer appearance-none rounded-[4px] border border-[#DFDFDF] bg-white pl-[12px] pr-[30px] font-sans text-[12px] transition-colors focus:border-[#D20808] focus:outline-none focus:ring-1 focus:ring-[#D20808]/20";

const LABEL_CLASS = "block font-sans text-[13.5px] font-semibold leading-[1.3] text-[#111111]";

function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-[2px] text-[#D20808]">
      *
    </span>
  );
}

export function AddAddressFormCard({
  values,
  isEditing,
  onChange,
  onSubmit,
  onCancelEdit,
}: AddAddressFormCardProps) {
  const districtOptions = values.division
    ? DISTRICTS_BY_DIVISION[values.division] ?? []
    : Object.values(DISTRICTS_BY_DIVISION).flat();

  const upazilaOptions = values.district
    ? UPAZILAS_BY_DISTRICT[values.district] ?? []
    : Object.values(UPAZILAS_BY_DISTRICT).flat();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section
      aria-labelledby="add-address-heading"
      className="rounded-[14px] border border-[#DFDFDF] bg-white px-[16px] pb-[22px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header */}
      <div className="flex items-start gap-[14px]">
        <div
          aria-hidden="true"
          className="mt-[2px] flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#D20808] text-white"
        >
          <Plus className="h-[24px] w-[24px]" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="add-address-heading"
              className="font-sans text-[24px] font-bold leading-[1.15] tracking-[-0.015em] text-[#000000]"
            >
              {isEditing ? "Edit Address" : "Add New Address"}
            </h2>
            {isEditing && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="cursor-pointer font-sans text-[12px] font-medium text-[#7A7A7A] underline underline-offset-2 hover:text-[#111111]"
              >
                Cancel
              </button>
            )}
          </div>
          <p className="mt-[3px] font-sans text-[12.5px] leading-[1.35] text-[#7A7A7A]">
            {isEditing
              ? "Update the details below and save your changes."
              : "Fill in the details to add a new address."}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-[20px] flex flex-col gap-[12px]">
        {/* Full Name */}
        <div>
          <label htmlFor="address-full-name" className={LABEL_CLASS}>
            Full Name
            <RequiredMark />
          </label>
          <input
            id="address-full-name"
            name="fullName"
            type="text"
            required
            value={values.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
            placeholder="Enter your full name"
            className={INPUT_CLASS}
          />
        </div>

        {/* Phone Number */}
        <div>
          <label htmlFor="address-phone" className={LABEL_CLASS}>
            Phone Number
            <RequiredMark />
          </label>
          <input
            id="address-phone"
            name="phoneNumber"
            type="tel"
            required
            value={values.phoneNumber}
            onChange={(e) => onChange({ phoneNumber: e.target.value })}
            placeholder="+880 1XX XXXXXX"
            className={INPUT_CLASS}
          />
        </div>

        {/* Address Type */}
        <div>
          <label htmlFor="address-type" className={LABEL_CLASS}>
            Address Type
            <RequiredMark />
          </label>
          <div className="relative mt-[6px]">
            <select
              id="address-type"
              name="type"
              required
              value={values.type}
              onChange={(e) =>
                onChange({ type: e.target.value as AddressType | "" })
              }
              className={`${SELECT_CLASS} ${
                values.type ? "text-[#111111]" : "text-[#A3A3A3]"
              }`}
            >
              <option value="">Select address type</option>
              {ADDRESS_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option} className="text-[#111111]">
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-[10px] top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#111111]"
              strokeWidth={2}
            />
          </div>
        </div>

        {/* Division */}
        <div>
          <label htmlFor="address-division" className={LABEL_CLASS}>
            Division
            <RequiredMark />
          </label>
          <div className="relative mt-[6px]">
            <select
              id="address-division"
              name="division"
              required
              value={values.division}
              onChange={(e) =>
                onChange({
                  division: e.target.value,
                  district: "",
                  upazila: "",
                })
              }
              className={`${SELECT_CLASS} ${
                values.division ? "text-[#111111]" : "text-[#A3A3A3]"
              }`}
            >
              <option value="">Select division</option>
              {BANGLADESH_DIVISIONS.map((division) => (
                <option key={division} value={division} className="text-[#111111]">
                  {division}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-[10px] top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#111111]"
              strokeWidth={2}
            />
          </div>
        </div>

        {/* District & Upazila / Thana */}
        <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
          <div>
            <label htmlFor="address-district" className={LABEL_CLASS}>
              District
              <RequiredMark />
            </label>
            <div className="relative mt-[6px]">
              <select
                id="address-district"
                name="district"
                required
                value={values.district}
                onChange={(e) =>
                  onChange({
                    district: e.target.value,
                    upazila: "",
                  })
                }
                className={`${SELECT_CLASS} ${
                  values.district ? "text-[#111111]" : "text-[#A3A3A3]"
                }`}
              >
                <option value="">Select district</option>
                {districtOptions.map((district) => (
                  <option key={district} value={district} className="text-[#111111]">
                    {district}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-[10px] top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#111111]"
                strokeWidth={2}
              />
            </div>
          </div>

          <div>
            <label htmlFor="address-upazila" className={LABEL_CLASS}>
              Upazila/ Thana
              <RequiredMark />
            </label>
            <div className="relative mt-[6px]">
              <select
                id="address-upazila"
                name="upazila"
                required
                value={values.upazila}
                onChange={(e) => onChange({ upazila: e.target.value })}
                className={`${SELECT_CLASS} ${
                  values.upazila ? "text-[#111111]" : "text-[#A3A3A3]"
                }`}
              >
                <option value="">Select upazila/thana</option>
                {upazilaOptions.map((upazila) => (
                  <option key={upazila} value={upazila} className="text-[#111111]">
                    {upazila}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-[10px] top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-[#111111]"
                strokeWidth={2}
              />
            </div>
          </div>
        </div>

        {/* Address Details */}
        <div>
          <label htmlFor="address-details" className={LABEL_CLASS}>
            Address Details
            <RequiredMark />
          </label>
          <input
            id="address-details"
            name="addressDetails"
            type="text"
            required
            value={values.addressDetails}
            onChange={(e) => onChange({ addressDetails: e.target.value })}
            placeholder="House #, Road #, Area, City"
            className={INPUT_CLASS}
          />
        </div>

        {/* Submit Button */}
        <div className="mt-[10px] flex justify-center">
          <button
            type="submit"
            className="inline-flex h-[34px] w-full max-w-[232px] cursor-pointer items-center justify-center gap-[10px] rounded-[5px] bg-[#D20808] px-5 font-sans text-[14px] font-bold text-white transition-colors hover:bg-[#B80707] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D20808]/40"
          >
            <Image
              src="/figma/Vector (9).svg"
              alt=""
              width={17}
              height={17}
              unoptimized
              aria-hidden="true"
              className="h-[17px] w-[17px] shrink-0 object-contain"
            />
            <span>{isEditing ? "Update Address" : "Save Address"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

