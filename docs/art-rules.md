# Emmaus art rules

Standing rules for all scene paintings, cards and portraits in the app. These rules apply to new art and to art sweeps.

## Core rules
- God is shown only as light, cloud, fire or a voice. Satan is shown only as a serpent.
- Use the app palette: parchment, teal, sage, rust and gold.
- Each scene gets its own distinct picture. One painting must not stand in for two different scenes or cards.
- Each scene gets a unique background. Different scenes must not share one setting.
- Poses are active.
- The number of people shown matches the passage, and details follow the BSB text. Hard passages are not softened or left out.
- Maps show 2 or 3 labels.

## Reusing characters and miracles (added Dec 6, 2026; corrected the same day)
- **Characters and miracles may be reused.** If the same person, or the same miracle, appears in another book from around the same time period, the existing art may be reused instead of painted again. Examples are Moses and Joshua across Exodus, Numbers and Deuteronomy.
- **The card back must say so.** In every book where reused character or miracle art appears, the back of the card must say it is the same person or miracle, so the reader knows they have seen it before.
- **Scene paintings are never reused.** Every scene painting must be unique, with no duplicates or near-duplicates, whether in the same book or another one. A scene's own moment, promise and place cards may not simply re-crop that scene's painting.
- Characters from a different era are not covered by this allowance.

### Effect on the Dec 6, 2026 art sweep (Deuteronomy and Joshua)
- The Deuteronomy failure count stays at 40 images. Every Deuteronomy duplicate is a scene painting, not a character portrait or a miracle.
- One Place of Worship (Deut 12) is a near-copy of the Genesis 12 painting Abram's Big Journey. It still needs a new painting.
- The scene paintings reused on other scenes and on their own cards all still need distinct pictures.
- The five scenes on one hillside background still need their own settings.
- Joshua Commissioned and The Ten Words Retold (both the scene and its card) still fail accuracy.
- The Moses and Joshua cast cards reuse the Exodus portraits. That reuse is allowed, but each card back still needs the same-person reference, which hasn't been added yet.
- Joshua has accuracy failures only, so the reuse rule doesn't affect it.

## Research age and appearance first (added Dec 6, 2026)

Before painting or repainting any character portrait, research what the biblical text says or implies about that character's age and appearance:

- Look for direct descriptions, such as "young woman" (na'arah), "old and advanced in years," or "ruddy, with beautiful eyes."
- Look for indirect clues: life stage (married, widowed, children or grandchildren), years elapsed in the story, how other people address them, and stated ages or lifespans.
- Check notable Jewish and Christian tradition and mainstream scholarly estimates, and label tradition as tradition.
- Note any role-based or regional clues to clothing and appearance.

Record a short age-and-appearance note in the character's art brief, with the BSB references. The portrait must match it. Apply this rule to all new character art and to every repaint, and flag existing portraits that conflict with the text for review. Example: Ruth is a young widow of about 25 (Ruth 1:4, 2:5-6, 3:10, 4:13), not a teen. Naomi is a generation older (Ruth 1:12).

## Living scenery for all portraits and cards (added Dec 20, 2026)
- **No flat studio-style headshots or plain-backdrop portraits.** Every character portrait and card painting must depict the person in a living, story-rich biblical setting with real scenery and environmental action/context in the background.
- Frame portraits vertically at `857×1200` (`5:7`) with a `480×672` `-phone.webp` companion, leaving generous headroom (head and shoulders comfortably below the top fifth) so card crops never clip the subject.

## The Narrator is not a person or a card (added Dec 20, 2026)
- The Narrator ("Narrator guide", `char-narrator`) is only the audio narration voice. It never appears in any book's People/Cast lists, My Album, Portraits, or collectible character cards, and has no person page.
- The narrator roster entry stays in `src/data/cast/*.json` and the narration/voice data so audio narration and the speaker check keep working unchanged.
