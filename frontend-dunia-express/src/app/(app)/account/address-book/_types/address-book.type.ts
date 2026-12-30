export type AddressType = "Home" | "Office" | "Other";

export interface SavedAddress {
  id: string;
  type: AddressType;
  fullName: string;
  phoneNumber: string;
  division: string;
  district: string;
  upazila: string;
  addressDetails: string;
  isDefault: boolean;
}

export interface AddressFormValues {
  fullName: string;
  phoneNumber: string;
  type: AddressType | "";
  division: string;
  district: string;
  upazila: string;
  addressDetails: string;
}

