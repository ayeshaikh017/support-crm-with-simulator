// Word-based similarity (TF-IDF + cosine). Needs no API key.
// It finds shared wording, not shared meaning.
const STOP = new Set(
  ("a an and are as at be been but by can could did do does for from had has have i im in is it its me my " +
    "no not of on or our please still that the their them then there this to was we were when will with you your " +
    "after again also am any because get got how just more need now only some than very want which would").split(" ")
);

const stem = (word) =>
  word.length > 4 ? word.replace(/(ing|ed|es|s)$/, "") : word;

const tokens = (ticket) =>
  `${ticket.subject} ${ticket.subject} ${ticket.description}`
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && !STOP.has(word))
    .map(stem);

const vectorise = (tickets) => {
  const docs = tickets.map((ticket) => {
    const counts = new Map();
    for (const word of tokens(ticket)) counts.set(word, (counts.get(word) || 0) + 1);
    return counts;
  });

  const seenIn = new Map();
  for (const doc of docs) {
    for (const word of doc.keys()) seenIn.set(word, (seenIn.get(word) || 0) + 1);
  }

  return docs.map((doc) => {
    const vector = new Map();
    let length = 0;

    for (const [word, count] of doc) {
      const weight = count * (Math.log((docs.length + 1) / (seenIn.get(word) + 1)) + 1);
      vector.set(word, weight);
      length += weight * weight;
    }

    for (const [word, weight] of vector) vector.set(word, weight / Math.sqrt(length));
    return vector;
  });
};

const cosine = (a, b) => {
  let sum = 0;
  for (const [word, weight] of a) sum += weight * (b.get(word) || 0);
  return sum;
};

const THRESHOLD = 0.3;

const findSimilar = (target, others, limit = 5, threshold = THRESHOLD) => {
  const [first, ...rest] = vectorise([target, ...others]);

  return others
    .map((ticket, index) => ({ ticket, score: cosine(first, rest[index]) }))
    .filter((match) => match.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
};

const findPairs = (tickets, limit = 10) => {
  const vectors = vectorise(tickets);
  const pairs = [];

  for (let i = 0; i < tickets.length; i += 1) {
    for (let j = i + 1; j < tickets.length; j += 1) {
      const score = cosine(vectors[i], vectors[j]);
      if (score >= THRESHOLD) pairs.push({ tickets: [tickets[i], tickets[j]], score });
    }
  }

  return pairs.sort((a, b) => b.score - a.score).slice(0, limit);
};

module.exports = { findSimilar, findPairs, THRESHOLD };
