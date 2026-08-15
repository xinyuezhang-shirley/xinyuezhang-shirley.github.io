-- Answers Shirley explicitly approved for visitor retrieval on 2026-08-15.

INSERT OR IGNORE INTO public_answers
(id, user_id, question, answer, topic, aliases_json, status, created_at, updated_at, reviewed_at)
SELECT
  'pqa_seed_free_time', id,
  'What do you love doing in your free time?',
  'I like making things. I draw, make little gadgets, make short designs, and write. But I am an impatient, so I prefer that each small project be less than an hour or deeply immersive, that way I feel like I am doing something and have that extra ounce of accomplishment.',
  'creative_practice',
  '["What do you do for fun?","What are your hobbies?","How do you spend your free time?","What do you like making?"]',
  'approved', unixepoch('now') * 1000, unixepoch('now') * 1000, unixepoch('now') * 1000
FROM users WHERE username = 'shirley';

INSERT OR IGNORE INTO public_answers
(id, user_id, question, answer, topic, aliases_json, status, created_at, updated_at, reviewed_at)
SELECT
  'pqa_seed_quick_projects', id,
  'What quick creative project do you come back to, and what have you made recently?',
  'I draw decently fast, so I usually draw a character or two in some time. Recently, I vibecode on my personal laptop as my work laptop is vibecoding so I can squeeze in double the vibecoding, but half of it is for fun. This website is vibecoded.',
  'creative_practice',
  '["What do you draw?","What have you made recently?","Do you code for fun?","How was this website made?"]',
  'approved', unixepoch('now') * 1000, unixepoch('now') * 1000, unixepoch('now') * 1000
FROM users WHERE username = 'shirley';

INSERT OR IGNORE INTO public_answers
(id, user_id, question, answer, topic, aliases_json, status, created_at, updated_at, reviewed_at)
SELECT
  'pqa_seed_personal_vibecoding', id,
  'Why is vibecoding on your personal laptop more satisfying, and what are you making for your original characters?',
  'Vibecoding on my personal laptop is more satisfying because there are no alignment meetings and no schedules to work around, and I can make things for my original characters and things I would use and customize as I see fit. Recently I am spending more time drawing my original characters. Once I gather enough drawings, I want to make a website for my characters.',
  'creative_practice',
  '["Why do you vibecode for fun?","Tell me about your original characters.","Are you making a character website?","What personal projects are you working on?"]',
  'approved', unixepoch('now') * 1000, unixepoch('now') * 1000, unixepoch('now') * 1000
FROM users WHERE username = 'shirley';

INSERT OR IGNORE INTO public_answers
(id, user_id, question, answer, topic, aliases_json, status, created_at, updated_at, reviewed_at)
SELECT
  'pqa_seed_character_site', id,
  'What do you want your original-character website to be?',
  'I want it to be a creative showcase website, so it will likely be vibecoded to show my drawings, the drawings I commissioned, the designs I made, and the plot I write for them someday.',
  'aspirations',
  '["What will be on your character website?","How will you showcase your original characters?","What creative website do you want to build next?"]',
  'approved', unixepoch('now') * 1000, unixepoch('now') * 1000, unixepoch('now') * 1000
FROM users WHERE username = 'shirley';

INSERT OR IGNORE INTO public_answers
(id, user_id, question, answer, topic, aliases_json, status, created_at, updated_at, reviewed_at)
SELECT
  'pqa_seed_interaction_ux', id,
  'Why do you care about interaction and UI/UX?',
  'I like interaction a lot. At one point, I got into CS thinking I would be a UI/UX designer, but they do not really teach stuff like that in CS classes.',
  'work_career',
  '["Why are you interested in interaction design?","Why did you study computer science?","Did CS teach you UI/UX?","How did you get into design?"]',
  'approved', unixepoch('now') * 1000, unixepoch('now') * 1000, unixepoch('now') * 1000
FROM users WHERE username = 'shirley';
