import type { AddressFormValues, AddressType, SavedAddress } from "../_types";

export const INITIAL_ADDRESSES: SavedAddress[] = [
  {
    id: "addr-1",
    type: "Home",
    fullName: "MD. Yeasin Arafat",
    phoneNumber: "+880 1988 378157",
    division: "Khulna",
    district: "Jessore",
    upazila: "Abhaynagar",
    addressDetails: "House # 12, Road # 7, Block # C\nNoapara Paurashava, Abhaynagar, Jessore.",
    isDefault: true,
  },
  {
    id: "addr-2",
    type: "Office",
    fullName: "MD. Yeasin Arafat",
    phoneNumber: "+880 1988 378157",
    division: "Khulna",
    district: "Jessore",
    upazila: "Abhaynagar",
    addressDetails: "House # 12, Road # 7, Block # C\nNoapara Paurashava, Abhaynagar, Jessore.",
    isDefault: false,
  },
];

export const EMPTY_ADDRESS_FORM: AddressFormValues = {
  fullName: "",
  phoneNumber: "",
  type: "",
  division: "",
  district: "",
  upazila: "",
  addressDetails: "",
};

export const ADDRESS_TYPE_OPTIONS: AddressType[] = ["Home", "Office", "Other"];

export const BANGLADESH_DIVISIONS: string[] = [
  "Dhaka",
  "Chattogram",
  "Khulna",
  "Rajshahi",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
];

export const DISTRICTS_BY_DIVISION: Record<string, string[]> = {
  Dhaka: ["Dhaka", "Gazipur", "Narayanganj", "Tangail", "Narsingdi", "Savar"],
  Chattogram: ["Chattogram", "Cox's Bazar", "Cumilla", "Feni", "Noakhali"],
  Khulna: ["Jessore", "Khulna", "Satkhira", "Kushtia", "Jhenaidah", "Magura"],
  Rajshahi: ["Rajshahi", "Bogura", "Pabna", "Sirajganj", "Natore"],
  Barishal: ["Barishal", "Patuakhali", "Bhola", "Pirojpur"],
  Sylhet: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  Rangpur: ["Rangpur", "Dinajpur", "Kurigram", "Nilphamari"],
  Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
};

export const UPAZILAS_BY_DISTRICT: Record<string, string[]> = {
  Jessore: ["Abhaynagar", "Jessore Sadar", "Jhikargachha", "Manirampur", "Sharsha"],
  Dhaka: ["Dhanmondi", "Gulshan", "Mirpur", "Mohammadpur", "Uttara", "Banani"],
  Gazipur: ["Gazipur Sadar", "Kaliakair", "Sreepur", "Tongi"],
  Narayanganj: ["Narayanganj Sadar", "Bandar", "Fatullah", "Rupganj"],
  Khulna: ["Khulna Sadar", "Khalishpur", "Sonadanga", "Dumuria"],
  Chattogram: ["Kotwali", "Panchlaish", "Halishahar", "Agrabad", "Mirsharai"],
  Sylhet: ["Sylhet Sadar", "Beanibazar", "Golapganj", "Zakiganj"],
  Rajshahi: ["Boalia", "Rajpara", "Motihar", "Paba"],
};

