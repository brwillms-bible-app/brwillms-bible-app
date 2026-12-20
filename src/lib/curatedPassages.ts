/**
 * Curated passages for Jump search (v1.1, Feature 3): well-known stories and passages a reader might
 * look for by name ("shema", "prodigal son", "beatitudes"). Titles and search words only, never Scripture
 * text. Client-safe.
 *
 * Each entry names a book slug, chapter and starting verse. The test suite checks every reference
 * against the bundled official BSB text, and checks that a scene entry's scene really covers it.
 */
export interface CuratedPassage {
  id: string;
  title: string;
  /** Book slug as the app uses it ("genesis", "psalms"). */
  book: string;
  chapter: number;
  verse: number;
  /** Reference label shown under the title ("Deuteronomy 6:4-9"). */
  reference: string;
  /** Extra search words (lowercase). The title and reference are always searched too. */
  keywords: string[];
  /** Painted scene to open instead of the chapter reader, when the scene is the passage. */
  sceneId?: string;
}

export const CURATED_PASSAGES: readonly CuratedPassage[] = [
  { id: "creation", title: "Creation: In the Beginning", book: "genesis", chapter: 1, verse: 1, reference: "Genesis 1:1-2:3", keywords: ["creation", "in the beginning", "seven days", "let there be light"], sceneId: "creation-light" },
  { id: "garden-of-eden", title: "The Garden of Eden", book: "genesis", chapter: 2, verse: 4, reference: "Genesis 2:4-25", keywords: ["eden", "adam and eve", "garden"], sceneId: "garden-of-eden" },
  { id: "the-fall", title: "The Fall", book: "genesis", chapter: 3, verse: 1, reference: "Genesis 3:1-24", keywords: ["fall", "serpent", "forbidden fruit"], sceneId: "the-fall" },
  { id: "noahs-ark", title: "Noah and the Flood", book: "genesis", chapter: 6, verse: 9, reference: "Genesis 6:9-8:22", keywords: ["noah", "ark", "flood"], sceneId: "building-the-ark" },
  { id: "rainbow-promise", title: "God's Covenant with Noah: The Rainbow", book: "genesis", chapter: 9, verse: 8, reference: "Genesis 9:8-17", keywords: ["rainbow", "covenant with noah"], sceneId: "rainbow-covenant" },
  { id: "tower-of-babel", title: "The Tower of Babel", book: "genesis", chapter: 11, verse: 1, reference: "Genesis 11:1-9", keywords: ["babel", "tower"], sceneId: "tower-of-babel" },
  { id: "call-of-abram", title: "The Call of Abram", book: "genesis", chapter: 12, verse: 1, reference: "Genesis 12:1-9", keywords: ["call of abram", "abraham called", "abram"], sceneId: "abram-called" },
  { id: "binding-of-isaac", title: "Abraham Tested: The LORD Will Provide", book: "genesis", chapter: 22, verse: 1, reference: "Genesis 22:1-19", keywords: ["binding of isaac", "akedah", "jehovah jireh", "the lord will provide", "sacrifice of isaac"], sceneId: "binding-of-isaac" },
  { id: "jacobs-ladder", title: "Jacob's Dream at Bethel", book: "genesis", chapter: 28, verse: 10, reference: "Genesis 28:10-22", keywords: ["jacobs ladder", "jacob ladder", "bethel dream"], sceneId: "the-dream-at-bethel" },
  { id: "joseph-coat", title: "Joseph and His Brothers", book: "genesis", chapter: 37, verse: 1, reference: "Genesis 37:1-36", keywords: ["joseph", "coat of many colors", "joseph sold"], sceneId: "joseph-to-egypt" },
  { id: "burning-bush", title: "The Burning Bush", book: "exodus", chapter: 3, verse: 1, reference: "Exodus 3:1-22", keywords: ["burning bush", "i am who i am", "moses called"], sceneId: "exodus-the-burning-bush" },
  { id: "passover", title: "The Passover", book: "exodus", chapter: 12, verse: 1, reference: "Exodus 12:1-28", keywords: ["passover", "lamb"], sceneId: "exodus-the-passover" },
  { id: "red-sea", title: "Crossing the Red Sea", book: "exodus", chapter: 14, verse: 15, reference: "Exodus 14:15-31", keywords: ["red sea", "crossing the sea", "parting the sea"], sceneId: "exodus-through-the-sea" },
  { id: "ten-commandments", title: "The Ten Commandments", book: "exodus", chapter: 20, verse: 1, reference: "Exodus 20:1-17", keywords: ["ten commandments", "decalogue", "commandments"], sceneId: "exodus-the-ten-commandments" },
  { id: "golden-calf", title: "The Golden Calf", book: "exodus", chapter: 32, verse: 1, reference: "Exodus 32:1-35", keywords: ["golden calf"], sceneId: "exodus-the-golden-calf" },
  { id: "day-of-atonement", title: "The Day of Atonement", book: "leviticus", chapter: 16, verse: 1, reference: "Leviticus 16:1-34", keywords: ["day of atonement", "yom kippur", "scapegoat"], sceneId: "the-day-of-atonement" },
  { id: "love-your-neighbor", title: "Love Your Neighbor as Yourself", book: "leviticus", chapter: 19, verse: 18, reference: "Leviticus 19:18", keywords: ["love your neighbor", "love neighbour"] },
  { id: "priestly-blessing", title: "The Priestly Blessing", book: "numbers", chapter: 6, verse: 24, reference: "Numbers 6:24-26", keywords: ["priestly blessing", "aaronic blessing", "the lord bless you"] },
  { id: "shema", title: "The Shema: Hear, O Israel", book: "deuteronomy", chapter: 6, verse: 4, reference: "Deuteronomy 6:4-9", keywords: ["shema", "hear o israel", "greatest commandment"], sceneId: "hear-o-israel" },
  { id: "choose-life", title: "Choose Life", book: "deuteronomy", chapter: 30, verse: 19, reference: "Deuteronomy 30:15-20", keywords: ["choose life"], sceneId: "choose-life" },
  { id: "be-strong", title: "Be Strong and Courageous", book: "joshua", chapter: 1, verse: 9, reference: "Joshua 1:9", keywords: ["be strong and courageous", "courage"], sceneId: "joshua-be-strong-and-courageous" },
  { id: "walls-of-jericho", title: "The Walls of Jericho", book: "joshua", chapter: 6, verse: 1, reference: "Joshua 6:1-27", keywords: ["jericho", "walls of jericho"], sceneId: "joshua-the-walls-of-jericho" },
  { id: "choose-this-day", title: "Choose This Day Whom You Will Serve", book: "joshua", chapter: 24, verse: 15, reference: "Joshua 24:14-15", keywords: ["choose this day", "as for me and my house"], sceneId: "joshua-choose-this-day" },
  { id: "ruths-vow", title: "Ruth's Vow: Where You Go, I Will Go", book: "ruth", chapter: 1, verse: 16, reference: "Ruth 1:16-17", keywords: ["ruths vow", "where you go i will go", "ruth and naomi"], sceneId: "ruths-vow" },
  { id: "psalm-1", title: "Psalm 1: The Two Ways", book: "psalms", chapter: 1, verse: 1, reference: "Psalm 1", keywords: ["psalm 1", "blessed is the man"] },
  { id: "psalm-23", title: "Psalm 23: The LORD Is My Shepherd", book: "psalms", chapter: 23, verse: 1, reference: "Psalm 23", keywords: ["psalm 23", "lord is my shepherd", "shepherd psalm", "valley of the shadow"] },
  { id: "psalm-51", title: "Psalm 51: Create in Me a Clean Heart", book: "psalms", chapter: 51, verse: 1, reference: "Psalm 51", keywords: ["psalm 51", "clean heart", "have mercy on me"] },
  { id: "psalm-91", title: "Psalm 91: My Refuge and My Fortress", book: "psalms", chapter: 91, verse: 1, reference: "Psalm 91", keywords: ["psalm 91", "refuge", "fortress"] },
  { id: "psalm-100", title: "Psalm 100: Make a Joyful Noise", book: "psalms", chapter: 100, verse: 1, reference: "Psalm 100", keywords: ["psalm 100", "joyful noise", "thanksgiving"] },
  { id: "psalm-119", title: "Psalm 119: Your Word Is a Lamp", book: "psalms", chapter: 119, verse: 105, reference: "Psalm 119:105", keywords: ["lamp to my feet", "psalm 119"] },
  { id: "psalm-139", title: "Psalm 139: Fearfully and Wonderfully Made", book: "psalms", chapter: 139, verse: 14, reference: "Psalm 139:13-14", keywords: ["fearfully and wonderfully made", "psalm 139"] },
  { id: "isaiah-9", title: "Unto Us a Child Is Born", book: "isaiah", chapter: 9, verse: 6, reference: "Isaiah 9:6", keywords: ["unto us a child is born", "prince of peace"] },
  { id: "isaiah-40", title: "Comfort My People", book: "isaiah", chapter: 40, verse: 1, reference: "Isaiah 40:1-31", keywords: ["comfort my people", "mount up with wings"] },
  { id: "isaiah-53", title: "The Suffering Servant", book: "isaiah", chapter: 53, verse: 1, reference: "Isaiah 53", keywords: ["suffering servant", "isaiah 53"] },
  { id: "jeremiah-29", title: "Plans to Prosper You", book: "jeremiah", chapter: 29, verse: 11, reference: "Jeremiah 29:11", keywords: ["plans to prosper", "jeremiah 29"] },
  { id: "micah-6-8", title: "Act Justly, Love Mercy, Walk Humbly", book: "micah", chapter: 6, verse: 8, reference: "Micah 6:8", keywords: ["act justly", "love mercy", "walk humbly"] },
  { id: "magnificat", title: "Mary's Song: The Magnificat", book: "luke", chapter: 1, verse: 46, reference: "Luke 1:46-55", keywords: ["magnificat", "marys song", "mary song"], sceneId: "luke-magnificat" },
  { id: "birth-of-jesus", title: "The Birth of Jesus", book: "luke", chapter: 2, verse: 1, reference: "Luke 2:1-20", keywords: ["birth of jesus", "nativity", "christmas", "manger"], sceneId: "luke-nativity" },
  { id: "sermon-on-the-plain", title: "The Sermon on the Plain: The Beatitudes", book: "luke", chapter: 6, verse: 20, reference: "Luke 6:20-26", keywords: ["sermon on the plain", "beatitudes", "blessed are"], sceneId: "luke-sermon-on-the-plain" },
  { id: "sermon-on-the-mount", title: "The Sermon on the Mount: The Beatitudes", book: "matthew", chapter: 5, verse: 1, reference: "Matthew 5:1-12", keywords: ["sermon on the mount", "beatitudes", "blessed are"] },
  { id: "lords-prayer", title: "The Lord's Prayer", book: "matthew", chapter: 6, verse: 9, reference: "Matthew 6:9-13", keywords: ["lords prayer", "our father"] },
  { id: "lords-prayer-luke", title: "The Lord's Prayer", book: "luke", chapter: 11, verse: 1, reference: "Luke 11:1-4", keywords: ["lords prayer", "our father", "teach us to pray"], sceneId: "luke-the-lords-prayer" },
  { id: "good-samaritan", title: "The Good Samaritan", book: "luke", chapter: 10, verse: 25, reference: "Luke 10:25-37", keywords: ["good samaritan", "samaritan"], sceneId: "luke-the-good-samaritan" },
  { id: "prodigal-son", title: "The Prodigal Son", book: "luke", chapter: 15, verse: 11, reference: "Luke 15:11-32", keywords: ["prodigal", "lost son", "prodigal son"], sceneId: "luke-the-prodigal-son" },
  { id: "lost-sheep", title: "The Lost Sheep and the Lost Coin", book: "luke", chapter: 15, verse: 1, reference: "Luke 15:1-10", keywords: ["lost sheep", "lost coin"], sceneId: "luke-the-lost-sheep-and-coin" },
  { id: "road-to-emmaus", title: "The Road to Emmaus", book: "luke", chapter: 24, verse: 13, reference: "Luke 24:13-35", keywords: ["emmaus", "road to emmaus"], sceneId: "luke-road-to-emmaus" },
  { id: "great-commission", title: "The Great Commission", book: "matthew", chapter: 28, verse: 18, reference: "Matthew 28:18-20", keywords: ["great commission", "go and make disciples"] },
  { id: "word-became-flesh", title: "The Word Became Flesh", book: "john", chapter: 1, verse: 1, reference: "John 1:1-14", keywords: ["in the beginning was the word", "word became flesh", "prologue"], sceneId: "the-word-became-flesh" },
  { id: "john-3-16", title: "For God So Loved the World", book: "john", chapter: 3, verse: 16, reference: "John 3:16", keywords: ["john 3 16", "god so loved the world", "born again", "nicodemus"] },
  { id: "woman-at-the-well", title: "The Woman at the Well: Living Water", book: "john", chapter: 4, verse: 7, reference: "John 4:7-26", keywords: ["woman at the well", "living water", "samaritan woman"] },
  { id: "bread-of-life", title: "The Bread of Life", book: "john", chapter: 6, verse: 35, reference: "John 6:35", keywords: ["bread of life"] },
  { id: "good-shepherd", title: "The Good Shepherd", book: "john", chapter: 10, verse: 11, reference: "John 10:11-18", keywords: ["good shepherd", "i am the good shepherd"], sceneId: "the-good-shepherd" },
  { id: "i-am-the-resurrection", title: "I Am the Resurrection and the Life", book: "john", chapter: 11, verse: 25, reference: "John 11:25-26", keywords: ["i am the resurrection", "lazarus"], sceneId: "i-am-the-resurrection" },
  { id: "washing-feet", title: "Jesus Washes His Disciples' Feet", book: "john", chapter: 13, verse: 1, reference: "John 13:1-17", keywords: ["washing feet", "washes feet", "foot washing"], sceneId: "jesus-washes-feet" },
  { id: "way-truth-life", title: "The Way, the Truth, and the Life", book: "john", chapter: 14, verse: 6, reference: "John 14:6", keywords: ["the way the truth and the life", "i am the way"], sceneId: "the-way-the-truth-and-the-life" },
  { id: "true-vine", title: "The True Vine", book: "john", chapter: 15, verse: 1, reference: "John 15:1-8", keywords: ["true vine", "i am the vine"], sceneId: "the-true-vine" },
  { id: "crucifixion", title: "The Crucifixion: It Is Finished", book: "john", chapter: 19, verse: 17, reference: "John 19:17-30", keywords: ["crucifixion", "it is finished", "the cross"], sceneId: "the-crucifixion" },
  { id: "resurrection", title: "The Resurrection: The Empty Tomb", book: "john", chapter: 20, verse: 1, reference: "John 20:1-18", keywords: ["resurrection", "empty tomb", "easter", "he is risen"], sceneId: "the-empty-tomb" },
  { id: "romans-8", title: "More than Conquerors", book: "romans", chapter: 8, verse: 28, reference: "Romans 8:28-39", keywords: ["more than conquerors", "nothing can separate"] },
  { id: "love-chapter", title: "The Love Chapter", book: "1-corinthians", chapter: 13, verse: 1, reference: "1 Corinthians 13", keywords: ["love chapter", "love is patient"] },
  { id: "fruit-of-the-spirit", title: "The Fruit of the Spirit", book: "galatians", chapter: 5, verse: 22, reference: "Galatians 5:22-23", keywords: ["fruit of the spirit"] },
  { id: "armor-of-god", title: "The Armor of God", book: "ephesians", chapter: 6, verse: 10, reference: "Ephesians 6:10-18", keywords: ["armor of god", "armour of god"] },
  { id: "philippians-4", title: "The Peace of God", book: "philippians", chapter: 4, verse: 6, reference: "Philippians 4:6-7", keywords: ["do not be anxious", "peace of god"] },
];
