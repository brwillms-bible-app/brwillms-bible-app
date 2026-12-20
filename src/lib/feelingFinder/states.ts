// Generated wording is copied from data/bsb-official.txt (Berean Standard Bible, public domain).
// tests/feeling-finder.test.ts re-checks every verse against that file.

export type FeelingTone = "heavy" | "searching" | "bright";

export interface FeelingVerse {
  verse: number;
  text: string;
}

export interface FeelingPassage {
  /** e.g. "Psalm 34:18" or "John 11:33-35". */
  reference: string;
  book: string;
  chapter: number;
  /** One plain sentence that places the passage in its story, so it is never an isolated one-liner. */
  leadIn: string;
  verses: FeelingVerse[];
}

export interface FeelingState {
  id: string;
  label: string;
  tone: FeelingTone;
  keywords: string[];
  passages: FeelingPassage[];
  reflection: string;
  /** An open, narrated Emmaus scene. */
  sceneId: string;
}

export const FEELING_STATES: FeelingState[] = [
  {
    "id": "grief",
    "label": "Grieving a loss",
    "tone": "heavy",
    "keywords": [
      "grief",
      "grieving",
      "grieve",
      "loss",
      "lost someone",
      "died",
      "death",
      "passed away",
      "funeral",
      "mourning",
      "mourn",
      "widow",
      "miss him",
      "miss her",
      "miss them"
    ],
    "passages": [
      {
        "reference": "John 11:33-35",
        "book": "John",
        "chapter": 11,
        "leadIn": "Mary and her friends are weeping at the tomb of her brother Lazarus, and Jesus comes to them.",
        "verses": [
          {
            "verse": 33,
            "text": "When Jesus saw her weeping, and the Jews who had come with her also weeping, He was deeply moved in spirit and troubled."
          },
          {
            "verse": 34,
            "text": "“Where have you put him?” He asked. “Come and see, Lord,” they answered."
          },
          {
            "verse": 35,
            "text": "Jesus wept."
          }
        ]
      },
      {
        "reference": "Psalm 34:18",
        "book": "Psalm",
        "chapter": 34,
        "leadIn": "A psalm of David, sung after God rescued him from a season of deep danger and fear.",
        "verses": [
          {
            "verse": 18,
            "text": "The LORD is near to the brokenhearted; He saves the contrite in spirit."
          }
        ]
      }
    ],
    "reflection": "Grief is love with nowhere to go, and the Bible does not hurry it. When Jesus stood at His friend's tomb, He did not give a speech first. He wept with the people who were weeping. Whatever you are carrying today, you do not have to carry it with a brave face.",
    "sceneId": "lazarus-come-out"
  },
  {
    "id": "lament",
    "label": "Pouring out a lament",
    "tone": "heavy",
    "keywords": [
      "lament",
      "lamenting",
      "cry out",
      "crying out",
      "how long",
      "complain to god",
      "pour out my heart",
      "angry at god",
      "why god",
      "why me"
    ],
    "passages": [
      {
        "reference": "Psalm 13:1-2",
        "book": "Psalm",
        "chapter": 13,
        "leadIn": "David opens a short psalm with four questions that all begin the same way.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. How long, O LORD? Will You forget me forever? How long will You hide Your face from me?"
          },
          {
            "verse": 2,
            "text": "How long must I wrestle in my soul, with sorrow in my heart each day? How long will my enemy dominate me?"
          }
        ]
      }
    ],
    "reflection": "A lament is a prayer, not a failure of faith. A large part of the Psalms is honest complaint brought straight to God, and God kept those prayers in Scripture. If all you can say right now is 'How long?', that is still a prayer He hears.",
    "sceneId": "exodus-israel-in-egypt"
  },
  {
    "id": "forsaken",
    "label": "Feeling abandoned by God",
    "tone": "heavy",
    "keywords": [
      "abandoned",
      "forsaken",
      "god has left",
      "god left me",
      "god is far",
      "far from god",
      "god is silent",
      "silence of god",
      "god doesn't hear",
      "god wont answer",
      "god won't answer",
      "feel alone with god"
    ],
    "passages": [
      {
        "reference": "Psalm 22:1-2",
        "book": "Psalm",
        "chapter": 22,
        "leadIn": "David's cry, which Jesus later prayed from the cross.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. To the tune of “The Doe of the Dawn.” A Psalm of David. My God, my God, why have You forsaken me? Why are You so far from saving me, so far from my words of groaning?"
          },
          {
            "verse": 2,
            "text": "I cry out by day, O my God, but You do not answer, and by night, but I have no rest."
          }
        ]
      },
      {
        "reference": "Psalm 88:13-14",
        "book": "Psalm",
        "chapter": 88,
        "leadIn": "The darkest psalm in the Bible ends without a happy turn; it simply keeps praying.",
        "verses": [
          {
            "verse": 13,
            "text": "But to You, O LORD, I cry for help; in the morning my prayer comes before You."
          },
          {
            "verse": 14,
            "text": "Why, O LORD, do You reject me? Why do You hide Your face from me?"
          }
        ]
      }
    ],
    "reflection": "Feeling abandoned by God is a feeling the Bible knows well. David cried it, and Jesus cried it on the cross. You can tell God that He feels far away. That honesty is not the opposite of faith; often it is faith refusing to let go.",
    "sceneId": "the-crucifixion"
  },
  {
    "id": "doubt",
    "label": "Doubting or questioning",
    "tone": "searching",
    "keywords": [
      "doubt",
      "doubts",
      "doubting",
      "unsure",
      "questioning",
      "question my faith",
      "losing my faith",
      "losing faith",
      "skeptic",
      "not sure i believe",
      "hard to believe",
      "unbelief"
    ],
    "passages": [
      {
        "reference": "Psalm 73:21-23",
        "book": "Psalm",
        "chapter": 73,
        "leadIn": "Asaph has just admitted how bitter and confused he felt watching the wicked prosper.",
        "verses": [
          {
            "verse": 21,
            "text": "When my heart was grieved and I was pierced within,"
          },
          {
            "verse": 22,
            "text": "I was senseless and ignorant; I was a brute beast before You."
          },
          {
            "verse": 23,
            "text": "Yet I am always with You; You hold my right hand."
          }
        ]
      },
      {
        "reference": "John 20:27",
        "book": "John",
        "chapter": 20,
        "leadIn": "Thomas had said he would not believe unless he saw the wounds himself. A week later Jesus comes to him.",
        "verses": [
          {
            "verse": 27,
            "text": "Then Jesus said to Thomas, “Put your finger here and look at My hands. Reach out your hand and put it into My side. Stop doubting and believe.”"
          }
        ]
      }
    ],
    "reflection": "Doubt is not the same as unbelief, and it is not a surprise to God. Asaph wrote his doubts into a psalm, and Jesus met Thomas in his questions instead of turning him away. Bring your questions honestly. You are welcome here with them.",
    "sceneId": "my-lord-and-my-god"
  },
  {
    "id": "exhausted",
    "label": "Exhausted and worn out",
    "tone": "heavy",
    "keywords": [
      "exhausted",
      "exhaustion",
      "tired",
      "worn out",
      "weary",
      "drained",
      "burned out",
      "burnt out",
      "burnout",
      "no energy",
      "running on empty",
      "fatigue",
      "so tired"
    ],
    "passages": [
      {
        "reference": "Matthew 11:28-30",
        "book": "Matthew",
        "chapter": 11,
        "leadIn": "Jesus speaks to people worn down by heavy burdens.",
        "verses": [
          {
            "verse": 28,
            "text": "Come to Me, all you who are weary and burdened, and I will give you rest."
          },
          {
            "verse": 29,
            "text": "Take My yoke upon you and learn from Me, for I am gentle and humble in heart, and you will find rest for your souls."
          },
          {
            "verse": 30,
            "text": "For My yoke is easy and My burden is light.”"
          }
        ]
      },
      {
        "reference": "1 Kings 19:3-5",
        "book": "1 Kings",
        "chapter": 19,
        "leadIn": "Elijah, right after his great victory on Mount Carmel, collapses in the wilderness.",
        "verses": [
          {
            "verse": 3,
            "text": "And Elijah was afraid and ran for his life. When he came to Beersheba in Judah, he left his servant there,"
          },
          {
            "verse": 4,
            "text": "while he himself went a day’s journey into the wilderness. He sat down under a broom tree and prayed that he might die. “I have had enough, LORD,” he said. “Take my life, for I am no better than my fathers.”"
          },
          {
            "verse": 5,
            "text": "Then he lay down under the broom tree and fell asleep. Suddenly an angel touched him and said, “Get up and eat.”"
          }
        ]
      }
    ],
    "reflection": "Being worn out is not a spiritual failure. Even Elijah, after his greatest day, sat down and said he had had enough, and God's first answer was not a lecture. He let Elijah sleep and gave him food. Rest is something God gives, not something you have to earn.",
    "sceneId": "exodus-manna-and-quail"
  },
  {
    "id": "angry",
    "label": "Angry",
    "tone": "heavy",
    "keywords": [
      "angry",
      "anger",
      "mad",
      "furious",
      "rage",
      "irritated",
      "resentful",
      "resentment",
      "frustrated",
      "frustration"
    ],
    "passages": [
      {
        "reference": "Psalm 4:4",
        "book": "Psalm",
        "chapter": 4,
        "leadIn": "David, pressed by people who shame him, speaks to his own heart.",
        "verses": [
          {
            "verse": 4,
            "text": "Be angry, yet do not sin; on your bed, search your heart and be still. Selah"
          }
        ]
      },
      {
        "reference": "Jonah 4:1-3",
        "book": "Jonah",
        "chapter": 4,
        "leadIn": "God has shown mercy to Nineveh, and Jonah is furious about it. He tells God exactly how he feels.",
        "verses": [
          {
            "verse": 1,
            "text": "Jonah, however, was greatly displeased, and he became angry."
          },
          {
            "verse": 2,
            "text": "So he prayed to the LORD, saying, “O LORD, is this not what I said while I was still in my own country? This is why I was so quick to flee toward Tarshish. I knew that You are a gracious and compassionate God, slow to anger, abounding in loving devotion—One who relents from sending disaster."
          },
          {
            "verse": 3,
            "text": "And now, O LORD, please take my life from me, for it is better for me to die than to live.”"
          }
        ]
      }
    ],
    "reflection": "Anger is not automatically sin. Scripture says, 'Be angry, yet do not sin,' which assumes anger will come. Jonah shouted his anger straight at God, and God answered him with a question, not with rejection. It is safe to be honest about what makes you angry, and worth asking what sits underneath it.",
    "sceneId": "cain-and-abel"
  },
  {
    "id": "anxious",
    "label": "Anxious or worried",
    "tone": "heavy",
    "keywords": [
      "anxious",
      "anxiety",
      "worried",
      "worry",
      "worrying",
      "nervous",
      "panic",
      "stressed",
      "stress",
      "on edge",
      "can't stop thinking",
      "overthinking",
      "restless"
    ],
    "passages": [
      {
        "reference": "Psalm 55:4-5",
        "book": "Psalm",
        "chapter": 55,
        "leadIn": "David describes what fear feels like in his own body, while people he trusted turn against him.",
        "verses": [
          {
            "verse": 4,
            "text": "My heart pounds within me, and the terrors of death assail me."
          },
          {
            "verse": 5,
            "text": "Fear and trembling grip me, and horror has overwhelmed me."
          }
        ]
      },
      {
        "reference": "1 Peter 5:7",
        "book": "1 Peter",
        "chapter": 5,
        "leadIn": "Peter writes to believers who are suffering and facing pressure.",
        "verses": [
          {
            "verse": 7,
            "text": "Cast all your anxiety on Him, because He cares for you."
          }
        ]
      }
    ],
    "reflection": "Anxiety is not something you can simply switch off, and the Bible never pretends it is. David wrote about his pounding heart and the horror that overwhelmed him. Peter's words are an invitation, not a scolding: you can hand the worry over, because God cares about you.",
    "sceneId": "luke-do-not-worry"
  },
  {
    "id": "lonely",
    "label": "Lonely",
    "tone": "heavy",
    "keywords": [
      "lonely",
      "loneliness",
      "alone",
      "isolated",
      "no friends",
      "nobody",
      "no one cares",
      "left out",
      "homesick"
    ],
    "passages": [
      {
        "reference": "Psalm 25:16-17",
        "book": "Psalm",
        "chapter": 25,
        "leadIn": "David prays from a place of trouble and isolation.",
        "verses": [
          {
            "verse": 16,
            "text": "Turn to me and be gracious, for I am lonely and afflicted."
          },
          {
            "verse": 17,
            "text": "The troubles of my heart increase; free me from my distress."
          }
        ]
      },
      {
        "reference": "Genesis 16:13",
        "book": "Genesis",
        "chapter": 16,
        "leadIn": "Hagar, a servant driven into the wilderness by Sarai, meets the LORD there.",
        "verses": [
          {
            "verse": 13,
            "text": "So Hagar gave this name to the LORD who had spoken to her: “You are the God who sees me,” for she said, “Here I have seen the One who sees me!”"
          }
        ]
      }
    ],
    "reflection": "Loneliness hurts, and it can make a person feel invisible. Hagar was alone in the wilderness when she gave God a name: 'You are the God who sees me.' David prayed plainly, 'I am lonely and afflicted.' You can say the same, and you can also reach out to a person today.",
    "sceneId": "hagar-god-who-sees"
  },
  {
    "id": "guilt",
    "label": "Guilty or ashamed",
    "tone": "heavy",
    "keywords": [
      "guilty",
      "guilt",
      "ashamed",
      "shame",
      "regret",
      "i messed up",
      "i failed",
      "failure",
      "bad person",
      "embarrassed",
      "humiliated"
    ],
    "passages": [
      {
        "reference": "Psalm 32:3-5",
        "book": "Psalm",
        "chapter": 32,
        "leadIn": "David describes what it was like to hide his sin, and what happened when he finally confessed.",
        "verses": [
          {
            "verse": 3,
            "text": "When I kept silent, my bones became brittle from my groaning all day long."
          },
          {
            "verse": 4,
            "text": "For day and night Your hand was heavy upon me; my strength was drained as in the summer heat. Selah"
          },
          {
            "verse": 5,
            "text": "Then I acknowledged my sin to You and did not hide my iniquity. I said, “I will confess my transgressions to the LORD,” and You forgave the guilt of my sin. Selah"
          }
        ]
      },
      {
        "reference": "Psalm 51:1-2",
        "book": "Psalm",
        "chapter": 51,
        "leadIn": "David's prayer after the prophet Nathan confronted him about Bathsheba.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. When Nathan the prophet came to him after his adultery with Bathsheba. Have mercy on me, O God, according to Your loving devotion; according to Your great compassion, blot out my transgressions."
          },
          {
            "verse": 2,
            "text": "Wash me clean of my iniquity and cleanse me from my sin."
          }
        ]
      }
    ],
    "reflection": "Guilt and shame can make a person hide, and hiding tends to make the weight heavier. David said that while he kept silent, it drained him, and that when he finally spoke, he found forgiveness. Coming honestly to God is not about being good enough first. It is about being open.",
    "sceneId": "luke-the-sinful-woman"
  },
  {
    "id": "afraid",
    "label": "Afraid",
    "tone": "heavy",
    "keywords": [
      "afraid",
      "fear",
      "scared",
      "frightened",
      "terrified",
      "fearful",
      "dread"
    ],
    "passages": [
      {
        "reference": "Psalm 56:3",
        "book": "Psalm",
        "chapter": 56,
        "leadIn": "David wrote this while the Philistines had seized him in Gath.",
        "verses": [
          {
            "verse": 3,
            "text": "When I am afraid, I put my trust in You."
          }
        ]
      },
      {
        "reference": "Isaiah 41:10",
        "book": "Isaiah",
        "chapter": 41,
        "leadIn": "God speaks to His people in exile, far from home.",
        "verses": [
          {
            "verse": 10,
            "text": "Do not fear, for I am with you; do not be afraid, for I am your God. I will strengthen you; I will surely help you; I will uphold you with My righteous right hand."
          }
        ]
      }
    ],
    "reflection": "Fear is a real response to real danger, and the Bible does not mock it. David did not say he never felt afraid. He said, 'When I am afraid, I put my trust in You.' God's promise in Isaiah is not that nothing hard will happen, but that He is with His people in it.",
    "sceneId": "exodus-pursued-to-the-sea"
  },
  {
    "id": "waiting",
    "label": "Waiting, and tired of waiting",
    "tone": "searching",
    "keywords": [
      "waiting",
      "wait",
      "still waiting",
      "how long until",
      "impatient",
      "delayed",
      "no answer yet",
      "stuck"
    ],
    "passages": [
      {
        "reference": "Psalm 40:1",
        "book": "Psalm",
        "chapter": 40,
        "leadIn": "David looks back on a long season of waiting.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. I waited patiently for the LORD; He inclined to me and heard my cry."
          }
        ]
      },
      {
        "reference": "Psalm 27:13-14",
        "book": "Psalm",
        "chapter": 27,
        "leadIn": "David has asked God not to hide His face, and closes by speaking to himself.",
        "verses": [
          {
            "verse": 13,
            "text": "Still I am certain to see the goodness of the LORD in the land of the living."
          },
          {
            "verse": 14,
            "text": "Wait patiently for the LORD; be strong and courageous. Wait patiently for the LORD!"
          }
        ]
      }
    ],
    "reflection": "Waiting is one of the hardest places to be, especially when no one can tell you how long it will last. Scripture is full of people who waited: Abraham and Sarah, Hannah, David. David does not pretend waiting is easy. He remembers that God heard him, and he tells his own soul to keep waiting.",
    "sceneId": "covenant-promise"
  },
  {
    "id": "heartbroken",
    "label": "Heartbroken",
    "tone": "heavy",
    "keywords": [
      "heartbroken",
      "heartbreak",
      "heart broken",
      "broken heart",
      "brokenhearted",
      "breakup",
      "broke up",
      "divorce",
      "divorced",
      "dumped",
      "rejected by"
    ],
    "passages": [
      {
        "reference": "Psalm 34:18",
        "book": "Psalm",
        "chapter": 34,
        "leadIn": "A psalm of David, sung after God rescued him from a season of deep danger and fear.",
        "verses": [
          {
            "verse": 18,
            "text": "The LORD is near to the brokenhearted; He saves the contrite in spirit."
          }
        ]
      },
      {
        "reference": "Psalm 147:3",
        "book": "Psalm",
        "chapter": 147,
        "leadIn": "A song of praise that remembers what God does for the hurting.",
        "verses": [
          {
            "verse": 3,
            "text": "He heals the brokenhearted and binds up their wounds."
          }
        ]
      }
    ],
    "reflection": "A broken heart is not something to be talked out of quickly. The promise here is not that the pain will vanish, but that God comes near to people who are brokenhearted, and that He binds up wounds, which takes time. Let yourself grieve what was lost.",
    "sceneId": "it-was-leah"
  },
  {
    "id": "tempted",
    "label": "Struggling with temptation",
    "tone": "searching",
    "keywords": [
      "tempted",
      "temptation",
      "urge",
      "addiction",
      "addicted",
      "relapse",
      "can't stop",
      "habit i can't break",
      "lust",
      "craving"
    ],
    "passages": [
      {
        "reference": "Hebrews 4:15-16",
        "book": "Hebrews",
        "chapter": 4,
        "leadIn": "The writer describes Jesus as a high priest who understands weakness.",
        "verses": [
          {
            "verse": 15,
            "text": "For we do not have a high priest who is unable to sympathize with our weaknesses, but we have one who was tempted in every way that we are, yet was without sin."
          },
          {
            "verse": 16,
            "text": "Let us then approach the throne of grace with confidence, so that we may receive mercy and find grace to help us in our time of need."
          }
        ]
      },
      {
        "reference": "1 Corinthians 10:13",
        "book": "1 Corinthians",
        "chapter": 10,
        "leadIn": "Paul writes to a church surrounded by pressures to compromise.",
        "verses": [
          {
            "verse": 13,
            "text": "No temptation has seized you except what is common to man. And God is faithful; He will not let you be tempted beyond what you can bear. But when you are tempted, He will also provide an escape, so that you can stand up under it."
          }
        ]
      }
    ],
    "reflection": "Facing temptation does not make you a fraud. Jesus Himself was tempted, and He understands weakness from the inside. Paul reminds the church that temptation is common to everyone, and that God is faithful. If you need help, reaching out to a trusted person is a strong and wise step.",
    "sceneId": "luke-the-temptation"
  },
  {
    "id": "unseen",
    "label": "Feeling unseen or forgotten",
    "tone": "heavy",
    "keywords": [
      "unseen",
      "invisible",
      "forgotten",
      "overlooked",
      "nobody notices",
      "no one notices",
      "ignored",
      "unnoticed",
      "not valued",
      "don't matter",
      "dont matter"
    ],
    "passages": [
      {
        "reference": "Genesis 16:13",
        "book": "Genesis",
        "chapter": 16,
        "leadIn": "Hagar, mistreated and alone in the wilderness, is found by the LORD.",
        "verses": [
          {
            "verse": 13,
            "text": "So Hagar gave this name to the LORD who had spoken to her: “You are the God who sees me,” for she said, “Here I have seen the One who sees me!”"
          }
        ]
      },
      {
        "reference": "Psalm 139:1-3",
        "book": "Psalm",
        "chapter": 139,
        "leadIn": "David reflects on how completely God knows him.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. O LORD, You have searched me and known me."
          },
          {
            "verse": 2,
            "text": "You know when I sit and when I rise; You understand my thoughts from afar."
          },
          {
            "verse": 3,
            "text": "You search out my path and my lying down; You are aware of all my ways."
          }
        ]
      }
    ],
    "reflection": "Feeling unseen is a quiet kind of pain. Hagar was a servant with no power and no one speaking for her, and yet God saw her, and she named Him for it. Psalm 139 says God knows when you sit and when you rise. You are not overlooked by Him.",
    "sceneId": "hagar-god-who-sees"
  },
  {
    "id": "overwhelmed",
    "label": "Overwhelmed",
    "tone": "heavy",
    "keywords": [
      "overwhelmed",
      "overwhelm",
      "too much",
      "can't cope",
      "cant cope",
      "drowning",
      "swamped",
      "buried",
      "in over my head",
      "can't keep up"
    ],
    "passages": [
      {
        "reference": "Psalm 69:1-2",
        "book": "Psalm",
        "chapter": 69,
        "leadIn": "David prays as if he were sinking in deep water.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. To the tune of “Lilies.” Of David. Save me, O God, for the waters are up to my neck."
          },
          {
            "verse": 2,
            "text": "I have sunk into the miry depths, where there is no footing; I have drifted into deep waters, where the flood engulfs me."
          }
        ]
      },
      {
        "reference": "Exodus 18:17-18",
        "book": "Exodus",
        "chapter": 18,
        "leadIn": "Moses is judging the people from morning until evening, and his father-in-law Jethro watches.",
        "verses": [
          {
            "verse": 17,
            "text": "But Moses’ father-in-law said to him, “What you are doing is not good."
          },
          {
            "verse": 18,
            "text": "Surely you and these people with you will wear yourselves out, because the task is too heavy for you. You cannot handle it alone."
          }
        ]
      }
    ],
    "reflection": "Sometimes life feels like water up to the neck, and the Bible uses exactly that picture. David cried, 'Save me, O God.' Even Moses was carrying more than one person could carry, and the wise advice he received was that he did not have to do it alone. Asking for help is not weakness.",
    "sceneId": "luke-calming-the-storm"
  },
  {
    "id": "betrayed",
    "label": "Betrayed by someone I trusted",
    "tone": "heavy",
    "keywords": [
      "betrayed",
      "betrayal",
      "backstabbed",
      "lied to me",
      "cheated on",
      "trust broken",
      "stabbed in the back",
      "deceived"
    ],
    "passages": [
      {
        "reference": "Psalm 55:12-14",
        "book": "Psalm",
        "chapter": 55,
        "leadIn": "David describes the pain of being hurt by a close friend.",
        "verses": [
          {
            "verse": 12,
            "text": "For it is not an enemy who insults me; that I could endure. It is not a foe who rises against me; from him I could hide."
          },
          {
            "verse": 13,
            "text": "But it is you, a man like myself, my companion and close friend."
          },
          {
            "verse": 14,
            "text": "We shared sweet fellowship together; we walked with the crowd into the house of God."
          }
        ]
      },
      {
        "reference": "Genesis 45:4-5",
        "book": "Genesis",
        "chapter": 45,
        "leadIn": "Joseph, sold into slavery by his own brothers years earlier, reveals who he is to them.",
        "verses": [
          {
            "verse": 4,
            "text": "Then Joseph said to his brothers, “Please come near me.” And they did so. “I am Joseph, your brother,” he said, “the one you sold into Egypt!"
          },
          {
            "verse": 5,
            "text": "And now, do not be distressed or angry with yourselves that you sold me into this place, because it was to save lives that God sent me before you."
          }
        ]
      }
    ],
    "reflection": "Betrayal by someone close cuts deeper than harm from a stranger, and Scripture says so plainly. David wrote about the companion who walked with him to the house of God. Joseph's story does not excuse what his brothers did, but it shows that betrayal does not have to be the end of the story. Healing can be slow, and that is all right.",
    "sceneId": "joseph-reveals-himself"
  },
  {
    "id": "grateful",
    "label": "Grateful",
    "tone": "bright",
    "keywords": [
      "grateful",
      "gratitude",
      "thankful",
      "thanks",
      "blessed",
      "appreciate"
    ],
    "passages": [
      {
        "reference": "Psalm 103:1-2",
        "book": "Psalm",
        "chapter": 103,
        "leadIn": "David calls his whole self to remember God's goodness.",
        "verses": [
          {
            "verse": 1,
            "text": "Of David. Bless the LORD, O my soul; all that is within me, bless His holy name."
          },
          {
            "verse": 2,
            "text": "Bless the LORD, O my soul, and do not forget all His kind deeds—"
          }
        ]
      },
      {
        "reference": "Psalm 100:4-5",
        "book": "Psalm",
        "chapter": 100,
        "leadIn": "A psalm for giving thanks.",
        "verses": [
          {
            "verse": 4,
            "text": "Enter His gates with thanksgiving and His courts with praise; give thanks to Him and bless His name."
          },
          {
            "verse": 5,
            "text": "For the LORD is good, and His loving devotion endures forever; His faithfulness continues to all generations."
          }
        ]
      }
    ],
    "reflection": "Gratitude is worth pausing for. David tells his own soul not to forget God's kind deeds, which suggests that remembering takes intention. If something good has happened, it is good to name it and to thank God for it.",
    "sceneId": "dove-and-altar"
  },
  {
    "id": "joyful",
    "label": "Joyful",
    "tone": "bright",
    "keywords": [
      "joy",
      "joyful",
      "happy",
      "happiness",
      "celebrate",
      "celebrating",
      "great news",
      "excited"
    ],
    "passages": [
      {
        "reference": "Psalm 126:2-3",
        "book": "Psalm",
        "chapter": 126,
        "leadIn": "Israel remembers being brought home from exile.",
        "verses": [
          {
            "verse": 2,
            "text": "Then our mouths were filled with laughter, our tongues with shouts of joy. Then it was said among the nations, “The LORD has done great things for them.”"
          },
          {
            "verse": 3,
            "text": "The LORD has done great things for us; we are filled with joy."
          }
        ]
      },
      {
        "reference": "John 16:22",
        "book": "John",
        "chapter": 16,
        "leadIn": "Jesus speaks to His disciples the night before the cross, when they are full of sorrow.",
        "verses": [
          {
            "verse": 22,
            "text": "So also you have sorrow now, but I will see you again and your hearts will rejoice, and no one will take away your joy."
          }
        ]
      }
    ],
    "reflection": "Joy is a gift to receive with open hands. The people in Psalm 126 laughed and shouted because the LORD had done great things for them. If today is a good day, enjoy it, share it, and thank God for it.",
    "sceneId": "exodus-the-song-of-the-sea"
  },
  {
    "id": "wonder",
    "label": "Full of wonder",
    "tone": "bright",
    "keywords": [
      "wonder",
      "wondering at",
      "amazed",
      "amazement",
      "marvel",
      "curious about god"
    ],
    "passages": [
      {
        "reference": "Psalm 8:3-4",
        "book": "Psalm",
        "chapter": 8,
        "leadIn": "David looks up at the night sky.",
        "verses": [
          {
            "verse": 3,
            "text": "When I behold Your heavens, the work of Your fingers, the moon and the stars, which You have set in place—"
          },
          {
            "verse": 4,
            "text": "what is man that You are mindful of him, or the son of man that You care for him?"
          }
        ]
      },
      {
        "reference": "Psalm 19:1",
        "book": "Psalm",
        "chapter": 19,
        "leadIn": "A psalm about what creation says about its Maker.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. The heavens declare the glory of God; the skies proclaim the work of His hands."
          }
        ]
      }
    ],
    "reflection": "Wonder slows us down and lifts our eyes. David looked at the moon and stars and was amazed that God would care about people at all. If you are feeling that sense of wonder today, let it lead you into gratitude.",
    "sceneId": "creation-sun-stars-animals"
  },
  {
    "id": "awe",
    "label": "In awe of God",
    "tone": "bright",
    "keywords": [
      "awe",
      "awesome god",
      "overwhelmed by god",
      "holy",
      "majesty",
      "reverence"
    ],
    "passages": [
      {
        "reference": "Isaiah 40:26",
        "book": "Isaiah",
        "chapter": 40,
        "leadIn": "Isaiah speaks to God's people in exile, reminding them who made the stars.",
        "verses": [
          {
            "verse": 26,
            "text": "Lift up your eyes on high: Who created all these? He leads forth the starry host by number; He calls each one by name. Because of His great power and mighty strength, not one of them is missing."
          }
        ]
      },
      {
        "reference": "Psalm 19:1",
        "book": "Psalm",
        "chapter": 19,
        "leadIn": "A psalm about what creation says about its Maker.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. The heavens declare the glory of God; the skies proclaim the work of His hands."
          }
        ]
      }
    ],
    "reflection": "Awe is the feeling of being small in the best way, standing before Someone far greater. Isaiah points to the stars and says the One who made them calls each by name. The God who holds the heavens is the same God who knows you.",
    "sceneId": "exodus-at-mount-sinai"
  },
  {
    "id": "peaceful",
    "label": "At peace",
    "tone": "bright",
    "keywords": [
      "peace",
      "peaceful",
      "calm",
      "content",
      "settled",
      "quiet heart",
      "rested"
    ],
    "passages": [
      {
        "reference": "John 14:27",
        "book": "John",
        "chapter": 14,
        "leadIn": "Jesus speaks to His disciples on the night before the cross.",
        "verses": [
          {
            "verse": 27,
            "text": "Peace I leave with you; My peace I give to you. I do not give to you as the world gives. Do not let your hearts be troubled; do not be afraid."
          }
        ]
      },
      {
        "reference": "Psalm 23:1-3",
        "book": "Psalm",
        "chapter": 23,
        "leadIn": "David's psalm of the LORD as shepherd.",
        "verses": [
          {
            "verse": 1,
            "text": "A Psalm of David. The LORD is my shepherd; I shall not want."
          },
          {
            "verse": 2,
            "text": "He makes me lie down in green pastures; He leads me beside quiet waters."
          },
          {
            "verse": 3,
            "text": "He restores my soul; He guides me in the paths of righteousness for the sake of His name."
          }
        ]
      }
    ],
    "reflection": "Peace in the Bible is more than the absence of trouble. Jesus offered His peace to friends who were about to face the hardest night of their lives. If you are feeling peace today, rest in it, and remember where it comes from.",
    "sceneId": "another-advocate"
  },
  {
    "id": "guidance",
    "label": "Seeking guidance",
    "tone": "searching",
    "keywords": [
      "guidance",
      "guide me",
      "direction",
      "decision",
      "decide",
      "what should i do",
      "confused",
      "which way",
      "wisdom",
      "lost my way",
      "crossroads"
    ],
    "passages": [
      {
        "reference": "Psalm 25:4-5",
        "book": "Psalm",
        "chapter": 25,
        "leadIn": "David asks God to teach him.",
        "verses": [
          {
            "verse": 4,
            "text": "Show me Your ways, O LORD; teach me Your paths."
          },
          {
            "verse": 5,
            "text": "Guide me in Your truth and teach me, for You are the God of my salvation; all day long I wait for You."
          }
        ]
      },
      {
        "reference": "James 1:5",
        "book": "James",
        "chapter": 1,
        "leadIn": "James writes to believers scattered and facing trials.",
        "verses": [
          {
            "verse": 5,
            "text": "Now if any of you lacks wisdom, he should ask God, who gives generously to all without finding fault, and it will be given to him."
          }
        ]
      }
    ],
    "reflection": "Asking for guidance is a good prayer, and many people in Scripture prayed it. David asked God to show him His ways and teach him His paths. James promises that God gives wisdom generously, without finding fault. Take your time, pray, and seek wise counsel from people you trust.",
    "sceneId": "abram-called"
  },
  {
    "id": "courage",
    "label": "Needing courage",
    "tone": "searching",
    "keywords": [
      "courage",
      "brave",
      "bravery",
      "scared to",
      "nervous about",
      "facing",
      "big step",
      "afraid to",
      "need strength"
    ],
    "passages": [
      {
        "reference": "Joshua 1:9",
        "book": "Joshua",
        "chapter": 1,
        "leadIn": "Moses has died, and Joshua must lead Israel into the land.",
        "verses": [
          {
            "verse": 9,
            "text": "Have I not commanded you to be strong and courageous? Do not be afraid; do not be discouraged, for the LORD your God is with you wherever you go.”"
          }
        ]
      },
      {
        "reference": "Psalm 31:24",
        "book": "Psalm",
        "chapter": 31,
        "leadIn": "David, in distress, turns to encourage everyone who hopes in the LORD.",
        "verses": [
          {
            "verse": 24,
            "text": "Be strong and courageous, all you who hope in the LORD."
          }
        ]
      }
    ],
    "reflection": "Courage is not the absence of fear. It is taking the next step while afraid. When God told Joshua to be strong and courageous, He gave the reason in the same breath: 'the LORD your God is with you wherever you go.' You do not have to feel brave to be held.",
    "sceneId": "joshua-be-strong-and-courageous"
  },
  {
    "id": "forgiveness",
    "label": "Needing to forgive, or to be forgiven",
    "tone": "searching",
    "keywords": [
      "forgive",
      "forgiveness",
      "forgiving",
      "can't forgive",
      "cant forgive",
      "need forgiveness",
      "grudge",
      "make amends",
      "reconcile"
    ],
    "passages": [
      {
        "reference": "Psalm 130:3-4",
        "book": "Psalm",
        "chapter": 130,
        "leadIn": "A song of ascents, prayed from the depths.",
        "verses": [
          {
            "verse": 3,
            "text": "If You, O LORD, kept track of iniquities, then who, O Lord, could stand?"
          },
          {
            "verse": 4,
            "text": "But with You there is forgiveness, so that You may be feared."
          }
        ]
      },
      {
        "reference": "Matthew 18:21-22",
        "book": "Matthew",
        "chapter": 18,
        "leadIn": "Peter asks Jesus how many times he must forgive someone who wrongs him.",
        "verses": [
          {
            "verse": 21,
            "text": "Then Peter came to Jesus and asked, “Lord, how many times shall I forgive my brother who sins against me? Up to seven times?”"
          },
          {
            "verse": 22,
            "text": "Jesus answered, “I tell you, not just seven times, but seventy-seven times!"
          }
        ]
      }
    ],
    "reflection": "Forgiveness can be one of the hardest things God asks of us, whether we need to receive it or to give it. Psalm 130 says that with the LORD there is forgiveness. Jesus' answer to Peter shows that forgiveness is not a one-time accounting. It is a road, and you do not have to walk it all today.",
    "sceneId": "brothers-reconcile"
  },
  {
    "id": "hope",
    "label": "Hoping, or looking for hope",
    "tone": "searching",
    "keywords": [
      "hope",
      "hopeful",
      "looking for hope",
      "need hope",
      "future",
      "new start",
      "fresh start"
    ],
    "passages": [
      {
        "reference": "Lamentations 3:21-23",
        "book": "Lamentations",
        "chapter": 3,
        "leadIn": "In the ruins of Jerusalem, the writer turns his thoughts toward God's character.",
        "verses": [
          {
            "verse": 21,
            "text": "Yet I call this to mind, and therefore I have hope:"
          },
          {
            "verse": 22,
            "text": "Because of the loving devotion of the LORD we are not consumed, for His mercies never fail."
          },
          {
            "verse": 23,
            "text": "They are new every morning; great is Your faithfulness!"
          }
        ]
      },
      {
        "reference": "Romans 15:13",
        "book": "Romans",
        "chapter": 15,
        "leadIn": "Paul's blessing for the church in Rome.",
        "verses": [
          {
            "verse": 13,
            "text": "Now may the God of hope fill you with all joy and peace as you believe in Him, so that you may overflow with hope by the power of the Holy Spirit."
          }
        ]
      }
    ],
    "reflection": "Biblical hope is not wishful thinking. In Lamentations, hope comes right in the middle of grief, when the writer calls God's faithfulness to mind. If you are hoping for something, or struggling to hope at all, you are in good company in Scripture.",
    "sceneId": "joshua-not-one-promise-failed"
  },
  {
    "id": "discouraged",
    "label": "Discouraged or downcast",
    "tone": "heavy",
    "keywords": [
      "discouraged",
      "downcast",
      "down",
      "sad",
      "unhappy",
      "low",
      "blue",
      "depressed mood",
      "heavy heart",
      "gloomy"
    ],
    "passages": [
      {
        "reference": "Psalm 42:5",
        "book": "Psalm",
        "chapter": 42,
        "leadIn": "The sons of Korah write while longing for God and remembering better days.",
        "verses": [
          {
            "verse": 5,
            "text": "Why are you downcast, O my soul? Why the unease within me? Put your hope in God, for I will yet praise Him for the salvation of His presence."
          }
        ]
      }
    ],
    "reflection": "The psalm writer talks to his own soul: 'Why are you downcast, O my soul?' He does not shame himself for feeling low. He names it, and then he points himself toward hope in God. It is all right to be honest about feeling down.",
    "sceneId": "ruths-vow"
  },
  {
    "id": "bitter",
    "label": "Bitter or disappointed",
    "tone": "heavy",
    "keywords": [
      "bitter",
      "bitterness",
      "disappointed",
      "disappointment",
      "let down",
      "unfair",
      "not fair",
      "resent"
    ],
    "passages": [
      {
        "reference": "Ruth 1:20-21",
        "book": "Ruth",
        "chapter": 1,
        "leadIn": "Naomi returns to Bethlehem after losing her husband and both sons in Moab.",
        "verses": [
          {
            "verse": 20,
            "text": "“Do not call me Naomi,” she replied. “Call me Mara, because the Almighty has dealt quite bitterly with me."
          },
          {
            "verse": 21,
            "text": "I went away full, but the LORD has brought me back empty. Why call me Naomi? After all, the LORD has testified against me, and the Almighty has afflicted me.”"
          }
        ]
      }
    ],
    "reflection": "Naomi did not hide her bitterness. She asked to be called Mara, which means bitter, and said the Almighty had dealt bitterly with her. God did not reject her for it, and the rest of Ruth's story shows Him quietly at work in her life. You can be honest about disappointment.",
    "sceneId": "return-to-bethlehem"
  },
  {
    "id": "weary-prayer",
    "label": "Worn down by sorrow",
    "tone": "heavy",
    "keywords": [
      "worn down",
      "drained by sorrow",
      "crying myself to sleep",
      "can't stop crying",
      "cant stop crying",
      "tears",
      "weeping"
    ],
    "passages": [
      {
        "reference": "Psalm 6:6-7",
        "book": "Psalm",
        "chapter": 6,
        "leadIn": "David prays in sickness and distress.",
        "verses": [
          {
            "verse": 6,
            "text": "I am weary from groaning; all night I flood my bed with weeping and drench my couch with tears."
          },
          {
            "verse": 7,
            "text": "My eyes fail from grief; they grow dim because of all my foes."
          }
        ]
      },
      {
        "reference": "Matthew 11:28-30",
        "book": "Matthew",
        "chapter": 11,
        "leadIn": "Jesus speaks to people worn down by heavy burdens.",
        "verses": [
          {
            "verse": 28,
            "text": "Come to Me, all you who are weary and burdened, and I will give you rest."
          },
          {
            "verse": 29,
            "text": "Take My yoke upon you and learn from Me, for I am gentle and humble in heart, and you will find rest for your souls."
          },
          {
            "verse": 30,
            "text": "For My yoke is easy and My burden is light.”"
          }
        ]
      }
    ],
    "reflection": "Some sorrow is so tiring that even sleep does not help. David wrote about flooding his bed with weeping. He brought that exhaustion to God rather than pretending it was not there. Jesus' invitation to the weary is gentle: come, and find rest.",
    "sceneId": "luke-mary-and-martha"
  },
  {
    "id": "inadequate",
    "label": "Feeling not good enough",
    "tone": "heavy",
    "keywords": [
      "not good enough",
      "inadequate",
      "worthless",
      "useless",
      "failure",
      "insecure",
      "don't measure up",
      "dont measure up",
      "imposter",
      "not enough"
    ],
    "passages": [
      {
        "reference": "Psalm 139:13-14",
        "book": "Psalm",
        "chapter": 139,
        "leadIn": "David reflects on how God formed him.",
        "verses": [
          {
            "verse": 13,
            "text": "For You formed my inmost being; You knit me together in my mother’s womb."
          },
          {
            "verse": 14,
            "text": "I praise You, for I am fearfully and wonderfully made. Marvelous are Your works, and I know this very well."
          }
        ]
      },
      {
        "reference": "Exodus 4:10",
        "book": "Exodus",
        "chapter": 4,
        "leadIn": "Moses has just been sent by God to Pharaoh, and he protests that he is not a good speaker.",
        "verses": [
          {
            "verse": 10,
            "text": "“Please, Lord,” Moses replied, “I have never been eloquent, neither in the past nor since You have spoken to Your servant, for I am slow of speech and tongue.”"
          }
        ]
      }
    ],
    "reflection": "Feeling not good enough is common, and even Moses felt it when God called him. Psalm 139 says you were knit together by God and are fearfully and wonderfully made. Your worth does not rise and fall with how well you perform today.",
    "sceneId": "creation-people"
  },
  {
    "id": "restless",
    "label": "Restless and unable to settle",
    "tone": "searching",
    "keywords": [
      "can't sleep",
      "cant sleep",
      "insomnia",
      "restless",
      "unsettled",
      "no peace",
      "mind racing",
      "agitated"
    ],
    "passages": [
      {
        "reference": "Psalm 62:1",
        "book": "Psalm",
        "chapter": 62,
        "leadIn": "David speaks about where his soul finds rest.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. According to Jeduthun. A Psalm of David. In God alone my soul finds rest; my salvation comes from Him."
          }
        ]
      },
      {
        "reference": "Psalm 4:4",
        "book": "Psalm",
        "chapter": 4,
        "leadIn": "David speaks to his own heart at night.",
        "verses": [
          {
            "verse": 4,
            "text": "Be angry, yet do not sin; on your bed, search your heart and be still. Selah"
          }
        ]
      }
    ],
    "reflection": "A restless mind at night can feel very loud. David wrote about searching his heart on his bed and being still, and about his soul finding rest in God alone. You do not have to solve everything tonight. It is enough to bring the restlessness to God.",
    "sceneId": "the-dream-at-bethel"
  },
  {
    "id": "thankful-relief",
    "label": "Relieved after a hard season",
    "tone": "bright",
    "keywords": [
      "relieved",
      "relief",
      "finally over",
      "made it through",
      "thankful it's over",
      "grateful it's over",
      "survived"
    ],
    "passages": [
      {
        "reference": "Psalm 40:1",
        "book": "Psalm",
        "chapter": 40,
        "leadIn": "David looks back on a long season of waiting.",
        "verses": [
          {
            "verse": 1,
            "text": "For the choirmaster. A Psalm of David. I waited patiently for the LORD; He inclined to me and heard my cry."
          }
        ]
      },
      {
        "reference": "Psalm 126:2-3",
        "book": "Psalm",
        "chapter": 126,
        "leadIn": "Israel remembers being brought home from exile.",
        "verses": [
          {
            "verse": 2,
            "text": "Then our mouths were filled with laughter, our tongues with shouts of joy. Then it was said among the nations, “The LORD has done great things for them.”"
          },
          {
            "verse": 3,
            "text": "The LORD has done great things for us; we are filled with joy."
          }
        ]
      }
    ],
    "reflection": "Relief after a hard season is worth honoring. David said he waited patiently, and that God inclined to him and heard his cry. If you have come through something difficult, it is good to look back, breathe, and give thanks.",
    "sceneId": "exodus-through-the-sea"
  },
  {
    "id": "seeking",
    "label": "Seeking God, or curious",
    "tone": "searching",
    "keywords": [
      "seeking",
      "searching",
      "curious",
      "want to know god",
      "looking for god",
      "new to the bible",
      "new to faith",
      "exploring faith",
      "who is god"
    ],
    "passages": [
      {
        "reference": "Psalm 27:13-14",
        "book": "Psalm",
        "chapter": 27,
        "leadIn": "David has asked God not to hide His face, and closes by speaking to himself.",
        "verses": [
          {
            "verse": 13,
            "text": "Still I am certain to see the goodness of the LORD in the land of the living."
          },
          {
            "verse": 14,
            "text": "Wait patiently for the LORD; be strong and courageous. Wait patiently for the LORD!"
          }
        ]
      },
      {
        "reference": "John 1:38-39",
        "book": "John",
        "chapter": 1,
        "leadIn": "Two of John's disciples follow Jesus, and He turns and asks what they want.",
        "verses": [
          {
            "verse": 38,
            "text": "Jesus turned and saw them following. “What do you want?” He asked. They said to Him, “Rabbi” (which means Teacher), “where are You staying?”"
          },
          {
            "verse": 39,
            "text": "“Come and see,” He replied. So they went and saw where He was staying, and spent that day with Him. It was about the tenth hour."
          }
        ]
      }
    ],
    "reflection": "If you are curious about God, or looking for Him, you are welcome to take your time. When two men began following Jesus, His first words to them were a question: 'What do you want?' He invites honest seeking.",
    "sceneId": "come-and-see"
  }
];

/** Tender passages shown with the crisis note. Never cheerful. */
export const CRISIS_PASSAGES: FeelingPassage[] = [
  {
    "reference": "Psalm 34:18",
    "book": "Psalm",
    "chapter": 34,
    "leadIn": "A psalm of David, sung after God rescued him from a season of deep danger and fear.",
    "verses": [
      {
        "verse": 18,
        "text": "The LORD is near to the brokenhearted; He saves the contrite in spirit."
      }
    ]
  },
  {
    "reference": "Psalm 9:9-10",
    "book": "Psalm",
    "chapter": 9,
    "leadIn": "David praises God as a refuge for people in trouble.",
    "verses": [
      {
        "verse": 9,
        "text": "The LORD is a refuge for the oppressed, a stronghold in times of trouble."
      },
      {
        "verse": 10,
        "text": "Those who know Your name trust in You, for You, O LORD, have not forsaken those who seek You."
      }
    ]
  },
  {
    "reference": "1 Kings 19:3-5",
    "book": "1 Kings",
    "chapter": 19,
    "leadIn": "Elijah, exhausted and afraid, prays that he might die, and God responds by caring for his body.",
    "verses": [
      {
        "verse": 3,
        "text": "And Elijah was afraid and ran for his life. When he came to Beersheba in Judah, he left his servant there,"
      },
      {
        "verse": 4,
        "text": "while he himself went a day’s journey into the wilderness. He sat down under a broom tree and prayed that he might die. “I have had enough, LORD,” he said. “Take my life, for I am no better than my fathers.”"
      },
      {
        "verse": 5,
        "text": "Then he lay down under the broom tree and fell asleep. Suddenly an angel touched him and said, “Get up and eat.”"
      }
    ]
  }
];
