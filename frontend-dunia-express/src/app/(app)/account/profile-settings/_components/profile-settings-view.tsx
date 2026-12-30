"use client";

import { useState } from "react";
import {
  INITIAL_ACCOUNT_OVERVIEW,
  INITIAL_NOTIFICATION_PREFERENCES,
  INITIAL_PASSWORD_FORM,
  INITIAL_PERSONAL_INFO,
} from "../_data";
import type {
  NotificationPreferenceKey,
  NotificationPreferences,
  PasswordFormValues,
  PersonalInfoValues,
} from "../_types";
import { AccountOverviewCard } from "./account-overview-card";
import { ChangePasswordCard } from "./change-password-card";
import { NotificationPreferencesCard } from "./notification-preferences-card";
import { PersonalInfoCard } from "./personal-info-card";
import { ProfileSettingsBanner } from "./profile-settings-banner";

export function ProfileSettingsView() {
  const [personalInfo, setPersonalInfo] = useState<PersonalInfoValues>(
    INITIAL_PERSONAL_INFO,
  );
  const [passwordForm, setPasswordForm] = useState<PasswordFormValues>(
    INITIAL_PASSWORD_FORM,
  );
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [notifications, setNotifications] = useState<NotificationPreferences>(
    INITIAL_NOTIFICATION_PREFERENCES,
  );

  const handlePersonalInfoChange = (patch: Partial<PersonalInfoValues>) => {
    setPersonalInfo((prev) => ({ ...prev, ...patch }));
  };

  const handlePasswordChange = (patch: Partial<PasswordFormValues>) => {
    setPasswordFeedback(null);
    setPasswordForm((prev) => ({ ...prev, ...patch }));
  };

  const handlePasswordSubmit = () => {
    if (passwordForm.newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        message: "New password must be at least 6 characters.",
      });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({
        type: "error",
        message: "New passwords do not match.",
      });
      return;
    }
    setPasswordForm(INITIAL_PASSWORD_FORM);
    setPasswordFeedback({
      type: "success",
      message: "Password updated successfully.",
    });
  };

  const handleToggleNotification = (key: NotificationPreferenceKey) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex min-w-0 flex-col gap-4.5">
      <ProfileSettingsBanner />

      {/* Middle Row: Personal Information + Account Overview */}
      <div className="grid grid-cols-1 items-stretch gap-4.5 xl:grid-cols-[minmax(0,2.06fr)_minmax(0,1fr)]">
        <PersonalInfoCard
          values={personalInfo}
          onChange={handlePersonalInfoChange}
        />
        <AccountOverviewCard overview={INITIAL_ACCOUNT_OVERVIEW} />
      </div>

      {/* Bottom Row: Change Password + Notification Preferences */}
      <div className="grid grid-cols-1 items-stretch gap-4.5 xl:grid-cols-[minmax(0,1.26fr)_minmax(0,1fr)]">
        <ChangePasswordCard
          values={passwordForm}
          feedback={passwordFeedback}
          onChange={handlePasswordChange}
          onSubmit={handlePasswordSubmit}
        />
        <NotificationPreferencesCard
          preferences={notifications}
          onToggle={handleToggleNotification}
        />
      </div>
    </div>
  );
}
