"use client";

import { GENESIS_10_REGIONS } from "@/lib/scenes/genesisExtras";
import { MapLegend } from "@/components/MapLegend";

/** Genesis 10 regions of Shem, Ham, and Japheth, in the map-panel card style. */
export function NationsMap() {
  return (
    <section className="card map nations-map" data-testid="nations-map" aria-labelledby="nations-map-heading">
      <h3 id="nations-map-heading">🗺️ Where Noah&apos;s families spread</h3>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="nations-map-img"
        src="/art/table-of-nations.svg"
        alt="Map of the lands of Japheth to the north, Ham to the south and west, and Shem to the east"
      />
      <MapLegend
        className="nations-map-legend"
        showTapNote={false}
        speech={{
          title: "Where Noah's families spread",
          context: "Map of the lands of Japheth to the north, Ham to the south and west, and Shem to the east.",
          keys: GENESIS_10_REGIONS.map((region) => ({
            label: region.son,
            detail: [region.summary, region.peoples.map((p) => p.name).join(", "), region.refs].filter(Boolean).join(" "),
          })),
        }}
      >
        <ul className="nations-legend">
          {GENESIS_10_REGIONS.map((region) => (
            <li key={region.son} style={{ ["--region" as string]: region.color }} data-testid="nations-region">
              <strong>
                <span className="nations-swatch" aria-hidden="true" /> {region.son}
              </strong>
              <span>{region.summary}</span>
              <span className="nations-peoples">{region.peoples.map((p) => p.name).join(" · ")}</span>
              <span className="family-tree-ref">{region.refs}</span>
            </li>
          ))}
        </ul>
      </MapLegend>
      <p className="fineprint">
        Regions follow traditional identifications and are approximate. Coastlines: Natural Earth (public domain).
      </p>
    </section>
  );
}
