"use client";

import Image from "next/image";
import { Building2, Home, MapPin, Phone, Star, Trash2 } from "lucide-react";
import type { SavedAddress } from "../_types";

export interface MyAddressesCardProps {
  addresses: SavedAddress[];
  onEdit: (address: SavedAddress) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}

function FilledMapPinIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="mt-[1px] h-[14px] w-[14px] shrink-0"
    >
      <path
        d="M12 2C7.58 2 4 5.58 4 10C4 15.25 10.65 21.38 11.4 22.05C11.74 22.36 12.26 22.36 12.6 22.05C13.35 21.38 20 15.25 20 10C20 5.58 16.42 2 12 2ZM12 13C10.34 13 9 11.66 9 10C9 8.34 10.34 7 12 7C13.66 7 15 8.34 15 10C15 11.66 13.66 13 12 13Z"
        fill="#111111"
      />
    </svg>
  );
}

function AddressTypeIcon({ type }: { type: SavedAddress["type"] }) {
  if (type === "Home") {
    return (
      <Image
        src="/figma/famicons_home.svg"
        alt=""
        width={84}
        height={84}
        unoptimized
        aria-hidden="true"
        className="h-[82px] w-[82px] shrink-0 object-contain"
      />
    );
  }

  if (type === "Office") {
    return (
      <Image
        src="/figma/icomoon-free_office.svg"
        alt=""
        width={84}
        height={84}
        unoptimized
        aria-hidden="true"
        className="h-[82px] w-[82px] shrink-0 object-contain"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-[82px] w-[82px] shrink-0 items-center justify-center text-[#CC0000]"
    >
      <MapPin className="h-[68px] w-[68px]" strokeWidth={1.8} />
    </div>
  );
}

function AddressTypeBadgeIcon({ type }: { type: SavedAddress["type"] }) {
  if (type === "Home") {
    return (
      <Home className="h-[11px] w-[11px] shrink-0 text-[#B81D24]" strokeWidth={2.2} />
    );
  }
  if (type === "Office") {
    return (
      <Building2
        className="h-[11px] w-[11px] shrink-0 text-[#B81D24]"
        strokeWidth={2.2}
      />
    );
  }
  return (
    <MapPin
      className="h-[11px] w-[11px] shrink-0 text-[#B81D24]"
      strokeWidth={2.2}
    />
  );
}

export function MyAddressesCard({
  addresses,
  onEdit,
  onDelete,
  onSetDefault,
}: MyAddressesCardProps) {
  const countLabel = `${addresses.length} ${addresses.length === 1 ? "Address" : "Addresses"}`;

  return (
    <section
      aria-labelledby="my-address-heading"
      className="rounded-[14px] border border-[#DFDFDF] bg-white px-[16px] pb-[18px] pt-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-[10px]">
          <Image
            src="/figma/at-icons_location.svg"
            alt=""
            width={44}
            height={44}
            unoptimized
            aria-hidden="true"
            className="mt-[2px] h-[44px] w-[44px] shrink-0 object-contain"
          />
          <div>
            <h2
              id="my-address-heading"
              className="font-sans text-[26px] font-bold leading-[1.15] tracking-[-0.015em] text-[#000000]"
            >
              My Address
            </h2>
            <p className="mt-[3px] font-sans text-[12.5px] leading-[1.35] text-[#7A7A7A]">
              Your saved addresses are listed below.
            </p>
          </div>
        </div>

        <span className="mt-[2px] inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[#FFE6E9] px-[10px] py-[4px] font-sans text-[11px] font-medium leading-none text-[#B81D24]">
          {countLabel}
        </span>
      </div>

      {/* Saved Addresses List */}
      <div className="mt-[20px] flex flex-col gap-[16px]">
        {addresses.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#D9D9D9] px-5 py-10 text-center">
            <p className="font-sans text-[14px] font-medium text-[#525252]">
              No saved addresses yet.
            </p>
            <p className="mt-1 font-sans text-[12.5px] text-[#888888]">
              Add your first address using the form on the right.
            </p>
          </div>
        ) : (
          addresses.map((address) => (
            <article
              key={address.id}
              className="rounded-[12px] border border-[#E2E2E2] bg-white px-[14px] pb-[14px] pt-[12px]"
            >
              {/* Top Pill Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex h-[20px] items-center gap-[4px] rounded-full border border-[#CF5A5A] bg-[#FFF5F5] px-[9px] font-sans text-[11px] font-medium leading-none text-[#B81D24]">
                  <AddressTypeBadgeIcon type={address.type} />
                  <span>{address.type}</span>
                </span>

                <div className="flex items-center gap-[10px]">
                  <button
                    type="button"
                    onClick={() => onEdit(address)}
                    className="inline-flex h-[20px] cursor-pointer items-center gap-[4px] rounded-full border border-[#CF5A5A] bg-white px-[9px] font-sans text-[11px] font-medium leading-none text-[#B81D24] transition-colors hover:bg-[#FFF2F2]"
                  >
                    <Image
                      src="/figma/Vector (8).svg"
                      alt=""
                      width={10}
                      height={10}
                      unoptimized
                      aria-hidden="true"
                      className="h-[9.5px] w-[9.5px] shrink-0 object-contain"
                    />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(address.id)}
                    className="inline-flex h-[20px] cursor-pointer items-center gap-[4px] rounded-full border border-[#CF5A5A] bg-white px-[9px] font-sans text-[11px] font-medium leading-none text-[#B81D24] transition-colors hover:bg-[#FFF2F2]"
                  >
                    <Trash2
                      className="h-[10px] w-[10px] shrink-0 text-[#B81D24]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Body Row */}
              <div className="mt-[16px] flex items-center gap-[24px] pl-[6px] pr-[4px]">
                <AddressTypeIcon type={address.type} />

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-sans text-[17px] font-bold leading-[1.25] text-[#111111]">
                    {address.fullName}
                  </h3>

                  <p className="mt-[10px] flex items-center gap-[10px] font-sans text-[11.5px] font-medium leading-[1.3] text-[#222222] tabular-nums">
                    <Phone
                      className="h-[13px] w-[13px] shrink-0 fill-[#111111] text-[#111111]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>{address.phoneNumber}</span>
                  </p>

                  <p className="mt-[10px] flex items-start gap-[10px] whitespace-pre-line font-sans text-[11.5px] font-normal leading-[1.35] text-[#222222]">
                    <FilledMapPinIcon />
                    <span>{address.addressDetails}</span>
                  </p>

                  {address.isDefault && (
                    <div className="mt-[14px]">
                      <span className="inline-flex h-[22px] items-center gap-[5px] rounded-full bg-[#D20808] px-[10px] font-sans text-[10.5px] font-semibold leading-none text-white">
                        <Star
                          className="h-[10px] w-[10px] shrink-0 fill-white text-white"
                          aria-hidden="true"
                        />
                        <span>Default Address</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Set as Default Button */}
              {!address.isDefault && (
                <div className="mt-[8px] flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSetDefault(address.id)}
                    className="inline-flex h-[24px] cursor-pointer items-center gap-[5px] rounded-full border border-[#555555] bg-white px-[11px] font-sans text-[11px] font-medium leading-none text-[#111111] transition-colors hover:border-[#D20808] hover:text-[#D20808]"
                  >
                    <Star
                      className="h-[11px] w-[11px] shrink-0"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Set as Default</span>
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

