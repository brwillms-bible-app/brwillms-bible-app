import type { Metadata } from "next";
import Link from "next/link";
import { SCOPE_LABEL } from "@/lib/v1Scope";
import { SectionHeader } from "@/components/SectionHeader";

export const metadata: Metadata = {
  title: "Quizzes",
  description: `Quizzes for each ${SCOPE_LABEL} scene are coming soon.`,
};

export default function QuizzesPage() {
  return (
    <div className="card prose">
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Quizzes</span>
      </nav>
      <SectionHeader as="div" title="Quizzes" />
      <p>Quizzes for each {SCOPE_LABEL} scene are coming soon.</p>
      <p>
        <Link href="/book/genesis">← Genesis</Link>
      </p>
    </div>
  );
}
