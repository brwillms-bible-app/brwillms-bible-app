import { RESUME_BOOT_SCRIPT } from "@/lib/continueProgress";

/** Runs before paint on a full page load so a short-window return skips the wrong landing page. */
export function ResumeLaunch() {
  return <script dangerouslySetInnerHTML={{ __html: RESUME_BOOT_SCRIPT }} />;
}
