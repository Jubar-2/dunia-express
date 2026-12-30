import type {
  AccountOverviewData,
  NotificationPreferenceKey,
  NotificationPreferences,
  PasswordFormValues,
  PersonalInfoValues,
} from "../_types";

export const INITIAL_PERSONAL_INFO: PersonalInfoValues = {
  fullName: "MD. Yeasin Arafat",
  email: "yeasinarafat26@gmail.com",
  phoneNumber: "",
  avatarSrc: "/figma/dashboard-avatar.png",
};

export const INITIAL_ACCOUNT_OVERVIEW: AccountOverviewData = {
  status: "Active",
  memberSince: "02 Jan 2026",
  totalOrders: 12,
};

export const INITIAL_PASSWORD_FORM: PasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export const INITIAL_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  orderUpdates: true,
  offersAndDiscounts: true,
  newsletter: false,
};

export const NOTIFICATION_ITEMS: {
  key: NotificationPreferenceKey;
  label: string;
}[] = [
  { key: "orderUpdates", label: "Order Updates" },
  { key: "offersAndDiscounts", label: "Offers & Discounts" },
  { key: "newsletter", label: "Newsletter" },
];
