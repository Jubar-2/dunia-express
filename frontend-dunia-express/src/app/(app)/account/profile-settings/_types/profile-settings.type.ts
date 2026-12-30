export interface PersonalInfoValues {
  fullName: string;
  email: string;
  phoneNumber: string;
  avatarSrc: string;
}

export interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type NotificationPreferenceKey =
  | "orderUpdates"
  | "offersAndDiscounts"
  | "newsletter";

export interface NotificationPreferences {
  orderUpdates: boolean;
  offersAndDiscounts: boolean;
  newsletter: boolean;
}

export interface AccountOverviewData {
  status: "Active" | "Inactive";
  memberSince: string;
  totalOrders: number;
}
