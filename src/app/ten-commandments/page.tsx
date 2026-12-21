import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { SectionHeader } from "@/components/SectionHeader";
import { SetPalette } from "@/components/SetPalette";
import { paletteForBookSlug } from "@/lib/palette";
import { SinaiBand, TenCommandmentsSet } from "@/components/commandments/TenCommandmentsSet";
import { COMMANDMENTS, commandmentText, prefaceText } from "@/lib/tenCommandments";

export const metadata = {
  title: "The Ten Commandments",
  description: "The Ten Commandments from Exodus 20, in a card set that opens when you reach Mount Sinai.",
};

export default function TenCommandmentsPage() {
  return (
    <div className="cmd-page" data-testid="ten-commandments-page">
      <PageBack selfPath="/ten-commandments" fallback={{ href: "/book/exodus", label: "Exodus", origin: "book" }} />
      <SetPalette palette={paletteForBookSlug("exodus")} />
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/book/exodus">Exodus</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">The Ten Commandments</span>
      </nav>
      <SectionHeader
        className="hub-hero-band"
        eyebrow={<span className="pill">Exodus 20</span>}
        title="The Ten Commandments"
        subtitle="Spoken at Mount Sinai, in the BSB"
      />
      <SinaiBand />
      <TenCommandmentsSet preface={prefaceText()} texts={COMMANDMENTS.map(commandmentText)} />
      <p className="cmd-back-links">
        <Link href="/scene/exodus-the-ten-commandments" className="hub-link" data-testid="commandments-scene-link">
          Open the scene The Ten Commandments
        </Link>
        <Link href="/collection" className="hub-link">My Album</Link>
        <Link href="/book/exodus" className="hub-link">Back to Exodus</Link>
      </p>
    </div>
  );
}
