/** Old Testament book synopses for the home page. Written in our own words; not Scripture text. */
export const OT_SECTIONS = ["Law", "History", "Poetry", "Major Prophets", "Minor Prophets"] as const;
export type OtSection = (typeof OT_SECTIONS)[number];

export interface OtBookSynopsis {
  slug: string;
  name: string;
  section: OtSection;
  /** Kid-friendly 1–2 sentence synopsis, 150–250 characters, not a Scripture quotation. */
  synopsis: string;
}

export const OT_BOOKS: OtBookSynopsis[] = [
  { slug: "genesis", name: "Genesis", section: "Law", synopsis: "The LORD makes a good world and makes people in His image. When they break trust with Him, He still begins a rescue plan through one family, and He keeps every promise He makes." },
  { slug: "exodus", name: "Exodus", section: "Law", synopsis: "The LORD hears His people crying in Egypt and sets them free with a mighty hand. He leads them through the sea, gives them His good commands, and comes to dwell with them." },
  { slug: "leviticus", name: "Leviticus", section: "Law", synopsis: "The LORD is holy, and He shows His people how to live close to Him. He provides a way for sins to be forgiven and teaches them to treat one another with justice and care." },
  { slug: "numbers", name: "Numbers", section: "Law", synopsis: "The LORD leads Israel through the wilderness and stays with them even when they grumble and turn away. He remains faithful, and a new generation is made ready to enter the land." },
  { slug: "deuteronomy", name: "Deuteronomy", section: "Law", synopsis: "Before Israel enters the land, Moses reminds them of all the LORD has done. He calls them to love the LORD with all their heart and to walk in His ways, so they will live and be blessed." },
  { slug: "joshua", name: "Joshua", section: "History", synopsis: "The LORD keeps His promise and brings Israel into the land He swore to give them. Joshua leads the people to trust the LORD, and they learn that victory comes from Him, not from their own strength." },
  { slug: "judges", name: "Judges", section: "History", synopsis: "When Israel forgets the LORD, trouble follows. Again and again He raises up judges to rescue them, showing both how quickly people wander and how patiently the LORD still comes to help." },
  { slug: "ruth", name: "Ruth", section: "History", synopsis: "In hard times, faithful Ruth stays with Naomi and finds shelter under the wings of the LORD. God kindly provides a family and a future, and Ruth becomes part of the line of King David." },
  { slug: "1-samuel", name: "1 Samuel", section: "History", synopsis: "Israel asks for a king, and the LORD gives them Saul, then chooses David, a shepherd after His heart. The LORD looks at the heart, and He begins to shape a king who will trust Him." },
  { slug: "2-samuel", name: "2 Samuel", section: "History", synopsis: "David becomes king, and the LORD promises that a lasting kingdom will come from his family. David sins and is forgiven, and we see that the LORD's mercy and His promises are stronger than failure." },
  { slug: "1-kings", name: "1 Kings", section: "History", synopsis: "Solomon asks the LORD for wisdom and builds a beautiful temple. Later kings turn to other gods, the kingdom splits, and the LORD still sends prophets to call His people back to Him." },
  { slug: "2-kings", name: "2 Kings", section: "History", synopsis: "Many kings refuse to listen, and at last both Israel and Judah are carried away. Even in loss the LORD keeps a remnant, proving that His word is true and His mercy has not come to an end." },
  { slug: "1-chronicles", name: "1 Chronicles", section: "History", synopsis: "These records retell David's story and the family lines of Israel, showing that the LORD has not forgotten His people. The heart of the book is worship: the LORD is worthy of a devoted king and a holy house." },
  { slug: "2-chronicles", name: "2 Chronicles", section: "History", synopsis: "The story of Judah's temple and kings is told again, with a call to seek the LORD. When the people humble themselves, He hears and restores; even after exile, hope of return is already in view." },
  { slug: "ezra", name: "Ezra", section: "History", synopsis: "The LORD moves a king's heart so that exiles may go home and rebuild the temple. Ezra helps the people return to God's Word, and they learn to start again by trusting the LORD and obeying Him." },
  { slug: "nehemiah", name: "Nehemiah", section: "History", synopsis: "Nehemiah weeps for Jerusalem and, with the LORD's help, leads the people to rebuild its walls. Together they work, pray, and listen to Scripture, and God gives them strength to make a new start." },
  { slug: "esther", name: "Esther", section: "History", synopsis: "In a foreign palace, Esther is placed where she can help her people. Though God's name is not spoken, His quiet care is clear: the LORD watches over His own and turns danger into deliverance." },
  { slug: "job", name: "Job", section: "Poetry", synopsis: "Job suffers though he has honored the LORD, and his friends give easy answers that do not help. In the end the LORD Himself speaks; Job learns to trust God's wisdom even when he cannot see the whole story." },
  { slug: "psalms", name: "Psalms", section: "Poetry", synopsis: "These songs give words for every kind of day: praise, thanks, sorrow, and hope. They teach us to bring our whole hearts to the LORD, who is our shepherd, our refuge, and our joy." },
  { slug: "proverbs", name: "Proverbs", section: "Poetry", synopsis: "These wise sayings show that the fear of the LORD is the beginning of wisdom. They help us practice honesty, kindness, self-control, and careful words in the ordinary choices of each day." },
  { slug: "ecclesiastes", name: "Ecclesiastes", section: "Poetry", synopsis: "A wise teacher searches for meaning in work, pleasure, and knowledge, and finds that life under the sun is empty without God. The good path is to fear the LORD and receive each day as His gift." },
  { slug: "song-of-solomon", name: "Song of Solomon", section: "Poetry", synopsis: "This joyful poem celebrates faithful love between a bride and bridegroom. It also hints at the LORD's deep delight in His people, a love that is loyal, precious, and glad." },
  { slug: "isaiah", name: "Isaiah", section: "Major Prophets", synopsis: "Isaiah warns that sin brings judgment, yet he also comforts God's people with great promises. The LORD is holy and saving; He will send a servant-king and make all things new for those who trust Him." },
  { slug: "jeremiah", name: "Jeremiah", section: "Major Prophets", synopsis: "Jeremiah faithfully speaks the LORD's word when almost no one will listen. He warns of coming exile, but he also promises a new covenant, when God will write His law on His people's hearts." },
  { slug: "lamentations", name: "Lamentations", section: "Major Prophets", synopsis: "These sad poems weep over Jerusalem after it falls. Even in grief the writer remembers that the LORD's mercies are new every morning, and that His faithfulness is a solid hope." },
  { slug: "ezekiel", name: "Ezekiel", section: "Major Prophets", synopsis: "By a far-off river, Ezekiel sees visions of the LORD's glory. God judges sin, yet He also promises a new heart, living water, and a restored people who will know that He is the LORD." },
  { slug: "daniel", name: "Daniel", section: "Major Prophets", synopsis: "In exile, Daniel and his friends stay faithful to the LORD, even when it costs them. God rules over every kingdom, keeps His people, and shows that His everlasting kingdom will never be shaken." },
  { slug: "hosea", name: "Hosea", section: "Minor Prophets", synopsis: "The LORD tells Hosea to keep loving even when love is not returned, as a picture of God's own heart. Though His people have been unfaithful, the LORD still calls them home with steadfast love." },
  { slug: "joel", name: "Joel", section: "Minor Prophets", synopsis: "A locust swarm becomes a warning and a call to return to the LORD with all your heart. God promises to pour out His Spirit and to be a refuge for everyone who calls on His name." },
  { slug: "amos", name: "Amos", section: "Minor Prophets", synopsis: "Amos speaks for the LORD against empty worship and unkindness to the poor. God wants justice to roll like a river, and He still holds out hope for a restored people who will live by what is right." },
  { slug: "obadiah", name: "Obadiah", section: "Minor Prophets", synopsis: "Obadiah warns a proud neighbor that the LORD sees how they treated His people. God will set things right, and His kingdom will stand when every proud plan has come to nothing." },
  { slug: "jonah", name: "Jonah", section: "Minor Prophets", synopsis: "Jonah runs from the LORD rather than warn his enemies, but God pursues him in mercy. The LORD cares for every nation, and He is ready to forgive all who turn to Him." },
  { slug: "micah", name: "Micah", section: "Minor Prophets", synopsis: "Micah tells the truth about injustice, yet he also shines with hope: the LORD will send a ruler from Bethlehem. What God wants is this: to do justice, love mercy, and walk humbly with Him." },
  { slug: "nahum", name: "Nahum", section: "Minor Prophets", synopsis: "Nahum says that the LORD is slow to anger, but He will not let cruel empires go on forever. He is a stronghold for those who trust Him, and His justice brings the end of a violent city." },
  { slug: "habakkuk", name: "Habakkuk", section: "Minor Prophets", synopsis: "Habakkuk asks the LORD why wrongdoing seems to win, and God answers in His time. The prophet learns to wait and to rejoice in the LORD, even when the fields are empty and the night feels long." },
  { slug: "zephaniah", name: "Zephaniah", section: "Minor Prophets", synopsis: "Zephaniah warns of a coming day of the LORD, and he also sings of joy. God will gather a humble people, live among them, and quiet them with His love." },
  { slug: "haggai", name: "Haggai", section: "Minor Prophets", synopsis: "The returned exiles have built their own houses but left the LORD's house in ruins. Haggai calls them to put God first, and the LORD promises to be with them and to fill His house with glory." },
  { slug: "zechariah", name: "Zechariah", section: "Minor Prophets", synopsis: "Zechariah encourages the people with visions of the LORD's care and of a coming humble king. God will cleanse His people, dwell in their city, and finish the work He has begun." },
  { slug: "malachi", name: "Malachi", section: "Minor Prophets", synopsis: "Malachi calls the people to honor the LORD with true worship and faithful lives. God promises to send a messenger to prepare the way, and to those who fear His name the sun of righteousness will rise." },
];

export const OT_BOOK_COUNT = OT_BOOKS.length;

export function otBookAudioPath(slug: string): string {
  return `/audio/ot-books/${slug}.m4a`;
}

export function otBooksBySection(): { section: OtSection; books: OtBookSynopsis[] }[] {
  return OT_SECTIONS.map((section) => ({
    section,
    books: OT_BOOKS.filter((book) => book.section === section),
  }));
}
