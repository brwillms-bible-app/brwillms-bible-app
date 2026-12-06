#!/usr/bin/env python3
"""Builds the Gospel of John book data (John 1–21) (scenes, hub index, cards, cast, reflections, maps, objectives).

Stores verse REFERENCES only; no Scripture text is written here. Re-runnable: John entries are
replaced, Genesis entries are left untouched.
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import john_data_7_21 as LATER  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]
D = ROOT / "src/data"


def load(p):
    return json.loads((D / p).read_text())


def save(p, data):
    (D / p).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


# id, title, passage, canonical, mapId, mapRoute, castIds, duration, objective
SCENES = [
    ("the-word-became-flesh", "The Word Became Flesh", "John 1:1-18", "JHN.1.1-JHN.1.18", "john-land", None, ["narrator", "john_baptist"], 120,
     ("john1-word-made-flesh", "The Word who was with God and was God became a real human and lived among us, full of grace and truth.")),
    ("the-lamb-of-god", "The Lamb of God", "John 1:19-34", "JHN.1.19-JHN.1.34", "john-land", None, ["john_baptist", "jesus"], 120,
     ("john1-lamb-of-god", "John the Baptist points away from himself to Jesus, the Lamb of God who takes away the sin of the world.")),
    ("come-and-see", "Come and See", "John 1:35-51", "JHN.1.35-JHN.1.51", "john-land", None, ["jesus", "andrew", "peter", "philip", "nathanael"], 130,
     ("john1-come-and-see", "Jesus invites the first disciples to come and see, and they bring their friends to meet Him.")),
    ("water-into-wine", "Water into Wine", "John 2:1-12", "JHN.2.1-JHN.2.12", "john-land", None, ["jesus", "mary"], 110,
     ("john2-first-sign", "At a wedding in Cana, Jesus turns water into wine, the first sign that shows His glory.")),
    ("the-temple-courts", "My Father's House", "John 2:13-25", "JHN.2.13-JHN.2.25", "john-land", None, ["jesus"], 110,
     ("john2-fathers-house", "Jesus cares about worship in His Father's house and speaks of a temple raised in three days.")),
    ("nicodemus-at-night", "Nicodemus at Night", "John 3:1-21", "JHN.3.1-JHN.3.21", "john-land", None, ["jesus", "nicodemus"], 150,
     ("john3-born-again", "Jesus tells Nicodemus that we must be born again, because God so loved the world that He gave His Son.")),
    ("he-must-increase", "He Must Increase", "John 3:22-36", "JHN.3.22-JHN.3.36", "john-land", None, ["john_baptist"], 120,
     ("john3-he-must-increase", "John the Baptist is glad to make room for Jesus: “He must increase; I must decrease.”")),
    ("the-woman-at-the-well", "The Woman at the Well", "John 4:1-26", "JHN.4.1-JHN.4.26", "john-land", "judea-to-galilee", ["jesus", "samaritan_woman"], 160,
     ("john4-living-water", "At Jacob's well Jesus offers a Samaritan woman living water and tells her plainly that He is the Messiah.")),
    ("fields-ripe-for-harvest", "Fields Ripe for Harvest", "John 4:27-42", "JHN.4.27-JHN.4.42", "john-land", None, ["jesus", "samaritan_woman"], 120,
     ("john4-savior-of-the-world", "The woman's whole town comes to hear Jesus and believes that He is the Savior of the world.")),
    ("the-officials-son", "The Official's Son", "John 4:43-54", "JHN.4.43-JHN.4.54", "john-land", "cana-to-capernaum", ["jesus", "royal_official"], 100,
     ("john4-take-jesus-at-his-word", "A royal official takes Jesus at His word, and his son is healed from miles away.")),
    ("the-pool-of-bethesda", "The Pool of Bethesda", "John 5:1-18", "JHN.5.1-JHN.5.18", "john-land", None, ["jesus", "healed_man"], 120,
     ("john5-get-up", "Jesus asks a man who waited 38 years, “Do you want to get well?” and tells him to get up, pick up his mat, and walk.")),
    ("the-son-gives-life", "The Son Gives Life", "John 5:19-47", "JHN.5.19-JHN.5.47", "john-land", None, ["jesus"], 180,
     ("john5-son-gives-life", "Jesus says the Father has given the Son power to give life, and whoever hears and believes has eternal life.")),
    ("feeding-the-five-thousand", "Five Loaves and Two Fish", "John 6:1-15", "JHN.6.1-JHN.6.15", "john-galilee", None, ["jesus", "philip", "andrew"], 120,
     ("john6-five-loaves", "Jesus feeds a huge crowd with a boy's five loaves and two fish, and there are twelve baskets left over.")),
    ("walking-on-the-water", "It Is I", "John 6:16-21", "JHN.6.16-JHN.6.21", "john-galilee", None, ["jesus"], 70,
     ("john6-it-is-i", "In the dark and the wind, Jesus comes to His friends on the water and says, “It is I; do not be afraid.”")),
    ("the-bread-of-life", "I Am the Bread of Life", "John 6:22-40", "JHN.6.22-JHN.6.40", "john-galilee", None, ["jesus"], 150,
     ("john6-bread-of-life", "Jesus says He is the bread of life: whoever comes to Him will never hunger.")),
    ("words-of-eternal-life", "Words of Eternal Life", "John 6:41-71", "JHN.6.41-JHN.6.71", "john-galilee", None, ["jesus", "peter"], 180,
     ("john6-to-whom-would-we-go", "When many turn away, Peter answers, “Lord, to whom would we go? You have the words of eternal life.”")),
] + LATER.SCENES


def scene_image(sid):
    return f"/art/john-{sid}.jpg"


# ---- scenes.json (playable scenes) ----
scenes = load("scenes.json")
john_ids = {s[0] for s in SCENES}
scenes["scenes"] = [s for s in scenes["scenes"] if s["id"] not in john_ids]
for sid, title, passage, _canon, map_id, route, _cast, dur, (obj_id, _t) in SCENES:
    entry = {"id": sid, "book": "John", "title": title, "passage": passage, "image": scene_image(sid),
             "duration": dur, "palette": "gospels", "mapId": map_id, "objectiveId": obj_id}
    if route:
        entry["mapRoute"] = route
    scenes["scenes"].append(entry)
save("scenes.json", scenes)

# ---- objectives.json ----
objs = load("objectives.json")
for *_rest, (obj_id, text) in SCENES:
    objs["objectives"][obj_id] = {"title": "Learning Objective", "text": text}
save("objectives.json", objs)

# ---- maps.json ----
maps = load("maps.json")
maps["maps"]["john-land"] = {
    "title": "Galilee, Samaria, and Judea",
    "context": "Jesus' travels in John: the Jordan, Cana and Capernaum in Galilee, Jacob's well in Samaria, and the temple in Jerusalem. Cana and Bethany beyond the Jordan are traditional or possible sites.",
    "center": [35.4, 32.25],
    "zoom": 7.6,
    "places": [
        {"name": "Sea of Galilee", "lng": 35.59, "lat": 32.82, "x": 64, "y": 20},
        {"name": "Capernaum", "lng": 35.575, "lat": 32.88, "x": 62, "y": 14},
        {"name": "Cana (traditional site)", "lng": 35.34, "lat": 32.75, "x": 47, "y": 22},
        {"name": "Nazareth", "lng": 35.30, "lat": 32.70, "x": 44, "y": 27},
        {"name": "Sychar and Jacob's well", "lng": 35.285, "lat": 32.21, "x": 45, "y": 50},
        {"name": "Jerusalem", "lng": 35.235, "lat": 31.778, "x": 44, "y": 72},
        {"name": "Bethany beyond the Jordan (possible site)", "lng": 35.55, "lat": 31.84, "x": 64, "y": 68},
        {"name": "Jordan River", "lng": 35.57, "lat": 32.3, "x": 66, "y": 45},
        {"name": "Tiberias", "lng": 35.53, "lat": 32.79, "x": 58, "y": 24, "note": "Boats came from here (John 6:23)"},
    ],
}
# Closer Sea of Galilee map for the John 6 scenes (6:1 calls it the Sea of Tiberias).
maps["maps"]["john-galilee"] = {
    "title": "The Sea of Galilee (Sea of Tiberias)",
    "context": "John 6 happens around the Sea of Galilee, which John also calls the Sea of Tiberias (6:1, 21:1). The crowd eats the bread on a hillside by the shore, the disciples row toward Capernaum at night, and the next day boats from Tiberias land near the place where the people had eaten (6:23). After the resurrection, Jesus meets the disciples again on this shore (21:1-14). Locations are approximate.",
    "center": [35.57, 32.83],
    "zoom": 10.2,
    "places": [
        {"name": "Tiberias", "lng": 35.53, "lat": 32.79, "x": 34, "y": 58, "note": "Boats came from here (John 6:23)"},
        {"name": "Capernaum", "lng": 35.575, "lat": 32.88, "x": 50, "y": 22, "note": "The disciples row here; Jesus teaches in the synagogue (John 6:17, 6:59)"},
        {"name": "Bethsaida (possible site)", "lng": 35.63, "lat": 32.91, "x": 70, "y": 16},
        {"name": "Hillside where the crowd ate (traditional site)", "lng": 35.548, "lat": 32.872, "x": 40, "y": 30},
        {"name": "Sea of Galilee", "lng": 35.59, "lat": 32.82, "x": 56, "y": 48},
    ],
}
maps["routes"]["judea-to-galilee"] = {
    "title": "Judea to Galilee, through Samaria",
    "context": "Jesus leaves Judea for Galilee and has to pass through Samaria, stopping at Jacob's well near Sychar (John 4:3-6). This line shows an approximate route, not an exact historical path.",
    "stops": [
        {"name": "Judea", "lng": 35.25, "lat": 31.8, "kind": "start"},
        {"name": "Sychar (Jacob's well)", "lng": 35.285, "lat": 32.21, "kind": "via"},
        {"name": "Cana", "lng": 35.34, "lat": 32.75, "kind": "end"},
    ],
    "path": [[35.25, 31.8], [35.27, 32.0], [35.285, 32.21], [35.3, 32.45], [35.34, 32.75]],
}
maps["routes"]["cana-to-capernaum"] = {
    "title": "Cana to Capernaum",
    "context": "The royal official walks from Cana back down to Capernaum by the Sea of Galilee, and his servants meet him on the road (John 4:46-53). Approximate route.",
    "stops": [
        {"name": "Cana", "lng": 35.34, "lat": 32.75, "kind": "start"},
        {"name": "Capernaum", "lng": 35.575, "lat": 32.88, "kind": "end"},
    ],
    "path": [[35.34, 32.75], [35.42, 32.8], [35.5, 32.84], [35.575, 32.88]],
}
maps["maps"]["john-jerusalem"] = LATER.JERUSALEM_MAP
maps["routes"]["bethany-to-jerusalem"] = LATER.BETHANY_ROUTE
save("maps.json", maps)

# ---- books/john.json (hub index) ----
book = {
    "id": "john",
    "slug": "john",
    "name": "John",
    "subtitle": "So That You May Believe",
    "introKey": "John",
    "castFile": "src/data/cast/john.json",
    "timelineIds": ["life-of-jesus"],
    "mapId": "john-land",
    "overviewRouteIds": ["judea-to-galilee", "cana-to-capernaum", "bethany-to-jerusalem"],
    "featuredSceneId": "the-word-became-flesh",
    "defaultPalette": "gospels",
    "scenes": [],
    "discussions": [
        {"id": "book-so-that-you-may-believe", "draft": True, "scope": "book",
         "prompt": "John says he wrote his book so that we may believe Jesus is the Christ, the Son of God, and have life in His name. What is one thing about Jesus you want to understand better?"},
    ],
}
QUESTIONS = {
    "the-word-became-flesh": "John says the Word became flesh and lived among us. Why do you think God chose to come close to us as a real person?",
    "the-lamb-of-god": "John the Baptist points people away from himself and toward Jesus. How can you point a friend toward Jesus?",
    "come-and-see": "Philip doesn't argue with Nathanael. His whole answer is “Come and see,” and he leaves the rest to Jesus. Who could you invite to come and see?",
    "water-into-wine": "Mary tells the servants, “Do whatever He tells you.” What would it look like to do that this week?",
    "the-temple-courts": "Jesus calls the temple His Father's house. How can we make worship a place for everyone?",
    "nicodemus-at-night": "Nicodemus came with honest questions. What questions would you like to ask Jesus?",
    "he-must-increase": "John the Baptist is happy for Jesus to get the attention. When is it hard to let someone else shine?",
    "the-woman-at-the-well": "Jesus talks kindly with someone others ignored. Who might need you to notice them?",
    "fields-ripe-for-harvest": "The woman runs to tell her town about Jesus. What good news would you be excited to share?",
    "the-officials-son": "The official believed Jesus' words before he saw his son. What makes it hard to trust a promise you can't see yet?",
    "the-pool-of-bethesda": "Jesus asks, “Do you want to get well?” What would you want Jesus to help you with?",
    "the-son-gives-life": "Jesus says whoever hears His word and believes has eternal life. What do you think eternal life means?",
    "feeding-the-five-thousand": "A boy shared his small lunch, and Jesus fed thousands. What small thing could you offer to God?",
    "walking-on-the-water": "Jesus says, “It is I; do not be afraid.” When do you need to hear those words?",
    "the-bread-of-life": "Jesus says He is the bread of life. What do you think it means to be hungry for God?",
    "words-of-eternal-life": "Peter says, “Lord, to whom would we go?” Why do you think Peter stayed when others left?",
}
QUESTIONS.update(LATER.QUESTIONS)
for i, (sid, title, passage, canon, map_id, route, cast, *_r) in enumerate(SCENES):
    entry = {"id": sid, "title": title, "reference": passage, "canonicalRef": canon, "order": i + 1,
             "era": "Life of Jesus", "timelineId": "life-of-jesus", "castIds": cast,
             "thumbnail": scene_image(sid), "status": "built", "palette": "gospels", "mapId": map_id}
    if route:
        entry["mapRouteId"] = route
    book["scenes"].append(entry)
    book["discussions"].append({"id": f"q-{sid}", "draft": True, "prompt": QUESTIONS[sid], "sceneId": sid})
# Keep the hand-edited book timeline card fields (docs/book-template-timeline.md) across a rebuild.
_prev = D / "books/john.json"
if _prev.exists():
    _old = json.loads(_prev.read_text())
    for _k in ("timelinePhrase", "timelineEvents", "timelineSections"):
        if _k in _old:
            book[_k] = _old[_k]
save("books/john.json", book)

# ---- cast/john.json ----
CAST = [
    ("jesus", "Jesus", ["the Word", "the Lamb of God", "Rabbi"], "The Word who was with God and was God, who became flesh and lived among us. John's book is written so we may believe in Him.", "John 1:29"),
    ("john_baptist", "John the Baptist", [], "A man sent from God to testify about the Light, who baptizes at the Jordan and points to Jesus.", "John 1:6"),
    ("andrew", "Andrew", [], "A follower of John the Baptist who follows Jesus and brings his brother Simon.", "John 1:40"),
    ("peter", "Simon Peter", ["Cephas"], "Andrew's brother, whom Jesus names Cephas (Peter). He says, “Lord, to whom would we go?”", "John 1:41"),
    ("philip", "Philip", [], "From Bethsaida. Jesus tells him, “Follow Me.” Then he brings Nathanael.", "John 1:43"),
    ("nathanael", "Nathanael", [], "A true Israelite whom Jesus saw under the fig tree. He calls Jesus the Son of God.", "John 1:45"),
    ("mary", "Mary, the mother of Jesus", [], "At the wedding in Cana she tells the servants, “Do whatever He tells you.”", "John 2:1"),
    ("nicodemus", "Nicodemus", [], "A Pharisee and leader who comes to Jesus at night with honest questions.", "John 3:1"),
    ("samaritan_woman", "The Samaritan woman", [], "A woman from Sychar whom Jesus meets at Jacob's well. She tells her whole town about Him.", "John 4:7"),
    ("royal_official", "The royal official", [], "A father from Capernaum who believes Jesus' word that his son will live.", "John 4:46"),
    ("healed_man", "The man at Bethesda", [], "A man who had been an invalid for 38 years until Jesus told him to get up and walk.", "John 5:5"),
] + LATER.CAST
scene_ids_by_person = {}
for sid, _t, _p, _c, _m, _r, cast, *_x in SCENES:
    for pid in cast:
        scene_ids_by_person.setdefault(pid, []).append(sid)
people = []
for pid, name, aka, role, first in CAST:
    p = {"id": pid, "name": name, "role": role, "firstAppearance": first, "sceneIds": scene_ids_by_person.get(pid, [])}
    if aka:
        p["alsoCalled"] = aka
    people.append(p)
save("cast/john.json", {"_note": "People in the Gospel of John for the John hub cast list. References only; no Scripture text.", "bookId": "john", "people": people})

# ---- cards/john.json ----
E = "Life of Jesus"
CARDS = [
    # characters
    ("char-jesus", "Jesus", "character", "the-lamb-of-god", "John 1:29-34", "The Word made flesh. John the Baptist calls Him the Lamb of God, and His friends come to believe He is the Son of God.", "jesus",
     {"keyMoment": "John the Baptist points to Jesus: “Look, the Lamb of God, who takes away the sin of the world!” (John 1:29).", "portrait": "/art/portraits/jesus.jpg", "portraitPosition": "50% 12%"}),
    ("char-john-baptist", "John the Baptist", "character", "the-lamb-of-god", "John 1:19-34", "Sent by God to prepare the way. He baptizes at the Jordan and points everyone to Jesus.", "john_baptist", {"keyMoment": "“I am a voice of one calling in the wilderness” (John 1:23)."}),
    ("char-andrew", "Andrew", "character", "come-and-see", "John 1:35-42", "One of the first to follow Jesus, who runs to tell his brother Simon, “We have found the Messiah”.", "andrew", {}),
    ("char-peter", "Simon Peter", "character", "come-and-see", "John 1:40-42", "Andrew's brother. Jesus gives him a new name, Cephas, which means rock.", "peter", {}),
    ("char-nathanael", "Nathanael", "character", "come-and-see", "John 1:45-51", "Asked, “Can anything good come from Nazareth?” Then he met Jesus and called Him the Son of God.", "nathanael", {}),
    ("char-mary", "Mary, Mother of Jesus", "character", "water-into-wine", "John 2:1-5", "At the wedding in Cana she trusts her son and tells the servants, “Do whatever He tells you.”", "mary", {}),
    ("char-nicodemus", "Nicodemus", "character", "nicodemus-at-night", "John 3:1-21", "A teacher of Israel who comes to Jesus at night and hears that he must be born again.", "nicodemus", {}),
    ("char-samaritan-woman", "The Woman at the Well", "character", "the-woman-at-the-well", "John 4:7-29", "A Samaritan woman who meets Jesus at Jacob's well and tells her whole town to come and see.", "samaritan_woman", {}),
    ("char-royal-official", "The Royal Official", "character", "the-officials-son", "John 4:46-53", "A worried father who takes Jesus at His word and finds his son well.", "royal_official", {}),
    # moments
    ("moment-the-word-became-flesh", "The Word Became Flesh", "moment", "the-word-became-flesh", "John 1:14", "The Word who made all things became a real person and lived among us, full of grace and truth.", None, {}),
    ("moment-the-dove-descends", "The Spirit Like a Dove", "moment", "the-lamb-of-god", "John 1:32-34", "John sees the Spirit come down from heaven like a dove and rest on Jesus.", None, {}),
    ("moment-water-to-wine", "Water to Wine", "moment", "water-into-wine", "John 2:6-11", "Six stone jars of water become the best wine, the first of Jesus' signs.", None, {}),
    ("moment-my-fathers-house", "My Father's House", "moment", "the-temple-courts", "John 2:13-17", "Jesus clears the market out of the temple courts, His Father's house.", None, {}),
    ("moment-he-must-increase", "He Must Increase", "moment", "he-must-increase", "John 3:30", "John the Baptist is full of joy to step aside: “He must increase; I must decrease.”", None, {}),
    ("moment-fields-ripe", "Fields Ripe for Harvest", "moment", "fields-ripe-for-harvest", "John 4:35-42", "A whole Samaritan town comes to Jesus, like fields ready for harvest.", None, {}),
    ("moment-your-son-will-live", "Your Son Will Live", "moment", "the-officials-son", "John 4:50-53", "Jesus speaks, and at that very hour the official's son gets well.", None, {}),
    ("moment-get-up-and-walk", "Get Up and Walk", "moment", "the-pool-of-bethesda", "John 5:8-9", "After 38 years, a man picks up his mat and walks at Jesus' word.", None, {}),
    ("moment-five-loaves", "Five Loaves and Two Fish", "moment", "feeding-the-five-thousand", "John 6:9-13", "A boy's small lunch feeds five thousand, with twelve baskets left over.", None, {}),
    ("moment-it-is-i", "It Is I", "moment", "walking-on-the-water", "John 6:19-20", "Jesus walks on the stormy sea to His friends and says, “do not be afraid.”", None, {}),
    # places
    ("place-cana", "Cana", "place", "water-into-wine", "John 2:1", "A village in Galilee where Jesus did His first sign at a wedding.", None, {}),
    ("place-jacobs-well", "Jacob's Well", "place", "the-woman-at-the-well", "John 4:5-6", "An old well near Sychar in Samaria, dug long ago in Jacob's land.", None, {}),
    ("place-pool-of-bethesda", "Pool of Bethesda", "place", "the-pool-of-bethesda", "John 5:2", "A pool with five covered colonnades near the Sheep Gate in Jerusalem.", None, {}),
    ("place-sea-of-galilee", "Sea of Galilee", "place", "walking-on-the-water", "John 6:1, 6:16-21", "The big lake where Jesus fed the crowd on the hillside and walked on the water.", None, {}),
    # journey
    ("journey-judea-to-galilee", "Through Samaria", "journey", "the-woman-at-the-well", "John 4:3-6", "Jesus travels from Judea toward Galilee and stops at Jacob's well in Samaria.", None, {"art": "/art/john-the-woman-at-the-well.jpg"}),
    # promises
    ("promise-the-light-shines", "The Light Shines", "promise", "the-word-became-flesh", "John 1:4-5", "“The Light shines in the darkness, and the darkness has not overcome it.”", None, {}),
    ("promise-god-so-loved", "God So Loved the World", "promise", "nicodemus-at-night", "John 3:16", "“For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life.”", None, {}),
    ("promise-living-water", "Living Water", "promise", "the-woman-at-the-well", "John 4:14", "“But whoever drinks the water I give him will never thirst. Indeed, the water I give him will become in him a fount of water springing up to eternal life.”", None, {}),
    ("promise-life-from-the-son", "From Death to Life", "promise", "the-son-gives-life", "John 5:24", "“Truly, truly, I tell you, whoever hears My word and believes Him who sent Me has eternal life and will not come under judgment. Indeed, he has crossed over from death to life.”", None, {}),
    ("promise-bread-of-life", "The Bread of Life", "promise", "the-bread-of-life", "John 6:35", "“I am the bread of life. Whoever comes to Me will never hunger, and whoever believes in Me will never thirst.”", None, {}),
    ("promise-words-of-eternal-life", "Words of Eternal Life", "promise", "words-of-eternal-life", "John 6:68-69", "Peter says, “Lord, to whom would we go? You have the words of eternal life.”", None, {}),
]
CARDS += LATER.CARDS
cards = []
for cid, title, typ, sid, ref, blurb, char_id, extra in CARDS:
    c = {"id": cid, "title": title, "type": typ, "bookId": "john", "sceneId": sid, "passageRef": ref, "blurb": blurb, "era": E}
    if char_id:
        c["characterId"] = char_id
    c.update(extra)
    cards.append(c)
save("cards/john.json", {"_note": "Unlockable collection cards for the Gospel of John. passageRef values are BSB verse labels. Our own summaries have no quotation marks; anything in curly quotes is word-for-word BSB (checked by tests/john-text-fidelity.test.ts).", "bookId": "john", "bookName": "John", "cards": cards})

# ---- reflections/john.json ----
REFL = {
    "the-word-became-flesh": ("John 1:14", "Jesus came to live among us. Where would you like Him to be close to you today?"),
    "the-lamb-of-god": ("John 1:29", "John said, Look, the Lamb of God! What does it mean to you that Jesus takes away sin?"),
    "come-and-see": ("John 1:39", "Jesus said, Come and see. What do you want to see or learn about Jesus?"),
    "water-into-wine": ("John 2:5", "Mary trusted Jesus with a problem. What problem could you bring to Him?"),
    "the-temple-courts": ("John 2:16", "How can you get your heart ready when you pray or worship?"),
    "nicodemus-at-night": ("John 3:16", "God so loved the world. How does it feel to know God loves you that much?"),
    "he-must-increase": ("John 3:30", "How can you help someone else shine this week?"),
    "the-woman-at-the-well": ("John 4:14", "Jesus offers living water. What are you thirsty for?"),
    "fields-ripe-for-harvest": ("John 4:42", "Who told you about Jesus? Thank God for them."),
    "the-officials-son": ("John 4:50", "The official believed Jesus' words and went home. What promise of Jesus can you hold onto?"),
    "the-pool-of-bethesda": ("John 5:6", "If Jesus asked you, What do you want? what would you say?"),
    "the-son-gives-life": ("John 5:24", "What does it mean to cross over from death to life?"),
    "feeding-the-five-thousand": ("John 6:9", "What do you have, even if it seems small, that you could share?"),
    "walking-on-the-water": ("John 6:20", "What makes you afraid? Imagine Jesus saying, It is I; do not be afraid."),
    "the-bread-of-life": ("John 6:35", "Bread keeps us alive. How is Jesus like bread for your heart?"),
    "words-of-eternal-life": ("John 6:68", "Like Peter, what would you say to Jesus about why you follow Him?"),
}
REFL.update(LATER.REFL)
save("reflections/john.json", {"_note": "Short, optional reflection prompts for built John scenes. Kid-friendly and open-ended. passageRef values are BSB verse labels only.", "bookId": "john",
                               "prompts": [{"sceneId": s, "passageRef": r, "prompt": p} for s, (r, p) in REFL.items()]})
print(len(SCENES), "scenes;", len(cards), "cards;", len(people), "cast")
