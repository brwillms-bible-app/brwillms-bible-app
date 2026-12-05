"use client";

/**
 * Placeholder for a recorded (Roger) map legend Listen control.
 *
 * The earlier version read the legend aloud with the browser's built-in computer voice. That was
 * removed: the app plays only recorded narration. MapLegend no longer renders this component, and
 * it renders nothing until a recorded legend file exists to play.
 */
export function MapLegendListenButton(_props: {
  text: string;
  /** When false (empty script), hide the button. */
  enabled?: boolean;
}) {
  return null;
}
