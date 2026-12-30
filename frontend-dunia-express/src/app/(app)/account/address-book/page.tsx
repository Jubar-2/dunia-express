import type { Metadata } from "next";
import { AddressBookView } from "./_components";

export const metadata: Metadata = {
  title: "Address Book | Dunia Express",
  description:
    "Manage your saved Dunia Express delivery addresses for a smoother shopping experience.",
};

export default function AddressBookPage() {
  return <AddressBookView />;
}

