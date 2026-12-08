TEAM TAMASHA - QUIZ BANK TOOLS (optional, keep on your computer; not needed on GitHub)

Add more questions later:
 1. Put new questions in a JSON file (a list, same fields as data/fetched_2026-12-08.json):
    category, roundType (warmup | trivia | rapid | showdown), question, options (4), correctAnswer, funFact
 2. In this folder run:   node scripts/import_quizzes.mjs my_new_questions.json
    -> checks every question, skips duplicates and near-duplicates, prints a summary,
       and rewrites data/quiz_bank.json + data/quiz_bank.js
 3. Upload data/quiz_bank.js to your GitHub repo as  quiz_bank.js  (replace the old one).
    index.html does not need to change. New questions count as "fresh" automatically.
