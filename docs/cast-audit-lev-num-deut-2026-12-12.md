# Cast audit and pronunciation list: Leviticus, Numbers, Deuteronomy (2026-12-12)

Draft for Barry's review. Branch `narration-scripts-lev-num-deut-2026-12-12`, built from `next-bundle-2026-12-06` (a9f134d). No audio has been recorded and no ElevenLabs or other API was called.

Base cast (Barry, 2026-12-11/12): narrator **Roger**, the LORD **Bill**, every other male **Will**, every other female **Bella**. No British voices. Every speaker id below maps to exactly one of those four voices; the machine-checked map is `VOICE` in `scripts/check-narration-scripts-lev-num-deut.py`.

## Totals

| Book | Scenes | Segments | Characters | Credits at 0.44/char |
| --- | --: | --: | --: | --: |
| Leviticus | 16 | 109 | 113,811 | 50,077 |
| Numbers | 60 | 429 | 153,262 | 67,435 |
| Deuteronomy | 36 | 89 | 132,319 | 58,220 |
| **All three** | 112 | 627 | **399,392** | **175,732** |

Credit check: the three books together cost about 175,732 credits. The balance after the Exodus/Ruth patch was about 74,235, and the standing rule stops at 5,000. Leviticus plus Deuteronomy alone is 108,297, so no pair of these books fits without a top-up, and Exodus 11-40 (about 50,700) competes for the same balance. Barry needs to choose the order and the top-up before any recording.

## How the scripts are built (so the decisions below make sense)

- Wording is word-for-word BSB. Only the outer quotation marks of a spoken line are removed. Nested quotations stay inside the segment of the speaker who quotes them.
- Same schema as Exodus: `sceneId`, `passage`, `segments` with `speaker`, `chapter`, `verses`, `quoted`, `text`. `unclosed: true` marks a BSB paragraph that ends mid-speech; `continued: true` marks a speech that begins mid-speech (Deuteronomy 28:15-68, Numbers 18:21).
- Leviticus: each paragraph of a long LORD speech is its own segment, because the BSB opens a fresh quote mark at every new paragraph.
- Deuteronomy: the BSB puts no quote marks around Moses's discourse (1:6-4:40, 5:1b-26:19 and the Song 32:1-43). Those verses are tagged `moses` with `quoted: false` and the text unchanged, so the app's exact-match layout still works. The LORD's words that Moses recalls inside his discourse are nested quotes and stay in Moses's segment (see decision D2).
- Segments over 5,000 characters (the audio-phase chunk limit) are listed per book. They are kept whole so the on-screen layout matches the BSB exactly; the audio step should chunk them at verse boundaries.

## Leviticus: speaker to voice map

16 scenes, 109 segments, 113,811 characters, about 50,077 credits.

| Speaker id | Voice | Segments | Characters | Credits |
| --- | --- | --: | --: | --: |
| `the_lord` | Bill | 41 | 100,437 | 44,192 |
| `narrator` | Roger | 57 | 9,916 | 4,363 |
| `moses` | Will | 10 | 3,226 | 1,419 |
| `aaron` | Will | 1 | 232 | 102 |

Segments over 5,000 characters (chunk at verse boundaries when recording): Leviticus 4:1-7:38 `the_lord` 4:2-35 (5,114); Leviticus 13:1-15:33 `the_lord` 13:2-59 (8,046); Leviticus 16:1-34 `the_lord` 16:2-34 (5,108); Leviticus 25:1-55 `the_lord` 25:2-55 (6,953); Leviticus 26:1-27:34 `the_lord` 26:1-45 (6,015).

## Numbers: speaker to voice map

60 scenes, 429 segments, 153,262 characters, about 67,435 credits.

| Speaker id | Voice | Segments | Characters | Credits |
| --- | --- | --: | --: | --: |
| `narrator` | Roger | 227 | 63,899 | 28,116 |
| `the_lord` | Bill | 80 | 62,352 | 27,435 |
| `moses` | Will | 33 | 11,911 | 5,241 |
| `balaam` | Will | 28 | 5,006 | 2,203 |
| `the_reubenites_and_gadites` | Will | 6 | 1,324 | 583 |
| `balak` | Will | 10 | 1,108 | 488 |
| `the_people` | Will | 8 | 961 | 423 |
| `israels_messengers` | Will | 2 | 791 | 348 |
| `the_spies` | Will | 3 | 764 | 336 |
| `the_israelites` | Will | 7 | 759 | 334 |
| `the_family_heads_of_gilead` | Will | 1 | 571 | 251 |
| `the_poets` | Will | 1 | 477 | 210 |
| `eleazar` | Will | 1 | 453 | 199 |
| `joshua_and_caleb` | Will | 1 | 398 | 175 |
| `dathan_and_abiram` | Will | 1 | 373 | 164 |
| `zelophehads_daughters` | Bella | 1 | 308 | 136 |
| `the_commanders` | Will | 1 | 270 | 119 |
| `balaks_messengers` | Will | 2 | 227 | 100 |
| `aaron` | Will | 1 | 197 | 87 |
| `korah` | Will | 1 | 186 | 82 |
| `the_donkey` | Roger | 2 | 170 | 75 |
| `the_unclean_men` | Will | 1 | 153 | 67 |
| `the_edomites` | Will | 2 | 114 | 50 |
| `moses_and_aaron` | Will | 1 | 109 | 48 |
| `moabites` | Will | 1 | 86 | 38 |
| `caleb` | Will | 1 | 79 | 35 |
| `miriam_and_aaron` | Will | 2 | 74 | 33 |
| `hobab` | Will | 2 | 72 | 32 |
| `a_young_man` | Will | 1 | 44 | 19 |
| `joshua` | Will | 1 | 26 | 11 |

No segment is over 5,000 characters.

## Deuteronomy: speaker to voice map

36 scenes, 89 segments, 132,319 characters, about 58,220 credits.

| Speaker id | Voice | Segments | Characters | Credits |
| --- | --- | --: | --: | --: |
| `moses` | Will | 53 | 123,701 | 54,428 |
| `narrator` | Roger | 29 | 5,101 | 2,244 |
| `the_lord` | Bill | 5 | 2,316 | 1,019 |
| `moses_and_the_elders` | Will | 1 | 991 | 436 |
| `moses_and_the_levitical_priests` | Will | 1 | 210 | 92 |

Segments over 5,000 characters (chunk at verse boundaries when recording): Deuteronomy 28:15-68 `moses` 28:15-68 (7,562).

## Decisions already made

- **Balaam's donkey (Numbers 22:28 and 22:30) is read by the narrator, Roger** (Barry, 2026-12-12). The speaker id stays `the_donkey` (2 segments, 170 characters) so the speech keeps its own styling, and it maps to Roger. It is no longer an open question.
- **Same rule for any other animal or non-human speaker:** none exist. Leviticus, Numbers and Deuteronomy have no other speaking animal, object or place; the only other non-human voice is the angel of the LORD (Numbers 22:32-35), which stays `the_lord` as in Exodus, see C3.

## Cast decisions needed from Barry

**D1. Deuteronomy: Moses as Will, or his long speeches with the narrator?** Moses carries 123,701 of Deuteronomy's 132,319 characters (about 54,428 credits, 93 percent of the book). Recommendation: Will for all of it. The cost is the same either way, a second voice keeps Moses audibly different from the narrator who frames each speech (1:1-5, 4:41-49, 5:1, 27, 29-34), and it matches Exodus and Numbers. The alternative (Roger reads the speeches, Will only the quoted lines in 27-34) would make the book one long narrator voice with no change at the framing verses.

**D2. Deuteronomy: the LORD's words that Moses quotes inside his speeches.** Under the rule that nested quotes stay with the speaker who quotes them, these are read by Will as part of Moses (the script as drafted). The LORD's words total about 6,998 characters in chapters 1-18 (for example the Ten Commandments, 5:6-21, about 1,861; also 1:6-8, 1:35-40, 2:2-9, 3:26-28, 4:10, 5:28-31, 9:12-14, 10:1-2, 10:11, 18:17-20) plus about 2,072 in the Song of Moses (32:20-27, 32:34-35, 32:37-42). If Barry wants the LORD heard in Bill's voice there, those spans need splitting out as `the_lord` segments, about 3,991 credits moved from Will to Bill. Same cost, more segments.

**D3. Deuteronomy: editorial asides inside Moses's speech** (2:10-12, 2:20-23, 3:9-11, 3:13b-14, 10:6-9). They are first-person recollection in the BSB, so the draft keeps them with Moses (Will). A narrator voice (Roger) would suit them better if Barry hears them as the editor's notes.

**D4. Leviticus: how to voice the long law sections.** Leviticus is 100,437 characters (about 44,192 credits) of the LORD speaking to Moses, 88 percent of the book, in 41 paragraph segments. Recommendation: keep Bill for every LORD speech, as in Exodus. The LORD is voice only, and the narrator already says 'The LORD said to Moses' before each speech, so the hand-offs are clear. The longest runs are 13:2-59 (8,046 characters, skin diseases), 25:2-55 (jubilee) and 26:1-45 (blessings and curses); chunk those at verse boundaries when recording, and use a longer pause between paragraphs of one speech. Alternative if Barry finds one long voice tiring: Roger reads the ritual-detail chapters (1-7, 11-15) and Bill keeps the covenant and holiness speeches (16-27). That costs the same but takes the LORD's own words out of Bill's voice, so it is not recommended.

**D5. Group and joint voices, all in Will unless Barry says otherwise.** Groups: `the_people` (8), `the_israelites` (7), `the_reubenites_and_gadites` (6), `the_spies` (3), `the_commanders`, `the_unclean_men`, `the_edomites`, `moabites`, `balaks_messengers`, `israels_messengers`, `the_family_heads_of_gilead`, `the_poets`, `moses_and_the_elders`, `moses_and_the_levitical_priests`, `dathan_and_abiram`, `joshua_and_caleb`, `moses_and_aaron`. Two need a real choice: **Zelophehad's daughters** (`zelophehads_daughters`, Numbers 27:3-4, 308 characters) are five sisters speaking as one, read by Bella; and **Miriam and Aaron together** (`miriam_and_aaron`, Numbers 12:2, 74 characters) is a mixed pair, drafted as Will. Miriam has no solo line in these three books, so Bella is not used for her here.

**D6. Same voice answering itself.** Numbers 22-24 has Balak, Balaam, Balak's messengers and Moses all in Will, and Leviticus 10 has Moses and Aaron in Will, as Ruth did. The narrator names the speaker almost every time. Barry may want a second male voice for the Balak/Balaam exchanges; that would break the one-cast rule, so it is flagged, not done.

**D7. Numbers 21:14-15, a quoted line from the Book of the Wars of the LORD.** It is a source citation, drafted as the narrator (Roger, `quoted: true`). Alternative: the poets in Will, like 21:27-30.

**D8. The angel of the LORD (Numbers 22:32-33 and 22:35).** Drafted as `the_lord` (Bill), matching how Exodus treats the LORD as voice only. Alternative: Will. The text itself says the angel speaks as 'I', and 22:35 reads as the LORD's word to Balaam, so Bill is the safer choice.

## Numbers: speaker corrections made to the existing script

The 52 lines tagged only `speaker` now each have a real id (49 retagged in place; the other 3 sat inside merged lines that had to be split). While reading each line against the BSB sentence that introduces it, at least 29 more tags turned out to be wrong (mostly Balaam/Balak mixed up in chapters 22-23, the LORD tagged as Moses and the reverse, and the people tagged as the LORD). Text was not touched. Seven places where two spoken lines had been merged into one segment (so the text was not an exact substring of the BSB) were split into separate segments, which is the only structural change: Numbers 9:7-8, 10:29-32, 20:18-19, 22:32-34, 22:37-38, 23:26-27, 32:3-5. Three speeches left open across a scene edge gained `unclosed`/`continued` flags (18:20, 18:21, 28:31). Scenes untouched elsewhere.

| Scene | Verses | Was | Now | Line starts |
| --- | --- | --- | --- | --- |
| levites-set-apart | 1:49-53 | speaker | the_lord | Do not number the tribe of Levi in the census  |
| the-second-passover | 9:10-14 | moses | the_lord | Tell the Israelites: ‘When any one of you or y |
| israel-sets-out | 10:35 | speaker | moses | Rise up, O LORD! May Your enemies be scattered |
| israel-sets-out | 10:36 | speaker | moses | Return, O LORD, to the countless thousands of  |
| fire-at-taberah | 11:4-6 | speaker | the_israelites | Who will feed us meat? We remember the fish we |
| the-seventy-and-the-quail | 11:23 | moses | the_lord | Is the LORD’s arm too short? Now you will see  |
| the-seventy-and-the-quail | 11:27 | speaker | a_young_man | Eldad and Medad are prophesying in the camp. |
| the-seventy-and-the-quail | 11:28 | speaker | joshua | Moses, my lord, stop them! |
| miriam-and-aaron | 12:2 | speaker | miriam_and_aaron | Does the LORD speak only through Moses? |
| miriam-and-aaron | 12:2 | speaker | miriam_and_aaron | Does He not also speak through us? |
| miriam-and-aaron | 12:11-12 | speaker | aaron | My lord, please do not hold against us this si |
| miriam-and-aaron | 12:14 | moses | the_lord | If her father had but spit in her face, would  |
| the-twelve-spies | 13:17-20 | speaker | moses | Go up through the Negev and into the hill coun |
| the-twelve-spies | 13:27-29 | speaker | the_spies | We went into the land to which you sent us, an |
| the-twelve-spies | 13:30 | speaker | caleb | We must go up and take possession of the land, |
| the-twelve-spies | 13:31 | speaker | the_spies | We cannot go up against the people, for they a |
| the-twelve-spies | 13:32-33 | speaker | the_spies | The land we explored devours its inhabitants,  |
| the-people-rebel | 14:7-9 | speaker | joshua_and_caleb | The land we passed through and explored is an  |
| forty-years-decreed | 14:20 | speaker | the_lord | I have pardoned them as you requested, |
| forty-years-decreed | 14:40 | speaker | the_people | We have indeed sinned, |
| forty-years-decreed | 14:40 | speaker | the_people | but we will go to the place the LORD has promi |
| korahs-rebellion | 16:3 | speaker | korah | You have taken too much upon yourselves! For e |
| korahs-rebellion | 16:5-7 | speaker | moses | Tomorrow morning the LORD will reveal who belo |
| korahs-rebellion | 16:8-11 | speaker | moses | Now listen, you sons of Levi! Is it not enough |
| korahs-rebellion | 16:12-14 | speaker | dathan_and_abiram | We will not come! Is it not enough that you ha |
| korahs-rebellion | 16:15 | speaker | moses | Do not regard their offering. I have not taken |
| korahs-rebellion | 16:22 | the_lord | moses_and_aaron | O God, the God of the spirits of all flesh, wh |
| korahs-rebellion | 16:26 | the_lord | moses | Move away now from the tents of these wicked m |
| korahs-rebellion | 16:34 | speaker | the_israelites | The earth may swallow us too! |
| aaron-stands-between | 16:41 | speaker | the_people | You have killed the LORD’s people! |
| aarons-staff-buds | 17:12-13 | the_lord | the_israelites | Look, we are perishing! We are lost; we are al |
| the-levites-tithe | 18:26-32 | speaker | the_lord | Speak to the Levites and tell them: ‘When you  |
| water-at-meribah | 20:3-5 | speaker | the_people | If only we had perished with our brothers befo |
| water-at-meribah | 20:12 | moses | the_lord | Because you did not trust Me to show My holine |
| edom-refuses-passage | 20:14-17 | speaker | israels_messengers | This is what your brother Israel says: You kno |
| edom-refuses-passage | 20:19 | speaker | the_israelites | and if we or our herds drink your water, we wi |
| edom-refuses-passage | 20:20 | speaker | the_edomites | You may not pass through. |
| the-bronze-serpent | 21:2 | speaker | the_israelites | If You will deliver this people into our hands |
| the-bronze-serpent | 21:5 | speaker | the_people | Why have you led us up out of Egypt to die in  |
| the-bronze-serpent | 21:7 | speaker | the_people | We have sinned by speaking against the LORD an |
| the-song-of-the-well | 21:14-15 | speaker | narrator | Waheb in Suphah and the wadis of the Arnon, ev |
| the-song-of-the-well | 21:17-18 | the_lord | the_israelites | Spring up, O well, all of you sing to it! The  |
| sihon-and-og | 21:22 | speaker | israels_messengers | Let us pass through your land. We will not tur |
| sihon-and-og | 21:27-30 | speaker | the_poets | Come to Heshbon, let it be rebuilt; let the ci |
| balak-summons-balaam | 22:4 | speaker | moabites | This horde will devour everything around us, a |
| balak-summons-balaam | 22:5 | speaker | balak | Behold, a people has come out of Egypt, |
| balak-summons-balaam | 22:5-6 | speaker | balak | They cover the face of the land and have settl |
| balak-summons-balaam | 22:8 | speaker | balaam | Spend the night here, |
| balak-summons-balaam | 22:9 | balaam | the_lord | Who are these men with you? |
| balak-summons-balaam | 22:12 | balaam | the_lord | Do not go with them. You are not to curse this |
| balak-summons-balaam | 22:14 | balaam | balaks_messengers | Balaam refused to come with us. |
| balak-summons-balaam | 22:16-17 | balak | balaks_messengers | This is what Balak son of Zippor says: ‘Please |
| balak-summons-balaam | 22:18-19 | balak | balaam | If Balak were to give me his house full of sil |
| balak-summons-balaam | 22:20 | balak | the_lord | Since these men have come to summon you, get u |
| balaams-donkey | 22:30 | balaam | the_donkey | Am I not the donkey you have ridden all your l |
| balaams-donkey | 22:35 | balaam | the_lord | Go with the men, but you are to speak only wha |
| balaams-first-oracles | 23:5 | balaam | the_lord | Return to Balak and give him this message. |
| balaams-first-oracles | 23:12 | balak | balaam | Should I not speak exactly what the LORD puts  |
| balaams-first-oracles | 23:15 | balak | balaam | Stay here beside your burnt offering while I m |
| balaams-first-oracles | 23:16 | balaam | the_lord | Return to Balak and speak what I tell you. |
| balaams-first-oracles | 23:17 | balaam | balak | What did the LORD say? |
| balaams-first-oracles | 23:18-24 | balak | balaam | Arise, O Balak, and listen; give ear to me, O  |
| balaams-first-oracles | 23:29 | balak | balaam | Build for me seven altars here, and prepare fo |
| a-star-out-of-jacob | 24:3-9 | speaker | balaam | This is the prophecy of Balaam son of Beor, th |
| a-star-out-of-jacob | 24:10-11 | speaker | balak | I summoned you to curse my enemies, but behold |
| the-second-census | 26:4 | the_lord | moses | Take a census of the men twenty years of age o |
| the-daughters-of-zelophehad | 27:3-4 | speaker | zelophehads_daughters | Our father died in the wilderness, but he was  |
| joshua-is-appointed | 27:16-17 | the_lord | moses | May the LORD, the God of the spirits of all fl |
| war-with-midian | 31:15 | speaker | moses | Have you spared all the women? |
| war-with-midian | 31:16-20 | speaker | moses | Look, these women caused the sons of Israel, t |
| war-with-midian | 31:21-24 | speaker | eleazar | This is the statute of the law which the LORD  |
| the-spoils-of-midian | 31:49-50 | speaker | the_commanders | Your servants have counted the soldiers under  |
| reuben-and-gad | 32:5 | speaker | the_reubenites_and_gadites | let this land be given to your servants as a p |
| reuben-and-gad | 32:16-19 | moses | the_reubenites_and_gadites | We want to build sheepfolds here for our lives |
| reuben-and-gad | 32:25-27 | moses | the_reubenites_and_gadites | Your servants will do just as our lord command |
| settled-east-of-the-jordan | 32:31-32 | moses | the_reubenites_and_gadites | As the LORD has spoken to your servants, so we |
| boundaries-of-the-land | 34:17-28 | moses | the_lord | These are the names of the men who are to assi |
| zelophehads-daughters-marry | 36:2-4 | speaker | the_family_heads_of_gilead | When the LORD commanded my lord to give the la |

## Pronunciation lists

Respellings use plain English syllables, stressed syllable in capitals. Barry confirms before any recording. Names not listed are standard and should read correctly by default.

### Job (long O)

Job is said with a long O, 'Jobe', rhymes with 'robe', never like the word for work. **Grep result for the whole word 'Job' in the BSB text, the narration scripts, ot-scenes, cards, cast and book files for Leviticus, Numbers and Deuteronomy: zero occurrences.** The only 'Job' in the repo's scripture data is in Genesis (Genesis 46:13, Issachar's son, in `bsb-genesis-40-50.json`, `narration-scripts/genesis-40-50.json`, `audio.json` and `votd-verses.json`); that belongs to the Genesis audio pass and needs the 'Jobe' entry there. No `Jobab` or other 'Job-' names occur in these three books.

### Leviticus

| Name | Say it |
| --- | --- |
| Nadab | NAY-dab |
| Abihu | uh-BY-hoo |
| Eleazar | el-ee-AY-zer |
| Ithamar | ITH-uh-mar |
| Mishael | MISH-ay-el |
| Elzaphan | el-ZAY-fan |
| Uzziel | UZ-ee-el |
| Molech | MOH-lek |
| Jubilee | JOO-bih-lee |
| Shelomith | sheh-LOH-mith |
| Dibri | DIB-rye |
| Urim and Thummim | YOOR-im and THUM-im |
| Sinai | SY-nye |
| Tabernacles (Feast of) | TAB-er-nak-uls |

### Numbers

| Name | Say it |
| --- | --- |
| Zelophehad | zeh-LOH-feh-had |
| Phinehas | FIN-ee-us |
| Hobab | HOH-bab |
| Balak | BAY-lak |
| Balaam | BAY-lum |
| Beor | BEE-or |
| Pethor | PEE-thor |
| Zippor | ZIP-or |
| Og | OG (rhymes with log) |
| Sihon | SY-hon |
| Korah | KOH-rah |
| Dathan | DAY-thun |
| Abiram | uh-BY-rum |
| Eliab | ee-LY-ab |
| Eldad / Medad | EL-dad / MEE-dad |
| Cushite | KUSH-ite |
| Nazirite | NAZ-ih-rite |
| Kohathites | KOH-hath-ites |
| Gershonites | GER-shun-ites |
| Merarites | meh-RAIR-ites |
| Nahshon | NAH-shon |
| Zurishaddai | zur-ih-SHAD-eye |
| Shedeur | SHED-ee-ur |
| Elizur | eh-LY-zur |
| Pedahzur | peh-DAH-zur |
| Gideoni | gid-ee-OH-nye |
| Ahira | uh-HY-ruh |
| Ocran | OH-kran |
| Pagiel | PAY-gee-el |
| Hoshea | hoh-SHAY-uh |
| Jephunneh | jeh-FUN-eh |
| Caleb | KAY-leb |
| Cozbi | KOZ-by |
| Peor | PEE-or |
| Mahlah / Hoglah / Milcah / Tirzah | MAH-lah / HOG-luh / MIL-kah / TUR-zuh |
| Hepher | HEE-fer |
| Machir | MAY-kur |
| Hor (Mount) | HOR |
| Kadesh-barnea | KAY-desh BAR-nee-uh |
| Meribah | MER-ih-bah |
| Kibroth-hattaavah | KIB-roth ha-TAH-uh-vah |
| Hazeroth | hah-ZEER-oth |
| Arnon | AR-non |
| Nebo | NEE-boh |
| Pisgah | PIZ-gah |
| Abarim | AB-uh-rim |
| Bashan | BAY-shan |
| Eshcol | ESH-kol |
| Nephilim | NEF-ih-lim |
| Amalek | AM-uh-lek |
| Hormah | HOR-mah |
| Issachar | IZ-uh-kar |
| Naphtali | NAF-tuh-lye |
| Zebulun | ZEB-yoo-lun |
| Manasseh | muh-NASS-uh |
| Ephraim | EE-fray-im |
| Gilead | GIL-ee-ud |

Numbers 33 is a list of about 40 camp sites (Rithmah, Rimmon-perez, Libnah, Rissah, Kehelathah, Shepher, Haradah, Makheloth, Tahath, Terah, Mithkah, Hashmonah, Moseroth, Bene-jaakan, Hor-haggidgad, Jotbathah, Abronah, Ezion-geber, Zalmonah, Punon, Oboth, Iye-abarim, Dibon-gad, Almon-diblathaim and more). Barry should spot-check the default reading of that chapter before approving it; a dictionary entry is cheap to add if one comes out wrong.

### Deuteronomy

| Name | Say it |
| --- | --- |
| Og | OG (rhymes with log) |
| Sihon | SY-hon |
| Horeb | HOR-eb |
| Seir | SEE-ir |
| Arabah | AIR-uh-bah |
| Esau | EE-saw |
| Kadesh-barnea | KAY-desh BAR-nee-uh |
| Rephaim | REF-ay-im |
| Anakites / Anakim | AN-uh-kites / AN-uh-kim |
| Emites | EE-mites |
| Horites | HOR-ites |
| Zered | ZEER-ed |
| Zamzummites | zam-ZUM-ites |
| Avvim | AV-im |
| Caphtorites | KAF-tor-ites |
| Aroer | uh-RO-er |
| Argob | AR-gob |
| Havvoth-jair | HAV-oth JAY-ir |
| Beth-peor | beth-PEE-or |
| Baal-peor | BAY-al PEE-or |
| Edrei | ED-ree-eye |
| Salecah | SAL-eh-kah |
| Maacathites | may-AK-uh-thites |
| Geshurites | geh-SHOOR-ites |
| Jeshurun | jeh-SHOO-run |
| Asherah | uh-SHEER-uh |
| Ebal | EE-bal |
| Gerizim | GAIR-ih-zim |
| Massah | MASS-uh |
| Taberah | TAB-er-uh |
| Kibroth-hattaavah | KIB-roth ha-TAH-uh-vah |
| Gudgodah | gud-GOH-dah |
| Jotbathah | JOT-bath-uh |
| Moserah | moh-SEER-uh |
| Abib | AY-bib |
| Jabbok | JAB-ok |
| Siyon | SEE-on |
| Sirion / Senir | SIR-ee-on / SEE-nir |
| Tophel | TOH-fel |
| Dizahab | DIZ-uh-hab |
| Ashtaroth | ASH-tuh-roth |
| Elath | EE-lath |
| Ezion-geber | EE-zee-on GEE-ber |
| Kedemoth | KED-eh-moth |
| Jahaz | JAY-haz |
| Pisgah | PIZ-gah |
| Nebo | NEE-boh |
| Pethor | PEE-thor |
| Aram-naharaim | AIR-am nay-huh-RAY-im |
| Admah / Zeboiim | AD-mah / zeh-BOY-im |
| Hormah | HOR-mah |
| Chinnereth | KIN-eh-reth |
| Moreh | MOR-eh |
| Girgashites | GUR-guh-shites |
| Meribah-kadesh | MER-ih-bah KAY-desh |
| Abarim | AB-uh-rim |
| Beor | BEE-or |
| Jephunneh | jeh-FUN-eh |
| Eshcol | ESH-kol |

## Checks run

`python3 scripts/check-narration-scripts-lev-num-deut.py` (read-only, no network): for every scene the segments, with outer quotes restored, rebuild the BSB passage exactly; every verse of the passage is covered with no gap or repeat; every segment text is an exact substring of its labelled verses; keys match Exodus; every speaker id maps to Roger, Bill, Will or Bella; no generic `speaker` remains. Result: Leviticus 16 scenes, 859 verses OK; Numbers 60 scenes, 1,288 verses OK; Deuteronomy 36 scenes, 959 verses OK.

