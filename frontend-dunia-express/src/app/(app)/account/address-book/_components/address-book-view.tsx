"use client";

import { useState } from "react";
import { EMPTY_ADDRESS_FORM, INITIAL_ADDRESSES } from "../_data";
import type { AddressFormValues, SavedAddress } from "../_types";
import { AddAddressFormCard } from "./add-address-form-card";
import { AddressBookBanner } from "./address-book-banner";
import { MyAddressesCard } from "./my-addresses-card";

export function AddressBookView() {
  const [addresses, setAddresses] = useState<SavedAddress[]>(INITIAL_ADDRESSES);
  const [formValues, setFormValues] =
    useState<AddressFormValues>(EMPTY_ADDRESS_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleFormChange = (patch: Partial<AddressFormValues>) => {
    setFormValues((prev) => ({ ...prev, ...patch }));
  };

  const handleEdit = (address: SavedAddress) => {
    setEditingId(address.id);
    setFormValues({
      fullName: address.fullName,
      phoneNumber: address.phoneNumber,
      type: address.type,
      division: address.division,
      district: address.district,
      upazila: address.upazila,
      addressDetails: address.addressDetails.replace(/\n/g, ", "),
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormValues(EMPTY_ADDRESS_FORM);
  };

  const handleDelete = (id: string) => {
    setAddresses((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
        return remaining.map((item, idx) =>
          idx === 0 ? { ...item, isDefault: true } : item,
        );
      }
      return remaining;
    });
    if (editingId === id) {
      handleCancelEdit();
    }
  };

  const handleSetDefault = (id: string) => {
    setAddresses((prev) =>
      prev.map((item) => ({ ...item, isDefault: item.id === id })),
    );
  };

  const handleSubmit = () => {
    if (!formValues.type) return;

    if (editingId) {
      setAddresses((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                fullName: formValues.fullName.trim(),
                phoneNumber: formValues.phoneNumber.trim(),
                type: formValues.type || "Home",
                division: formValues.division,
                district: formValues.district,
                upazila: formValues.upazila,
                addressDetails: formValues.addressDetails.trim(),
              }
            : item,
        ),
      );
      handleCancelEdit();
      return;
    }

    const nextAddress: SavedAddress = {
      id: `addr-${Date.now()}`,
      fullName: formValues.fullName.trim(),
      phoneNumber: formValues.phoneNumber.trim(),
      type: formValues.type,
      division: formValues.division,
      district: formValues.district,
      upazila: formValues.upazila,
      addressDetails: formValues.addressDetails.trim(),
      isDefault: addresses.length === 0,
    };

    setAddresses((prev) => [...prev, nextAddress]);
    setFormValues(EMPTY_ADDRESS_FORM);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4.5">
      <AddressBookBanner />

      <div className="grid grid-cols-1 items-start gap-4.5 xl:grid-cols-[minmax(0,1.26fr)_minmax(0,1fr)]">
        <MyAddressesCard
          addresses={addresses}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onSetDefault={handleSetDefault}
        />

        <AddAddressFormCard
          values={formValues}
          isEditing={Boolean(editingId)}
          onChange={handleFormChange}
          onSubmit={handleSubmit}
          onCancelEdit={handleCancelEdit}
        />
      </div>
    </div>
  );
}
