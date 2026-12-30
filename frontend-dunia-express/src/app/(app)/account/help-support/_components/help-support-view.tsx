import { ContactUsCard } from "./contact-us-card";
import { FaqCard } from "./faq-card";
import { HelpSupportBanner } from "./help-support-banner";
import { SendMessageCard } from "./send-message-card";

export function HelpSupportView() {
  return (
    <div className="flex min-w-0 flex-col gap-4.5">
      <HelpSupportBanner />
      <FaqCard />

      <div className="grid grid-cols-1 items-start gap-4.5 xl:grid-cols-[minmax(0,1.26fr)_minmax(0,1fr)]">
        <ContactUsCard />
        <SendMessageCard />
      </div>
    </div>
  );
}
