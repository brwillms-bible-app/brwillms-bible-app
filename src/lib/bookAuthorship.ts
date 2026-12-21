import type { BookIntro } from "@/lib/content";
import { getRawBookIndex, listBookSlugs } from "@/lib/books";

/** Two short background-commentary lines on Book at a Glance (not Scripture). */
export interface BookAuthorship {
  /** Author plus context, e.g. who wrote it and for whom. */
  writtenBy: string;
  /** Dating and how the book was preserved or transmitted. */
  transmitted: string;
}

/**
 * Concise, mainstream-hedged wording for every book hub.
 * Built from books.json / book-index `author` and `written`, plus short context
 * and transmission notes where those fields were missing or too brief.
 */
export const BOOK_AUTHORSHIP: Record<string, BookAuthorship> = {
  genesis: {
    writtenBy: "Traditionally Moses, writing for the people leaving Egypt.",
    transmitted:
      "Likely written around 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  exodus: {
    writtenBy: "Traditionally Moses, writing for Israel after the LORD brought them out of Egypt.",
    transmitted:
      "Traditionally around 1440–1400 BC (many scholars favor a later date); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  leviticus: {
    writtenBy: "Traditionally Moses; the book presents the LORD speaking to Moses from the Tent of Meeting.",
    transmitted:
      "Set at Mount Sinai after the exodus (exact dates are debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  numbers: {
    writtenBy: "Traditionally Moses, writing about Israel’s years in the wilderness.",
    transmitted:
      "Traditionally around the 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  deuteronomy: {
    writtenBy: "Traditionally Moses, giving Israel’s last words before they enter the land.",
    transmitted:
      "Traditionally around the 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  joshua: {
    writtenBy: "The author is not named; the book is traditionally associated with Joshua and later scribes.",
    transmitted:
      "Likely written after Israel entered the land (the date is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  judges: {
    writtenBy: "The author is not named; the book is traditionally linked to later Israelite scribes.",
    transmitted:
      "It tells of the days after Joshua and before the kings (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  ruth: {
    writtenBy: "The author is unknown; the story is set in the days of the judges.",
    transmitted:
      "The exact date of writing is not known; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-samuel": {
    writtenBy: "The author is not named; traditionally linked to prophets such as Samuel, Nathan, and Gad.",
    transmitted:
      "It covers the days of Samuel, Saul, and David (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "2-samuel": {
    writtenBy: "The author is not named; traditionally linked to prophets such as Nathan and Gad, continuing David’s story.",
    transmitted:
      "It covers David’s reign (the date of writing is uncertain); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-kings": {
    writtenBy: "The author is not named; traditionally associated with later prophetic scribes.",
    transmitted:
      "It tells of Solomon and the divided kingdoms (the date of writing is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  luke: {
    writtenBy: "Luke, a doctor and travel companion of Paul, writing for Theophilus and the wider church.",
    transmitted:
      "Likely written around AD 60 (some date it later); copied in the early churches and preserved in the New Testament.",
  },
  john: {
    writtenBy: "Traditionally John, one of Jesus’ twelve disciples, writing so that readers may believe.",
    transmitted:
      "Likely written around AD 85–95; copied in the early churches and preserved in the New Testament.",
  },
  matthew: {
    writtenBy: "Traditionally Matthew (Levi), the tax collector called to be one of the Twelve, writing especially for readers steeped in Israel’s Scriptures.",
    transmitted:
      "Likely written around AD 60–85; preserved in early Greek manuscripts and placed first in the New Testament.",
  },
  mark: {
    writtenBy: "Traditionally John Mark, drawing on the eyewitness preaching of Peter.",
    transmitted:
      "Likely written around AD 55–68; preserved in early Greek manuscripts and counted among the four Gospels.",
  },
  acts: {
    writtenBy: "Luke, the physician and travel companion of Paul, writing volume two of his account for Theophilus and the wider church.",
    transmitted:
      "Likely written around AD 62–85; preserved in early Greek manuscripts and placed directly after the four Gospels.",
  },
  "2-kings": {
    writtenBy: "The author is not named; traditionally associated with later prophetic scribes.",
    transmitted:
      "It traces Israel and Judah through the fall of Samaria and Jerusalem (the date of writing is debated); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  "1-chronicles": {
    writtenBy: "The author is not named; Jewish tradition links Chronicles with Ezra or a post-exilic priestly scribe drawing on royal and prophetic records.",
    transmitted:
      "Likely compiled after the return from Babylonian exile (c. 5th century BC); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  ezra: {
    writtenBy: "Historically attributed to Ezra the priest and scribe, drawing on royal Persian decrees, temple records, and his own memoirs.",
    transmitted:
      "Compiled in the mid-5th century BC after the return from Babylonian exile; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  nehemiah: {
    writtenBy: "Largely drawn from Nehemiah's own first-person memoirs (Nehemiah 1:1), preserved alongside Ezra as a unified Ezra–Nehemiah scroll in Hebrew tradition.",
    transmitted:
      "Compiled in the late 5th century BC after Jerusalem's walls were rebuilt under Artaxerxes I; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  esther: {
    writtenBy: "The author is not named; the vivid Susa court details point to a Jewish writer familiar with 5th-century BC Persian administration.",
    transmitted:
      "Set during the reign of King Xerxes (486–465 BC) and preserved in the Hebrew Scriptures alongside the annual remembrance of Purim.",
  },
  job: {
    writtenBy: "Anonymous inspired Hebrew wisdom poet; traditionally associated with Moses or a sage of the Solomonic era.",
    transmitted:
      "Set in the patriarchal era, though its date of writing is debated; copied by scribes and preserved in the Hebrew Scriptures, with fragments among the Dead Sea Scrolls.",
  },
  psalms: {
    writtenBy:
      "A five-book anthology led by King David (73 psalms), alongside Asaph, the Sons of Korah, Solomon, Moses, Heman, and Ethan.",
    transmitted:
      "Composed across roughly a millennium from Moses to the post-exilic Temple, gathered into five books and preserved in the Hebrew Scriptures.",
  },
  proverbs: {
    writtenBy: "Primarily King Solomon (Proverbs 1:1; 10:1; 25:1), with sayings of the wise, Agur, and King Lemuel, some compiled by Hezekiah’s scribes.",
    transmitted:
      "Rooted in Solomon's reign (10th century BC), expanded by Hezekiah's royal scribes (late 8th century BC), and preserved in Israel's Wisdom Literature.",
  },
  ecclesiastes: {
    writtenBy: "The Teacher (Qoheleth, 'the son of David, king in Jerusalem'), traditionally identified with King Solomon in his reflective later years, framed by an inspired wisdom scribe.",
    transmitted:
      "Date of writing is debated (tenth to third century BC); copied by scribes and preserved in the Hebrew Scriptures, with Dead Sea Scrolls fragments.",
  },
  "song-of-solomon": {
    writtenBy: "Associated with King Solomon in its opening title ('Solomon's Song of Songs,' 1:1), reflecting Israel's royal wisdom and lyric tradition.",
    transmitted:
      "Rooted in Israel's united-kingdom era (c. 10th century BC) and preserved in the Hebrew Scriptures, including four Dead Sea Scrolls manuscripts from Qumran.",
  },
  isaiah: {
    writtenBy: "Isaiah son of Amoz, court prophet of Judah across the reigns of Uzziah, Jotham, Ahaz, and Hezekiah (Isaiah 1:1).",
    transmitted: "Composed in the late 8th–early 7th century BC, copied by scribes (including the complete Great Isaiah Scroll 1QIsa^a from Qumran, c. 125 BC), and preserved in the Hebrew Scriptures.",
  },
  jeremiah: {
    writtenBy: "The prophet Jeremiah (with his scribe Baruch, Jeremiah 36:4), ministering in Judah from Josiah’s reign to the fall of Jerusalem (627–586 BC).",
    transmitted:
      "Prophesied across c. 627–586 BC and compiled after King Jehoiachin's release in 561 BC; copied by scribes and preserved in the Hebrew Scriptures.",
  },
  lamentations: {
    writtenBy: "Not named in the book; traditionally attributed to the prophet Jeremiah mourning the destruction of Jerusalem in 586 BC.",
    transmitted:
      "Composed shortly after the Babylonian destruction of Jerusalem (586 BC), preserved in the Writings (Megilloth), and attested among the Dead Sea Scrolls (3QLam, 4QLam, 5QLam).",
  },
  ezekiel: {
    writtenBy: "Ezekiel son of Buzi, a Zadokite priest and prophet deported to Babylonia with King Jehoiachin in 597 BC (Ezekiel 1:1–3).",
    transmitted:
      "Dated visions spanning 593–571 BC by the Chebar Canal, compiled into 48 chapters and preserved in the Hebrew Scriptures (including Masada and Qumran scrolls).",
  },
  "daniel": {
    writtenBy: "Centered on Daniel, a Judean exile in Babylon and Persia (sixth century BC); scholars debate its final date of composition.",
    transmitted:
      "Written in Hebrew and Aramaic; preserved in the Hebrew Scriptures and attested by multiple Dead Sea Scrolls manuscripts from Qumran.",
  },
  hosea: {
    writtenBy: "Hosea son of Beeri (Hosea 1:1), a prophet to the northern kingdom of Israel; later disciples or scribes may have preserved and arranged his oracles.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  joel: {
    writtenBy: "Joel son of Pethuel (Joel 1:1); the date of his ministry in Judah is debated.",
    transmitted:
      "Preserved among the Twelve Minor Prophets, copied by scribes, and attested in Dead Sea Scrolls copies of the Minor Prophets (4QXIIc, 4QXIIg) and the Wadi Murabba'at scroll (Mur 88).",
  },
  amos: {
    writtenBy: "Amos, a shepherd and tender of sycamore-fig trees from Tekoa in Judah, whom the LORD took from following the flock to prophesy to Israel (Amos 1:1; 7:14–15).",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  obadiah: {
    writtenBy: "Obadiah ('servant of the LORD'), a prophet otherwise unknown in Scripture; the book opens, 'This is the vision of Obadiah' (Obadiah 1:1).",
    transmitted:
      "The shortest Old Testament book, preserved among the Twelve Minor Prophets and attested by Dead Sea Scrolls manuscripts.",
  },
  jonah: {
    writtenBy: "Anonymous narrative about Jonah son of Amittai (Jonah 1:1), the prophet from Gath-hepher in the days of Jeroboam II of Israel (2 Kings 14:25); the date and author are debated.",
    transmitted:
      "Set in the 8th century BC; preserved among the Book of the Twelve (Minor Prophets) and attested in Dead Sea Scrolls and Judean Desert copies of the Twelve (4QXIIa, 4QXIIg, Mur 88).",
  },
  micah: {
    writtenBy: "Micah the Moreshite (Micah 1:1), a prophet from Moresheth in the Judean Shephelah; later disciples or scribes may have preserved and arranged his oracles.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes in the Hebrew Scriptures and attested by Dead Sea Scrolls fragments.",
  },
  nahum: {
    writtenBy: "Nahum the Elkoshite (Nahum 1:1); nothing else is recorded about him, and the location of Elkosh is uncertain.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes and attested by the Dead Sea Scrolls Pesher Nahum (4Q169).",
  },
  habakkuk: {
    writtenBy: "Habakkuk the prophet (Habakkuk 1:1; 3:1), usually dated to the late seventh century BC as Babylon rose to power.",
    transmitted:
      "Preserved among the Twelve Minor Prophets; copied by scribes and attested by the Qumran Pesher Habakkuk (1QpHab) from the Dead Sea Scrolls.",
  },
  "2-chronicles": {
    writtenBy: "Anonymous post-exilic chronicler (traditionally associated with Ezra), retelling Judah’s history from Solomon’s temple to Cyrus’s decree.",
    transmitted:
      "Compiled after the return from Babylon (fifth–fourth century BC); copied by scribes and preserved in the Hebrew Scriptures.",
  },
  zephaniah: {
    writtenBy: "Zephaniah son of Cushi, traced back four generations to Hezekiah; the book opens, 'This is the word of the LORD that came to Zephaniah son of Cushi' (Zephaniah 1:1).",
    transmitted:
      "Dated 'in the days of Josiah son of Amon king of Judah' (late 7th century BC); copied by scribes and preserved among the Twelve Minor Prophets, attested in the Qumran scrolls 4QXII-b, 4QXII-c and 4QXII-g, the Zephaniah commentaries 1QpZeph and 4QpZeph, and the Wadi Murabba'at scroll Mur 88.",
  },
  haggai: {
    writtenBy: "Haggai the prophet, called ‘the messenger of the LORD’ (Haggai 1:13); his messages are precisely dated to the second year of King Darius, and Ezra 5:1 and 6:14 name him alongside Zechariah.",
    transmitted:
      "Delivered in 520 BC to the returned community in Jerusalem; copied by scribes and preserved among the Twelve Minor Prophets, attested in the Qumran scroll 4QXIIᵇ and the Wadi Murabba‘at scroll Mur 88.",
  },
  zechariah: {
    writtenBy: "The prophet Zechariah son of Berechiah, the son of Iddo (1:1), writing to the returned exiles rebuilding Jerusalem.",
    transmitted:
      "Dated visions begin in 520–518 BC under Darius I; preserved among the Book of the Twelve in the Dead Sea Scrolls (4QXIIe, 8HevXIIgr, Mur 88) and Masoretic Text.",
  },
  malachi: {
    writtenBy: "Malachi, whose name means ‘my messenger’ (Malachi 1:1); nothing else is recorded about him, and some readers take the name as a title.",
    transmitted:
      "Probably written in the fifth century BC, after the Second Temple was rebuilt, and preserved as the last book of the Twelve (Minor Prophets); attested in the Qumran scroll 4QXIIᵃ (c. 150–125 BC) and the Wadi Murabba‘at scroll (Mur 88).",
  },
  romans: {
    writtenBy: "Paul the Apostle (Romans 1:1), dictated to his scribe Tertius in Corinth (Romans 16:22) and likely carried to Rome by Phoebe of Cenchreae (Romans 16:1–2).",
    transmitted:
      "Written around AD 57 during Paul's winter stay in Corinth before carrying the relief gift to Jerusalem; copied early across the Mediterranean churches and preserved in Papyrus 46 (c. AD 175–225) and the major fourth-century codices.",
  },
  "1-corinthians": {
    writtenBy: "The apostle Paul, joined in the opening greeting by 'our brother Sosthenes' (1:1), writing from Ephesus to the church in Corinth.",
    transmitted:
      "Written around AD 53–55; explicitly quoted by Clement of Rome around AD 96 (1 Clement 47) and preserved nearly intact in Papyrus 46 (P46, c. AD 175–225).",
  },
  "2-corinthians": {
    writtenBy: "Paul the Apostle, writing together with Timothy our brother (2 Corinthians 1:1).",
    transmitted:
      "Written from Macedonia around AD 55–56 ahead of Paul’s third visit to Corinth; preserved in Papyrus 46 (c. AD 175–225) and early Greek manuscripts.",
  },
  galatians: {
    writtenBy: "The Apostle Paul, writing to the churches of Galatia and signing the closing section in his own large handwriting (Galatians 1:1; 6:11).",
    transmitted:
      "Written likely in AD 48–49 or the early 50s and copied early among Paul’s collected letters; virtually the entire text survives in Papyrus P46 (c. AD 200).",
  },
  ephesians: {
    writtenBy: "Paul the Apostle, writing as a prisoner of Christ Jesus in Rome (Ephesians 1:1; 3:1; 6:20), carried to Ephesus and Asia Minor by Tychicus (Ephesians 6:21–22).",
    transmitted:
      "Written around AD 60–62 during Paul's first Roman house arrest and circulated among Ephesus and neighboring churches in Roman Asia; preserved in Papyrus 46 (c. AD 175–225) and the major fourth-century codices.",
  },
  philippians: {
    writtenBy: "Paul the Apostle, writing with Timothy from Roman custody (Philippians 1:1, 13) and likely carried home to Philippi by Epaphroditus (Philippians 2:25–28).",
    transmitted:
      "Written around AD 60–62 during Paul's Roman house arrest; echoed early by Polycarp of Smyrna (c. AD 110–135) and preserved nearly intact in Papyrus 46 (c. AD 175–225) and the major fourth-century codices.",
  },
  colossians: {
    writtenBy: "The apostle Paul, joined in the opening greeting by 'Timothy our brother' (1:1), writing in chains (4:3, 18) to the believers in Colossae.",
    transmitted:
      "Written around AD 60–62 during Paul's Roman imprisonment; preserved almost intact in Papyrus 46 (P46, c. AD 175–225) and quoted by Justin Martyr, Irenaeus, and Tertullian.",
  },
  "1-thessalonians": {
    writtenBy: "The apostle Paul, joined in the opening greeting by Silvanus (Silas) and Timothy (1:1), writing from Corinth to the young church in Thessalonica.",
    transmitted:
      "Written around AD 50–51—one of the earliest surviving New Testament letters; preserved in early papyri P46 (c. AD 175–225) and P65 (3rd century AD) as well as the 4th-century codices.",
  },
  "2-thessalonians": {
    writtenBy: "Paul the Apostle, joined by Silvanus (Silas) and Timothy (2 Thessalonians 1:1), with the closing greeting in Paul’s own hand (3:17).",
    transmitted:
      "Written from Corinth around AD 51–52, probably only months after 1 Thessalonians, and carried to the church in Thessalonica; preserved in early manuscripts of Paul’s letters and the major fourth-century codices.",
  },
  "1-timothy": {
    writtenBy: "Paul the Apostle, writing to Timothy, his true child in the faith, whom he left in charge of the church at Ephesus (1 Timothy 1:1-3).",
    transmitted:
      "Probably written in the mid-60s AD after Paul went on to Macedonia; known to early churches, echoed by Polycarp of Smyrna (early 2nd century), and preserved in the major fourth-century codices.",
  },
  "2-timothy": {
    writtenBy: "Paul the Apostle, writing from his final imprisonment in Rome to Timothy, his beloved child in the faith (2 Timothy 1:1–2, 8, 16–17).",
    transmitted:
      "Written around AD 64–67, near the end of Paul's life; echoed by Polycarp of Smyrna (c. AD 110–135) and preserved in Codex Sinaiticus and Codex Alexandrinus (4th–5th century), since the Pastoral Letters are missing from the surviving leaves of Papyrus 46.",
  },
  titus: {
    writtenBy: "The apostle Paul, writing to Titus, his 'true child in our common faith' (1:1, 4), whom he had left in Crete to set the churches in order (1:5).",
    transmitted:
      "Written around AD 62–66; Papyrus 32 (P32, late 2nd century) preserves Titus 1:11–15 and 2:3–8, and the letter was received among Paul's letters by the early church.",
  },
  philemon: {
    writtenBy: "The apostle Paul, joined in the opening greeting by 'Timothy our brother' (1:1), writing as 'a prisoner of Christ Jesus' (1:1, 9) to Philemon and the church that met in his house.",
    transmitted:
      "Written around AD 60–62 during Paul's Roman imprisonment; preserved in Papyrus 46 (c. AD 175–225) and in the fragment Papyrus 87 (early 3rd century), and received among Paul's letters by the early church.",
  },
  hebrews: {
    writtenBy: "Unknown. Hebrews never names its writer; early Christians suggested Paul, Barnabas, Apollos, and others, and Origen concluded that who wrote it 'in truth God knows.'",
    transmitted:
      "Probably written in the AD 60s; quoted extensively by Clement of Rome (c. AD 95–96), preserved in Papyrus 46 (c. AD 200), and received into the New Testament.",
  },
  james: {
    writtenBy: "James, 'a servant of God and of the Lord Jesus Christ' (James 1:1), traditionally James the brother of the Lord, a leader of the Jerusalem church (Acts 15:13; 21:18; Galatians 1:19).",
    transmitted:
      "Probably written in the AD 40s or 50s, before James's death in AD 62 (Josephus, Antiquities 20.9.1); circulated among Jewish believers of the Dispersion, preserved in early papyri from Oxyrhynchus (P20 and P23, 3rd century) and in Codex Sinaiticus and Codex Vaticanus (4th century).",
  },
  "1-peter": {
    writtenBy: "The apostle Peter, who calls himself 'an apostle of Jesus Christ' (1:1) and 'a fellow elder, a witness of Christ's sufferings' (5:1), writing through Silvanus (5:12) to believers scattered across Asia Minor.",
    transmitted:
      "Written around AD 62–64, likely from Rome ('Babylon', 5:13); Papyrus 72 (Bodmer VII/VIII, 3rd–4th century) preserves 1 Peter nearly complete, and the letter was known to early writers such as Polycarp and received among the New Testament letters.",
  },
  "2-peter": {
    writtenBy: "Simon Peter, 'a servant and apostle of Jesus Christ' (1:1), an eyewitness of Christ's majesty on the holy mountain (1:16–18), writing near the end of his life (1:14).",
    transmitted:
      "Written around AD 64–68; Papyrus 72 (P72, Bodmer VIII, 3rd–4th century) is the oldest surviving copy of 2 Peter, and the letter was received into the New Testament canon.",
  },
  "1-john": {
    writtenBy: "Traditionally John, one of Jesus' twelve disciples, writing as an aged eyewitness of the Word of life (1:1–3); the letter itself does not name its author.",
    transmitted:
      "Likely written around AD 85–95, late in the first century; Polycarp's Letter to the Philippians (c. AD 110–135) echoes 1 John 4:2–3, and Papyrus P9 (3rd century) preserves 1 John 4:11–17.",
  },
  "2-john": {
    writtenBy: "'The elder' (2 John 1:1), traditionally identified as the apostle John, writing to 'the chosen lady and her children.'",
    transmitted:
      "Likely written in the late 1st century AD (c. AD 85–95), probably from Ephesus; quoted by Irenaeus (c. AD 180), preserved in Codex Sinaiticus and Codex Vaticanus (4th century), and received among the Catholic Epistles.",
  },
  "3-john": {
    writtenBy: "The Elder (3 John 1:1), traditionally identified as John the apostle, writing to his beloved friend Gaius.",
    transmitted:
      "Likely written around AD 85–95 among the churches of Roman Asia; known to Origen and Eusebius among the letters of John, and preserved in Codex Sinaiticus and Codex Vaticanus (4th century).",
  },
  jude: {
    writtenBy: "Jude, 'a servant of Jesus Christ and a brother of James' (Jude 1:1), counted among the brothers of Jesus (Matthew 13:55).",
    transmitted:
      "Probably written around AD 60–80; listed in the Muratorian Fragment and commented on by Clement of Alexandria (late 2nd century), preserved early in Papyrus P72 (c. AD 300) and in Codex Sinaiticus and Codex Vaticanus (4th century).",
  },
  revelation: {
    writtenBy: "John, a servant of Jesus exiled on the island of Patmos (Revelation 1:1, 9), traditionally identified with the apostle John.",
    transmitted:
      "Most early witnesses (such as Irenaeus, c. AD 180) date Revelation to c. AD 95 near the end of Domitian's reign; preserved in early papyri including P98 (2nd c.) and P47 (3rd c.) and received as the closing book of the New Testament.",
  },
};

const OT_FALLBACK_TRANSMISSION =
  "The date of writing is uncertain; copied by scribes and preserved in the Hebrew Scriptures.";
const NT_FALLBACK_TRANSMISSION =
  "The date of writing is uncertain; copied in the early churches and preserved in the New Testament.";

function fallbackFromIntro(slug: string, intro?: BookIntro): BookAuthorship | undefined {
  const author = intro?.author?.trim();
  const written = intro?.written?.trim();
  if (!author && !written) return undefined;
  const testament = intro?.testament ?? getRawBookIndex(slug)?.intro.testament ?? "";
  const isNt = /new testament/i.test(testament);
  return {
    writtenBy: author ? (author.endsWith(".") ? author : `${author}.`) : "The author is not named in the book.",
    transmitted: written
      ? /copied|preserved|scribes|churches/i.test(written)
        ? written
        : `${written.replace(/\.$/, "")}; ${isNt ? "copied in the early churches and preserved in the New Testament." : "copied by scribes and preserved in the Hebrew Scriptures."}`
      : isNt
        ? NT_FALLBACK_TRANSMISSION
        : OT_FALLBACK_TRANSMISSION,
  };
}

/** Authorship lines for a book hub, or undefined if none can be formed. */
export function authorshipFor(slug: string, intro?: BookIntro): BookAuthorship | undefined {
  return BOOK_AUTHORSHIP[slug] ?? fallbackFromIntro(slug, intro ?? getRawBookIndex(slug)?.intro);
}

/** Every known book slug with its two commentary lines (for review and tests). */
export function allAuthorshipLines(): { slug: string; name: string; writtenBy: string; transmitted: string }[] {
  return listBookSlugs()
    .map((slug) => {
      const book = getRawBookIndex(slug);
      const lines = authorshipFor(slug, book?.intro);
      return lines
        ? { slug, name: book?.name ?? slug, writtenBy: lines.writtenBy, transmitted: lines.transmitted }
        : undefined;
    })
    .filter((row): row is { slug: string; name: string; writtenBy: string; transmitted: string } => Boolean(row));
}
