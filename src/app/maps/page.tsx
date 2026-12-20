import { MapsSectionsPage } from "@/components/maps/MapsSectionsPage";
import "./maps-sections.css";

export const metadata = {
  title: "Maps",
  description: "All the book maps and journey routes, collected in one place.",
};

/** Standalone Maps page: Bible sections with expandable book rows, opening each map in a popup. */
export default function MapsPage() {
  return (
    <div className="collection-wrap maps-page" data-testid="maps-page">
      <MapsSectionsPage />
    </div>
  );
}
