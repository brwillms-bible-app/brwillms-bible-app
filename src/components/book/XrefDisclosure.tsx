"use client";

import { ExpandMark } from "@/components/ExpandMark";

import { useState, type ReactNode } from "react";

/**
 * Shared expand/collapse control for book and scene "cross-reference" disclosures
 * (cast entries and any later verse-ref panels). Looks like a teal dotted control
 * with a chevron, not like plain formatted text.
 */
export function XrefDisclosure({
  summary,
  children,
  onOpen,
  defaultOpen = false,
  className = "",
}: {
  summary: ReactNode;
  children: ReactNode;
  onOpen?: () => void;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <details
      className={`xref-disclosure ${className}`.trim()}
      data-testid="xref-disclosure"
      open={defaultOpen ? true : undefined}
      onToggle={(e) => {
        const isOpen = e.currentTarget.open;
        setOpen(isOpen);
        if (isOpen) onOpen?.();
      }}
    >
      <summary className="xref-summary" aria-expanded={open}>
        <ExpandMark expanded={open} />
        <span className="xref-summary-body">{summary}</span>
      </summary>
      <div className="xref-panel">{children}</div>
    </details>
  );
}
