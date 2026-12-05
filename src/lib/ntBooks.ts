/** New Testament books on the home page. Written in our own words; not Scripture text. */
export const NT_SECTIONS = ["Gospels"] as const;
export type NtSection = (typeof NT_SECTIONS)[number];

export interface NtBookSynopsis {
  slug: string;
  name: string;
  section: NtSection;
  synopsis: string;
}

/** Only books with built scenes are listed for now (the Gospel of John is the first New Testament book). */
export const NT_BOOKS: NtBookSynopsis[] = [
  {
    slug: "john",
    name: "John",
    section: "Gospels",
    synopsis:
      "John tells who Jesus is: the Word who was with God and became a man. Through His signs and conversations, John writes so that we may believe and have life in His name.",
  },
  {
    slug: "luke",
    name: "Luke",
    section: "Gospels",
    synopsis:
      "Luke writes a careful, orderly account of Jesus' life, showing that He came for everyone — the poor, the outsider, and the forgotten. You can read all 24 chapters and listen to chapters 1–12.",
  },
];

export const NT_BOOK_COUNT = NT_BOOKS.length;
