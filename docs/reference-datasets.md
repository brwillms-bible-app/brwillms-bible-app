# Open-licensed biblical reference datasets

Guide for seeding and cross-checking Emmaus content (Go Deeper prompts, landmark promises, character bios, timelines, map coordinates) against **open-licensed or public-domain** biblical reference data. It supports the accuracy-audit step in `docs/book-definition-of-done.md`.

Verified 18 Dec 2026 by reading each project's repository, README, LICENSE and data files directly. Record counts are what the files held on that date. Re-check a license before importing a new snapshot, because projects can change terms.

## Copyright boundary (read first)

- **Allowed for automated seeding or verification:** datasets released under an open license (CC BY or CC BY-SA, with the attribution the license requires) and public-domain works.
- **Not allowed:** scraping, copying or paraphrasing commercial or copyrighted study material into Emmaus. That includes Enduring Word commentary, Blue Letter Bible study notes and commentary, Bible Gateway study notes, and modern copyrighted commentaries, atlases and dictionaries. A person may read these for background, but none of their text, structure or selections goes into prompts, cards or data.
- **Scripture quotations inside open datasets are not automatically open.** OpenBible pages quote the ESV (© Crossway), and dataset verse text may be KJV or another translation. Emmaus quotes the BSB; never lift verse text from these datasets. Take the facts (references, coordinates, relationships) and write our own wording.
- **Facts vs. text:** references, coordinates, names and relationships are facts we can use. Descriptions, summaries and bios in a dataset are text. Use them to check our facts, and don't paste them into Emmaus.
- **AI-generated fields:** Theographic's `Definitions.csv` and some STEPBible descriptions (TIPNR) are AI-generated per their own documentation. Treat them as hints only, never as an authority.

## Verified datasets

| Name | Repo / URL | License and attribution requirement | Best Emmaus use |
|---|---|---|---|
| **Theographic Bible Metadata** | https://github.com/robertrouse/theographic-bible-metadata (JSON in `json/`, CSV in `CSV/`, GeoJSON in `geo/`) | **CC BY-SA 4.0.** Credit Theographic and link the repo. Share-alike applies to adapted database material we redistribute. Also credit the original sources it lists in `docs/data-source-bibliography.md`. | **People / timelines / maps.** `people.json` (3,068 records: names, family links, groups), `places.json` (1,296: coordinates, types, other names), `events.json` (501: dated events with participants and locations), `peopleGroups.json`, `books.json` (66 books of the Protestant canon), plus an Easton table. Verse links tie verses to people, places and events. |
| **OpenBible.info Bible Geocoding** | https://github.com/openbibleinfo/bible-geocoding-data (listed as `openbibleinfo/Bible-Geocoding-Data`); browse at https://www.openbible.info/geo/ | **CC BY 4.0** for the data. Geometry derived from OpenStreetMap is **ODbL 1.0**. Location images have their own licenses, so don't reuse them without checking. | **Maps.** Every identifiable place in the Protestant Bible, with candidate modern locations, confidence in each identification, and verse references. Use it to set or confirm map coordinates and to flag uncertain identifications. |
| **OpenBible.info Cross References** | https://www.openbible.info/labs/cross-references/ (download: https://a.openbible.info/data/cross-references.zip, about 340,000 references, derived mostly from the Treasury of Scripture Knowledge) | Site states: "Unless otherwise indicated, all content is licensed under a Creative Commons Attribution License" (links CC BY 4.0). Credit OpenBible.info. No GitHub repo. | **Go Deeper cross-references.** Ranked verse-to-verse links (with vote weights) to suggest related passages for a scene or a promise. |
| **OpenBible.info Topical Bible** | https://www.openbible.info/topics/ (downloads: https://a.openbible.info/data/topic-scores.zip, https://a.openbible.info/data/topic-votes.txt) | Same site-wide CC BY statement. Credit OpenBible.info. | **Promises / topics.** Topic-to-verse lists (for example covenant, promise) to find candidate landmark-promise passages. These are crowd-shaped lists, so confirm each verse in the BSB. |
| **STEPBible Data** (Tyndale House / STEPBible.org) | https://github.com/STEPBible/STEPBible-Data (no LICENSE file; the README and file headers state CC BY 4.0) | **CC BY 4.0.** Credit "STEP Bible" with a link to www.STEPBible.org. Record any changes. **Exception:** `TTESV` (ESV translation tags) is marked **CC BY-NC**, so don't use it. | **Proper names / people / lexical checks.** `TIPNR` (Translators Individualised Proper Names with all References) separates people and places that share a name, lists every reference, gives parents, partners, siblings and offspring, and gives place geolocation based on OpenBible. The lexicons (TBESH, TBESG) and tagged texts help check word meanings. |
| **Treasury of Scripture Knowledge cross-references (phrase-level)** | https://github.com/CrossReferences-org/bible-cross-references (JSON and TSV, with BSB and KJV anchors) | Repo: **CC BY 4.0**. The underlying TSK (19th century) is public domain. Credit CrossReferences-org. | **Go Deeper cross-references.** Phrase-level TSK links with BSB anchors, which suits Emmaus because we quote the BSB. |
| **Nave's Topical Bible (1896) + Torrey's New Topical Textbook (1897)** | https://github.com/neuu-org/bible-topics-dataset (5,745 topics; original CCEL XML included) | Repo: **CC BY 4.0** (see its NOTICE). The source works are public domain by age. Credit "Bible Topics Dataset by NEUU". | **Promises / topics.** Classic topic indexes (promise, covenant, and so on) with normalized references, for finding and checking landmark promises. |
| **Easton's Bible Dictionary (1897)** | Included in Theographic (`json/easton.json`, `CSV/Easton.csv`); also https://github.com/neuu-org/bible-dictionary-dataset (Easton, Smith 1863, Hastings, Hitchcock) and https://github.com/garydavenport73/eastons-bible-dictionary-json | Easton's text is public domain (1897). NEUU dictionary dataset: source dictionaries public domain, dataset CC BY 4.0. The garydavenport73 repo has an MIT LICENSE file; its README says the text is public domain. | **People / places checks.** Short public-domain background on people and places to verify bios. Paraphrase; don't paste 19th-century wording into cards. |

### Notes per dataset

- **Theographic:** There is no separate "periods" table. The timeline is the `events` table. The README says 3,067 people, 1,298 places and 450 events; the JSON files held 3,068, 1,296 and 501 on the verification date. Event dates and people's birth and death years follow Floyd Nolen Jones's chronology (built on Ussher), and Acts dates follow Todd Atwood. Treat them as one traditional chronology, not settled fact, and keep Emmaus timelines consistent with whatever chronology a book already uses. Years use ISO astronomical numbering (4004 BC is stored as `-4003`). Check `data-quality/` for known issues. Because of share-alike, prefer using Theographic as a **cross-check**; if we ship adapted Theographic data, it must be released under CC BY-SA 4.0 with attribution.
- **OpenBible Geocoding:** Places with several candidate locations or low confidence should go on Emmaus maps only after a person reviews them. If we ever redistribute map geometry derived from OpenStreetMap, keep it under ODbL, separate from the CC BY data.
- **STEPBible:** TIPNR names follow ESV spellings (or KJV where ESV doesn't treat the word as a name), so match names to BSB spellings by reference, not by string. Its AI-written descriptions are not an authority. TIPNR has no pronunciation field; the lexicons give transliteration and meaning, not English pronunciation. Emmaus pronunciation rules (for example Job with a long O) still apply.
- **OpenBible cross-references and topics:** Both are ranked by votes. A high vote means popular, not necessarily the best fit for a scene.

## Recommended workflow

### Go Deeper prompts
1. For each scene, list its BSB verse range.
2. Pull candidate cross-references for those verses from OpenBible Cross References and the CrossReferences-org TSK (BSB anchors). Keep the top-ranked links and drop any whose context doesn't fit the scene.
3. Use Theographic verse links to see which people, places and events the passage mentions, so a prompt can point to a related person or event.
4. Write the prompt in our own words as a question grounded in the BSB text, and cite the BSB reference. Don't copy dataset commentary or wording.
5. Log which dataset and reference supported each prompt in the book's accuracy notes.

### Landmark promises
1. Find candidate passages with Nave's/Torrey's topics (promise, covenant, oath) and OpenBible topics.
2. Confirm each candidate in the **BSB text**: the verse must actually state a promise of God. Follow the Definition of Done rule: `promisesRequired` with curated landmark promises grounded in exact BSB quotes, or `promisesRequired: false` with no padding.
3. Use cross-references to link a promise to its later fulfilment (for example, an Old Testament promise and its New Testament fulfilment) when that helps the card.
4. Record the BSB reference and the dataset(s) used to find the candidate.

### Accuracy audits (people, timelines, maps)
- **Characters:** Check names, family relationships and whether two same-named people are distinct against STEPBible TIPNR and Theographic `people.json`. Check bios against Easton/Smith, then against the BSB text, which wins in any conflict.
- **Timelines:** Compare event order and participants with Theographic `events.json`, noting its Jones/Ussher chronology. Flag conflicts for review instead of silently changing a book's dates.
- **Maps:** Check coordinates and place identifications against OpenBible Geocoding first, then Theographic `places.json` and TIPNR geolocation. Review any place with competing identifications or low confidence.
- **Record the result** in the per-book sign-off: dataset, snapshot or date checked, and any conflicts and how they were resolved.

## Attribution to keep

If Emmaus ships data derived from these sources, keep a credits note listing each source used, for example:

- Theographic Bible Metadata by Robert Rouse (https://github.com/robertrouse/theographic-bible-metadata), CC BY-SA 4.0.
- OpenBible.info (https://www.openbible.info/), CC BY 4.0.
- STEP Bible (https://www.STEPBible.org), CC BY 4.0.
- CrossReferences.org TSK cross-references (https://github.com/CrossReferences-org/bible-cross-references), CC BY 4.0.
- Bible Topics Dataset / Bible Dictionary Dataset by NEUU (https://github.com/neuu-org), CC BY 4.0; Nave's, Torrey's, Easton's and Smith's works are public domain.
