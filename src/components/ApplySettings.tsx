import { SETTINGS_BOOT_SCRIPT } from "@/lib/appSettings";
import { ApplySettingsClient } from "./ApplySettingsClient";

export function ApplySettings() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT }} />
      <ApplySettingsClient />
    </>
  );
}
