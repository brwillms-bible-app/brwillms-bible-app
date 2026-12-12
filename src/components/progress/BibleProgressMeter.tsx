import { percentOf, chaptersLabel, type Tally } from "@/lib/bibleProgress";

/**
 * One bar for the whole Bible or a part of it. Three layers, each also named in words nearby:
 * read (solid teal with a gold end), open to read now (sage tint), coming soon (hatched track).
 */
export function BibleProgressMeter({
  tally,
  label,
  size = "md",
  testId,
}: {
  tally: Tally;
  label: string;
  size?: "sm" | "md" | "lg";
  testId?: string;
}) {
  const total = Math.max(1, tally.total);
  const readPct = (tally.read / total) * 100;
  const openPct = (Math.max(tally.open, tally.read) / total) * 100;
  return (
    <span
      className={"bp-meter bp-meter-" + size}
      role="progressbar"
      aria-label={label + ": " + chaptersLabel(tally.read, tally.total) + " chapters read"}
      aria-valuemin={0}
      aria-valuemax={tally.total}
      aria-valuenow={tally.read}
      aria-valuetext={chaptersLabel(tally.read, tally.total) + " chapters read, " + percentOf(tally.read, tally.total) + " percent"}
      data-testid={testId}
    >
      <span className="bp-meter-open" style={{ width: openPct + "%" }} />
      <span className="bp-meter-read" style={{ width: readPct + "%" }} />
    </span>
  );
}
