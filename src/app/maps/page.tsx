import { PageBack } from "@/components/PageBack";
import { AlbumMaps } from "@/components/collection/CollectionExplore";

export const metadata = {
  title: "Maps",
  description: "All the book maps and journey routes, collected in one place.",
};

/** Standalone Maps page: the same list as My Album → Explore → Maps, opening each map in a popup. */
export default function MapsPage() {
  return (
    <div className="collection-wrap maps-page" data-testid="maps-page">
      <PageBack selfPath="/maps" />
      <AlbumMaps standalone />
    </div>
  );
}
