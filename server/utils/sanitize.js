// Removes anything that looks like an HTML tag. React already escapes text when rendering,
// this is an extra layer so tags never get stored (admin tables, e-mails, exports...).
const stripTags = (value) =>
  typeof value === "string"
    ? value.replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim()
    : value;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = { stripTags, escapeRegex };
