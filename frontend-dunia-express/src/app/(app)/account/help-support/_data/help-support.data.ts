import type {
  ContactMethod,
  FaqItem,
  SupportMessageFormValues,
} from "../_types";

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "place-order",
    question: "How can I place an order?",
    answer:
      "Browse products, choose your preferred variant, click Add to Cart, and complete checkout with your shipping address and payment method.",
    icon: "cart",
  },
  {
    id: "return-policy",
    question: "What is your return policy?",
    answer:
      "Eligible items can be returned within 7 days of delivery in their original condition and packaging. Contact support to start a return.",
    icon: "return",
  },
  {
    id: "payment-methods",
    question: "Which payment methods are available?",
    answer:
      "We accept Cash on Delivery, bKash, Nagad, Rocket, and major Visa/Mastercard debit and credit cards.",
    icon: "payment",
  },
  {
    id: "track-order",
    question: "How can I track my order?",
    answer:
      "Open Orders in your account and click View next to any order to see real-time status updates from confirmation to delivery.",
    icon: "truck",
  },
  {
    id: "update-profile",
    question: "How can I update my profile?",
    answer:
      "Go to Profile Settings from the sidebar to update your name, phone number, profile photo, password, and notification preferences.",
    icon: "profile",
  },
  {
    id: "ongoing-offers",
    question: "Are there any ongoing offers?",
    answer:
      "Yes! Check our homepage banners and enable Offers & Discounts under Profile Settings → Notification Preferences to stay updated.",
    icon: "gift",
  },
];

export const CONTACT_METHODS: ContactMethod[] = [
  {
    id: "call",
    title: "Call Us",
    primaryText: "+880 1983 812751",
    secondaryText: "(9:00AM - 11:00 PM)",
    iconSrc: "/figma/coolicons_phone-call-fill-sharp.svg",
    iconAlt: "Phone icon",
    href: "tel:+8801983812751",
  },
  {
    id: "email",
    title: "Email Us",
    primaryText: "Support@duniaexpress.com",
    secondaryText: "(Within 24 Hours)",
    iconSrc: "/figma/charm_mail.svg",
    iconAlt: "Email icon",
    href: "mailto:Support@duniaexpress.com",
  },
  {
    id: "chat",
    title: "Live Chat",
    primaryText: "Chat with us now",
    secondaryText: "(9:00AM - 11:00 PM)",
    iconSrc: "/figma/ic_baseline-sms.svg",
    iconAlt: "Chat icon",
  },
];

export const SUPPORT_SUBJECT_OPTIONS: string[] = [
  "Order Inquiry",
  "Delivery & Tracking",
  "Payment Issue",
  "Return & Refund",
  "Account & Profile",
  "General Support",
];

export const EMPTY_SUPPORT_FORM: SupportMessageFormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};
