/** New Testament books on the home page. Written in our own words; not Scripture text. */
export const NT_SECTIONS = ["Gospels","The Early Church","Paul's Letters","General Letters","Prophecy"] as const;
export type NtSection = (typeof NT_SECTIONS)[number];

export interface NtBookSynopsis {
  slug: string;
  name: string;
  section: NtSection;
  synopsis: string;
}

/** All 27 New Testament books, in canonical order (Barry, Dec 20, 2026: list every book on Home). */
export const NT_BOOKS: NtBookSynopsis[] = [
  {
    slug: "matthew",
    name: "Matthew",
    section: "Gospels",
    synopsis:
      "Matthew presents Jesus as the promised Messiah and King, fulfilling the Scriptures of Israel. His teaching, from the Sermon on the Mount to the Great Commission, calls disciples of every nation to follow Him.",
  },
  {
    slug: "mark",
    name: "Mark",
    section: "Gospels",
    synopsis:
      "Mark moves quickly through the life of Jesus, showing Him as the Son of God and the Servant who came to give His life as a ransom for many. It invites readers to follow Him with faith and courage.",
  },
  {
    slug: "luke",
    name: "Luke",
    section: "Gospels",
    synopsis:
      "Luke writes a careful, orderly account of Jesus' life, showing that He came for everyone — the poor, the outsider, and the forgotten.",
  },
  {
    slug: "john",
    name: "John",
    section: "Gospels",
    synopsis:
      "John tells who Jesus is: the Word who was with God and became a man. Through His signs and conversations, John writes so that we may believe and have life in His name.",
  },
  {
    slug: "acts",
    name: "Acts",
    section: "The Early Church",
    synopsis:
      "Acts continues Luke's story, showing how the risen Jesus sends the Holy Spirit and how the good news spreads from Jerusalem to Judea, Samaria, and all the way to Rome through ordinary, bold witnesses.",
  },
  {
    slug: "romans",
    name: "Romans",
    section: "Paul's Letters",
    synopsis:
      "Paul explains the gospel clearly: all people need God's grace, and everyone who trusts in Jesus is made right with God. He then shows how this grace shapes a life of love, unity, and hope.",
  },
  {
    slug: "1-corinthians",
    name: "1 Corinthians",
    section: "Paul's Letters",
    synopsis:
      "Paul writes to a divided church in Corinth, calling believers back to the cross, to holy living, and to love. He teaches about worship, spiritual gifts, and the resurrection of Jesus and His people.",
  },
  {
    slug: "2-corinthians",
    name: "2 Corinthians",
    section: "Paul's Letters",
    synopsis:
      "Paul defends his ministry and opens his heart to the Corinthian church. He shows that God's power is made perfect in weakness, and he encourages generous giving and sincere reconciliation.",
  },
  {
    slug: "galatians",
    name: "Galatians",
    section: "Paul's Letters",
    synopsis:
      "Paul insists that people are made right with God by faith in Jesus, not by keeping the law. Set free by grace, believers live by the Spirit and bear the fruit of love, joy, and peace.",
  },
  {
    slug: "ephesians",
    name: "Ephesians",
    section: "Paul's Letters",
    synopsis:
      "Paul celebrates the riches believers have in Christ and the unity of Jews and Gentiles in one family. He calls the church to walk in love, put on the armor of God, and live out the gospel at home.",
  },
  {
    slug: "philippians",
    name: "Philippians",
    section: "Paul's Letters",
    synopsis:
      "From prison, Paul writes a joyful letter thanking the Philippian church. He points to the humility of Christ, urges believers to rejoice in the Lord always, and shares the secret of contentment.",
  },
  {
    slug: "colossians",
    name: "Colossians",
    section: "Paul's Letters",
    synopsis:
      "Paul lifts up the supremacy of Christ, who is the image of the invisible God and the head of the church. Because believers are raised with Him, they are called to set their hearts on things above.",
  },
  {
    slug: "1-thessalonians",
    name: "1 Thessalonians",
    section: "Paul's Letters",
    synopsis:
      "Paul thanks God for a young church's faith, love, and hope. He encourages holy living and comforts believers with the promise that the Lord will come again and gather His people to Himself.",
  },
  {
    slug: "2-thessalonians",
    name: "2 Thessalonians",
    section: "Paul's Letters",
    synopsis:
      "Paul encourages believers facing persecution to stand firm, and he corrects confusion about the day of the Lord. He urges steady work, patient endurance, and confidence in the Lord's faithfulness.",
  },
  {
    slug: "1-timothy",
    name: "1 Timothy",
    section: "Paul's Letters",
    synopsis:
      "Paul writes to Timothy, a young leader in Ephesus, about sound teaching, prayer, and godly leadership in the church. He urges Timothy to guard the faith and pursue godliness with contentment.",
  },
  {
    slug: "2-timothy",
    name: "2 Timothy",
    section: "Paul's Letters",
    synopsis:
      "In his final letter, Paul encourages Timothy to be strong in grace, to guard the good deposit, and to preach the word. He reminds him that all Scripture is God-breathed and useful for teaching.",
  },
  {
    slug: "titus",
    name: "Titus",
    section: "Paul's Letters",
    synopsis:
      "Paul instructs Titus, serving on Crete, to appoint godly elders and teach what is sound. Because God's grace has appeared, believers are called to live self-controlled, upright, and godly lives.",
  },
  {
    slug: "philemon",
    name: "Philemon",
    section: "Paul's Letters",
    synopsis:
      "Paul appeals to Philemon to welcome back Onesimus, a runaway servant, no longer as a servant but as a beloved brother in Christ. It is a short, personal picture of forgiveness and reconciliation.",
  },
  {
    slug: "hebrews",
    name: "Hebrews",
    section: "General Letters",
    synopsis:
      "Hebrews shows that Jesus is greater than angels, Moses, and the old priesthood. As our great high priest, He offered Himself once for all, so believers can draw near to God and hold firmly to hope.",
  },
  {
    slug: "james",
    name: "James",
    section: "General Letters",
    synopsis:
      "James calls believers to live out their faith in everyday life: being quick to listen, caring for people in need, controlling the tongue, and persevering through trials with wisdom from God.",
  },
  {
    slug: "1-peter",
    name: "1 Peter",
    section: "General Letters",
    synopsis:
      "Peter writes to believers scattered and suffering, reminding them of their living hope through the resurrection of Jesus. He calls them to be holy, to love one another, and to stand firm in grace.",
  },
  {
    slug: "2-peter",
    name: "2 Peter",
    section: "General Letters",
    synopsis:
      "Peter urges believers to grow in faith and goodness and warns against false teachers. He assures them that the Lord is patient, not wanting anyone to perish, and points to the promise of new heavens and a new earth.",
  },
  {
    slug: "1-john",
    name: "1 John",
    section: "General Letters",
    synopsis:
      "John writes so that believers may know they have eternal life. He teaches that God is light and God is love, and that those who know Him walk in the light, love one another, and trust His Son.",
  },
  {
    slug: "2-john",
    name: "2 John",
    section: "General Letters",
    synopsis:
      "The elder writes to the chosen lady and her children, encouraging them to walk in truth and love. He warns them to watch out for deceivers who do not acknowledge Jesus Christ coming in the flesh.",
  },
  {
    slug: "3-john",
    name: "3 John",
    section: "General Letters",
    synopsis:
      "The elder writes to Gaius, commending his faithful hospitality toward traveling believers. He encourages supporting those who go out for the sake of the Name, and warns against Diotrephes' pride.",
  },
  {
    slug: "jude",
    name: "Jude",
    section: "General Letters",
    synopsis:
      "Jude urges believers to contend earnestly for the faith that was once for all entrusted to the saints. He warns against ungodly teachers and closes with praise to God, who is able to keep us from stumbling.",
  },
  {
    slug: "revelation",
    name: "Revelation",
    section: "Prophecy",
    synopsis:
      "Revelation records John's visions of the risen Jesus, letters to seven churches, and God's final victory over evil. It promises a new heaven and new earth where God dwells with His people forever.",
  },
];

export const NT_BOOK_COUNT = NT_BOOKS.length;

export function ntBooksBySection(): { section: NtSection; books: NtBookSynopsis[] }[] {
  return NT_SECTIONS.map((section) => ({ section, books: NT_BOOKS.filter((book) => book.section === section) }));
}

export function ntBookAudioPath(slug: string): string {
  return `/audio/nt-books/${slug}.m4a`;
}
