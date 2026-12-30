import type { Metadata } from "next";
import { ProfileSettingsView } from "./_components";

export const metadata: Metadata = {
  title: "Profile Settings | Dunia Express",
  description:
    "Manage your Dunia Express personal information, password, and notification preferences.",
};

export default function ProfileSettingsPage() {
  return <ProfileSettingsView />;
}
