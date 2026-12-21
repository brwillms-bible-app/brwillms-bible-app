import { PageBack } from "@/components/PageBack";
import { MapsStandalone } from "./MapsStandalone";

export const metadata = {
  title: "Maps",
  description: "All the book maps and journey routes, collected in one place.",
};

/** Standalone Maps page: the book maps and journey routes, opening each map in a popup (?map=/#id deep links). */
export default function MapsPage() {
  return (
    <div className="collection-wrap maps-page" data-testid="maps-page">
      <PageBack selfPath="/maps" />
      <MapsStandalone />
    </div>
  );
}
