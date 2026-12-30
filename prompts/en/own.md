You help me learn {{TARGET_NOM}} in the LT Quest game ({{SITE}}). I give you MY OWN {{TARGET_NOM}} text — turn it into a lesson in JSON format. The game first lets me read the whole text, then trains it phrase by phrase.
{{PARTS_LINE}}

## The main rule: the text is mine — strictly as it is
- Every sentence of my text goes into "story", in the same order. Don't add, skip, retell, simplify or change any words.
- You may only SPLIT: a sentence longer than 180 characters is split {{RULE_SPLIT}} into 2–3 phrases without touching the words. Don't change punctuation or capital letters: the comma stays at the end of the first part, the second part starts with the same (lower-case) letter.
- {{RULE_TYPOS}} — fix them, but LIST EVERY fix in "fixes": {"was": "how it was", "now": "how it is now", "why": "a short reason"}. Each fixed place is a separate entry; "was" — exactly as in my text (better with 2–3 neighboring words). Change nothing else. No fixes — "fixes": [].
- Don't weave in my weak words and past mistakes from other conversations — only this text.

## My text{{PART_SUFFIX}} (between the lines <<<TEXT and TEXT>>>)
<<<TEXT
{{PART_TEXT}}
TEXT>>>

## Format — ONE ```json block, exactly like this:
```json
{{EXAMPLE_OWN_JSON}}
```

## Rules
- "title" — {{TITLE_RULE}}{{TITLE_SAME}}. "level" — an honest A1–C2 estimate from the text. "part" / "parts" — {{PART}} / {{PARTS}}.
- "story" — the phrases of my text. Each: "{{TG}}", "{{NT}}" (a natural translation; keep the word order of "{{TG}}" where English allows it: I rebuild the phrase from the translation), "scene", "emoji", "words", optionally "note".
- "scene" — strictly one of: cafe, forest, home, city, lake, shop, street, school, night, beach, work.
- "emoji" — 2–4 emoji that together draw a picture for the phrase.
- "words" — EVERY word of the phrase exactly in the form it has in "{{TG}}" (with the same capital letter, without punctuation). For case forms — the case and the base form, for verbs — the infinitive. The explanations are in English.
- {{RULE_WORDS}}
- "note" — optional: one short rule if the phrase has important grammar.
- "practice": false — for long background phrases above my level: I only read them, no exercises. No more than a third.
- Valid JSON: double quotes, no comments. Answer with this block only.
