// Search text is user input, so match it as plain text, not as a regex pattern.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A MongoDB condition matching the text in any of the fields, or null if empty.
const textSearch = (search, fields) => {
  // Limit the length before escaping, so the cut can never split an escape.
  const term = escapeRegex((search || "").trim().slice(0, 100));

  return term ? fields.map((field) => ({ [field]: { $regex: term, $options: "i" } })) : null;
};

module.exports = textSearch;
