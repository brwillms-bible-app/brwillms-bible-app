"use client";

import { useId } from "react";

/**
 * Phone-style on/off switch. OFF: knob left on a parchment track. ON: knob right on a teal track.
 * A native <button role="switch"> so Tab focuses it and Space/Enter toggle it.
 */
export function ToggleSwitch({
  label,
  checked,
  onChange,
  testId,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  testId?: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="toggle-row" data-testid={testId}>
      <span className="toggle-text">
        <span id={`${id}-label`} className="toggle-label">
          {label}
        </span>
        {description ? (
          <span id={`${id}-desc`} className="toggle-desc">
            {description}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        className="toggle-switch"
        data-state={checked ? "on" : "off"}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-state" aria-hidden="true">
          {checked ? "On" : "Off"}
        </span>
        <span className="toggle-track" aria-hidden="true">
          <span className="toggle-knob" />
        </span>
      </button>
    </div>
  );
}
