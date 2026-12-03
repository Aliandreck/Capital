import type { Metadata } from "next";

import { SettingsView } from "@/components/dashboard/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your profile, theme, and notification preferences.",
};

export default function SettingsPage() {
  return <SettingsView />;
}