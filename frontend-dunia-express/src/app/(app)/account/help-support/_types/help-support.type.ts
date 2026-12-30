export type FaqIconKey =
  | "cart"
  | "return"
  | "payment"
  | "truck"
  | "profile"
  | "gift";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  icon: FaqIconKey;
}

export interface ContactMethod {
  id: string;
  title: string;
  primaryText: string;
  secondaryText: string;
  iconSrc: string;
  iconAlt: string;
  href?: string;
}

export interface SupportMessageFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}
