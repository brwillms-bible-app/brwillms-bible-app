/** Shared plus/minus circle for expandable sections (Barry, Dec 28, 2026). Plus when collapsed, minus when expanded. */
export function ExpandMark({ expanded, className = "" }: { expanded?: boolean; className?: string }) {
  return (
    <span className={"expand-mark" + (expanded ? " is-open" : "") + (className ? " " + className : "")} aria-hidden="true">
      <span className="expand-mark-plus">+</span>
      <span className="expand-mark-minus">−</span>
    </span>
  );
}
