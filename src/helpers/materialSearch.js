// Full-text search over course material titles (subject, unit and topic).
//
// A query is split into words; every word has to appear in the title being
// checked, in any order, ignoring case. Units and topics (classes) get a
// `matched` flag instead of being filtered out, so the unit list stays whole and
// "Unit N" numbering and selection logic keep working.

export function tokenizeQuery(query) {
  return String(query || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function containsAll(text, tokens) {
  if (!text) return false;
  const haystack = String(text).toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

// Returns only the subjects that match, each with `matched` flags set on the
// units and classes that matched. Subjects that matched on code/name alone
// keep every flag false so the UI leaves them collapsed.
export function searchSubjects(subjects, query) {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return subjects;

  const results = [];

  for (const subject of subjects) {
    const subjectMatched =
      containsAll(`${subject.subjectCode || ""} ${subject.subjectName || ""}`, tokens);

    let anyInnerMatch = false;

    const units = (subject.units || []).map((unit) => {
      const unitTitleMatched = containsAll(unit.name, tokens);

      const classes = (unit.classes || []).map((cls) => {
        // A topic matches when all words are in its title, or when the words
        // are split between the unit title and the topic title (so
        // "unit 3 sorting" finds the sorting topic inside unit 3). The topic
        // must contribute at least one word, otherwise a unit title match
        // would light up every topic below it.
        const matched =
          containsAll(cls.className, tokens) ||
          (containsAll(`${unit.name || ""} ${cls.className || ""}`, tokens) &&
            tokens.some((token) => containsAll(cls.className, [token])));
        return { ...cls, matched };
      });

      const unitMatched = unitTitleMatched || classes.some((cls) => cls.matched);
      if (unitMatched) anyInnerMatch = true;

      return { ...unit, classes, matched: unitMatched, titleMatched: unitTitleMatched };
    });

    if (subjectMatched || anyInnerMatch) {
      results.push({ ...subject, units, matched: subjectMatched });
    }
  }

  return results;
}
