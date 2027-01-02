"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  CURRENT_TRANSLATION_ID,
  TRANSLATION_OPTIONS,
  TEXT_SIZES,
  writeAppSettings,
  type TextSize,
  type TranslationId,
} from "@/lib/appSettings";
import { OPEN_SETTINGS_EVENT } from "@/lib/settingsEvents";
import {
  announceResetDialog,
  announceResetToast,
  hardResetAll,
  softResetProgress,
} from "@/lib/resetProgress";
import { unlockAmbient } from "@/lib/ambientEngine";
import { AppStoreInterest } from "@/components/analytics/AppStoreInterest";
import { AddToHomeScreen } from "@/components/pwa/AddToHomeScreen";
import { trapTabKey } from "@/lib/focusTrap";
import { useAppSettings } from "./useAppSettings";
import { ToggleSwitch } from "./ToggleSwitch";
import { PALETTE_MOOD_NOTE } from "@/lib/paletteKeys";

const HARD_RESET_PHRASE = "ERASE";
const HOLD_MS = 1800;

export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<null | "soft" | "hard">(null);
  const [eraseTyped, setEraseTyped] = useState("");
  const [holdMs, setHoldMs] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const softButtonRef = useRef<HTMLButtonElement>(null);
  const hardButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const titleId = useId();
  const confirmTitleId = useId();
  const confirmDescId = useId();
  const eraseId = useId();
  const settings = useAppSettings();

  const closeConfirm = () => {
    setConfirming(null);
    setEraseTyped("");
    setHoldMs(0);
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (confirming) {
          const returnTo = confirming === "hard" ? hardButtonRef : softButtonRef;
          closeConfirm();
          returnTo.current?.focus();
          return;
        }
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      trapTabKey(event, confirming ? confirmRef.current : panelRef.current);
    };
    const onPointer = (event: MouseEvent) => {
      if (confirming) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    if (!confirming) panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open, confirming]);

  useEffect(() => {
    const openFromDashboard = () => {
      closeConfirm();
      setOpen(true);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, openFromDashboard);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, openFromDashboard);
  }, []);

  useLayoutEffect(() => {
    if (confirming) keepButtonRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    announceResetDialog(confirming);
    return () => announceResetDialog(null);
  }, [confirming]);

  const cancelReset = () => {
    const returnTo = confirming === "hard" ? hardButtonRef : softButtonRef;
    closeConfirm();
    returnTo.current?.focus();
  };

  const confirmSoftReset = () => {
    softResetProgress();
    announceResetToast("soft");
    closeConfirm();
    softButtonRef.current?.focus();
  };

  const confirmHardReset = () => {
    hardResetAll();
    announceResetToast("hard");
    closeConfirm();
    window.setTimeout(() => {
      window.location.reload();
    }, 1600);
  };

  const startHold = () => {
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    const started = Date.now();
    setHoldMs(0);
    holdTimerRef.current = window.setInterval(() => {
      const next = Date.now() - started;
      setHoldMs(next);
      if (next >= HOLD_MS) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        confirmHardReset();
      }
    }, 50);
  };

  const stopHold = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldMs(0);
  };

  const eraseReady = eraseTyped.trim().toUpperCase() === HARD_RESET_PHRASE;
  const holdPct = Math.min(100, Math.round((holdMs / HOLD_MS) * 100));

  return (
    <div className="settings-menu">
      <button
        type="button"
        className="settings-gear"
        ref={buttonRef}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={open ? titleId : undefined}
        data-testid="settings-gear"
        onClick={() => {
          closeConfirm();
          setOpen((value) => !value);
        }}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.59.22-1.14.53-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.48a.5.5 0 0 0 .12.64L4.86 10.7c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.16a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.4.32.64.22l2.39-.96c.49.41 1.04.72 1.63.94l.36 2.54c.05.24.26.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.59-.22 1.14-.53 1.63-.94l2.39.96c.23.1.51 0 .64-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z"
          />
        </svg>
        <span className="settings-gear-label">Settings</span>
      </button>
      {open ? (
        <div
          className="settings-panel"
          id={titleId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${titleId}-title`}
          data-testid="settings-panel"
          tabIndex={-1}
        >
          <div className="settings-panel-head">
            <p id={`${titleId}-title`} className="settings-panel-title">
              Settings
            </p>
            <button
              type="button"
              className="settings-close-top"
              aria-label="Close settings"
              data-testid="settings-close-top"
              onClick={() => {
                closeConfirm();
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              Close
            </button>
          </div>

          <fieldset className="settings-fieldset">
            <legend>Translation</legend>
            <div className="settings-radios" role="radiogroup" aria-label="Translation">
              {TRANSLATION_OPTIONS.map((option) => (
                <label key={option.id} className={`settings-choice${option.available ? "" : " is-disabled"}`}>
                  <input
                    type="radio"
                    name="translation"
                    value={option.id}
                    checked={settings.translation === option.id}
                    disabled={!option.available}
                    aria-disabled={option.available ? undefined : true}
                    onChange={() => {
                      if (!option.available) return;
                      writeAppSettings({ translation: option.id as TranslationId });
                    }}
                  />
                  <span>
                    <strong>{option.short}</strong>
                    {option.id === CURRENT_TRANSLATION_ID ? (
                      <span className="settings-current"> Current</span>
                    ) : null}
                    {!option.available ? <span className="settings-coming-soon"> Coming soon</span> : null}
                    <span className="settings-choice-meta"> ({option.license})</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings-fieldset">
            <legend>Text size</legend>
            <div className="settings-size" role="radiogroup" aria-label="Text size">
              {TEXT_SIZES.map((size) => (
                <label key={size} className={settings.textSize === size ? "is-selected" : undefined}>
                  <input
                    type="radio"
                    name="text-size"
                    value={size}
                    checked={settings.textSize === size}
                    onChange={() => writeAppSettings({ textSize: size as TextSize })}
                  />
                  {size.toUpperCase()}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="settings-fieldset settings-switches">
            <ToggleSwitch
              label="Narration"
              checked={settings.narration}
              onChange={(narration) => writeAppSettings({ narration })}
              testId="settings-narration"
            />
            <ToggleSwitch
              label="Ambient sounds"
              checked={settings.ambientSounds}
              onChange={(ambientSounds) => {
                writeAppSettings({ ambientSounds });
                // Same click gesture: iOS can resume Web Audio when the user turns the bed on.
                if (ambientSounds) unlockAmbient();
              }}
              testId="settings-ambient-sounds"
            />
            <ToggleSwitch
              label="Night mode"
              checked={settings.nightMode}
              onChange={(nightMode) => writeAppSettings({ nightMode })}
              testId="settings-night-mode"
            />
            <p className="settings-appearance-note" data-testid="settings-appearance-note">
              {PALETTE_MOOD_NOTE}
            </p>
            <ToggleSwitch
              label="Show verse of the day"
              checked={settings.showVerseOfTheDay}
              onChange={(showVerseOfTheDay) => writeAppSettings({ showVerseOfTheDay })}
              testId="settings-verse-of-the-day"
            />
            <ToggleSwitch
              label="Keep screen on while listening"
              checked={settings.keepScreenOnWhileListening}
              onChange={(keepScreenOnWhileListening) => writeAppSettings({ keepScreenOnWhileListening })}
              description="Stops the phone from dimming while narration plays."
              testId="settings-keep-screen-on"
            />
          </div>

          <div className="settings-reset-group" data-testid="settings-a2hs">
            <p className="settings-reset-label">On this device</p>
            <p className="settings-reset-copy">Keep Emmaus one tap away from your Home Screen.</p>
            <AddToHomeScreen />
          </div>

          <AppStoreInterest />

          <div className="settings-reset-group">
            <p className="settings-reset-label">Reading path</p>
            <p className="settings-reset-copy">Follow a plan, or explore on your own. You can switch whenever you like.</p>
            <Link href="/plans" className="hub-btn secondary settings-reset" data-testid="settings-reading-plans" onClick={() => setOpen(false)}>
              Reading plans
            </Link>
          </div>

          <div className="settings-reset-group">
            <p className="settings-reset-label">Progress</p>
            <Link href="/progress" className="hub-btn secondary settings-reset" data-testid="settings-progress" onClick={() => setOpen(false)}>
              Progress
            </Link>
            <Link href="/settings" className="hub-btn secondary settings-reset" data-testid="settings-offline" onClick={() => setOpen(false)}>
              Offline &amp; storage
            </Link>
            <Link href="/settings/backup" className="hub-btn secondary settings-reset" data-testid="settings-backup" onClick={() => setOpen(false)}>
              Backup &amp; move to another device
            </Link>
          </div>

          <div className="settings-reset-group">
            <p className="settings-reset-label">Reset</p>
            <button
              type="button"
              className="hub-btn secondary settings-reset"
              ref={softButtonRef}
              data-testid="settings-reset-soft"
              onClick={() => {
                setEraseTyped("");
                setConfirming("soft");
              }}
            >
              Start over (keep settings)
            </button>
            <button
              type="button"
              className="hub-btn settings-reset-hard"
              ref={hardButtonRef}
              data-testid="settings-reset-hard"
              onClick={() => {
                setEraseTyped("");
                setHoldMs(0);
                setConfirming("hard");
              }}
            >
              Erase everything
            </button>
          </div>
          <button
            type="button"
            className="hub-btn secondary"
            onClick={() => {
              closeConfirm();
              setOpen(false);
              buttonRef.current?.focus();
            }}
          >
            Close
          </button>
        </div>
      ) : null}
      {confirming ? (
        <div
          className="reset-confirm-backdrop"
          data-testid="reset-confirm-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cancelReset();
          }}
        >
          <div
            className={confirming === "hard" ? "reset-confirm reset-confirm-hard" : "reset-confirm"}
            ref={confirmRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={confirmTitleId}
            aria-describedby={confirmDescId}
            data-testid={confirming === "hard" ? "reset-confirm-hard" : "reset-confirm-soft"}
          >
            <p id={confirmTitleId} className="reset-confirm-title">
              {confirming === "hard" ? "Erase everything?" : "Start over?"}
            </p>
            {confirming === "soft" ? (
              <p id={confirmDescId} className="reset-confirm-body">
                This clears your journey progress on this device: finished scenes, earned cards,
                saved reflections, listening time, and where you left off. Your settings, favorite verses, and verse of the day are kept. This cannot be undone.
              </p>
            ) : (
              <p id={confirmDescId} className="reset-confirm-body">
                This erases <strong>all</strong> Emmaus data stored in this browser, including
                progress, reflections, listening time, and your settings (translation, night mode,
                text size, narration, and whether the screen stays on while listening). There are no accounts; everything lives only on this
                device. This cannot be undone.
              </p>
            )}
            {confirming === "hard" ? (
              <div className="reset-erase-field">
                <label htmlFor={eraseId}>Type ERASE to confirm</label>
                <input
                  id={eraseId}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={eraseTyped}
                  onChange={(event) => setEraseTyped(event.target.value)}
                  data-testid="reset-erase-input"
                  aria-label="Type ERASE to confirm"
                />
              </div>
            ) : null}
            <div className="reset-confirm-actions">
              <button
                type="button"
                className="hub-btn reset-confirm-keep"
                ref={keepButtonRef}
                data-testid="reset-confirm-keep"
                onClick={cancelReset}
              >
                Cancel
              </button>
              {confirming === "soft" ? (
                <button
                  type="button"
                  className="hub-btn reset-confirm-accept"
                  data-testid="reset-confirm-accept-soft"
                  onClick={confirmSoftReset}
                >
                  Start over
                </button>
              ) : (
                <button
                  type="button"
                  className="hub-btn reset-confirm-accept-hard"
                  data-testid="reset-confirm-accept-hard"
                  disabled={!eraseReady}
                  onClick={() => {
                    if (eraseReady) confirmHardReset();
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    startHold();
                  }}
                  onPointerUp={stopHold}
                  onPointerLeave={stopHold}
                  onPointerCancel={stopHold}
                  onBlur={stopHold}
                >
                  <span
                    className="reset-hold-fill"
                    style={{ width: `${holdPct}%` }}
                    aria-hidden="true"
                  />
                  <span className="reset-hold-label">
                    {eraseReady ? "Erase everything" : "Hold to erase everything"}
                  </span>
                </button>
              )}
            </div>
            {confirming === "hard" ? (
              <p className="reset-hold-hint">
                You can type ERASE and press the button, or press and hold it to confirm.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
