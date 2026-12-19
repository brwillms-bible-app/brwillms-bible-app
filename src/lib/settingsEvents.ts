/** Window event names shared by the header Settings menu, the reset toast and review links. Data-free. */
export const OPEN_SETTINGS_EVENT = "pba:open-settings";

export const RESET_TOAST_EVENT = "pba:reset-toast";
export const RESET_DIALOG_EVENT = "pba:reset-dialog";

export type ResetToastKind = "soft" | "hard";

export interface ResetToastDetail {
  kind: ResetToastKind;
  message: string;
}

export const SOFT_RESET_MESSAGE =
  "Your progress has been cleared. Settings, favorite verses, and the verse of the day are still saved.";

export const HARD_RESET_MESSAGE = "All saved data has been erased. Emmaus is back to its starting settings.";

export type ResetDialogKind = "soft" | "hard" | null;

export function announceResetToast(kind: ResetToastKind): void {
  if (typeof window === "undefined") return;
  const message = kind === "soft" ? SOFT_RESET_MESSAGE : HARD_RESET_MESSAGE;
  window.dispatchEvent(new CustomEvent<ResetToastDetail>(RESET_TOAST_EVENT, { detail: { kind, message } }));
}

export function announceResetDialog(kind: ResetDialogKind): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(RESET_DIALOG_EVENT, { detail: { kind } }));
}
