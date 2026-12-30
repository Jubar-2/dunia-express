import type { Metadata } from "next";
import { HelpSupportView } from "./_components";

export const metadata: Metadata = {
  title: "Help & Support | Dunia Express",
  description:
    "Find answers to common questions, contact Dunia Express support, or send us a message.",
};

export default function HelpSupportPage() {
  return <HelpSupportView />;
}
