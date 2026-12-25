// Helpers for FAQ answers. Old answers are plain text; new ones are HTML from the
// rich text editor. Both live in the same answer_en / answer_bn columns.

const HTML_TAG = /<\/?(p|br|strong|em|u|s|h2|h3|ul|ol|li|a)(\s[^>]*)?\/?>/i;

/** True when the stored answer is HTML (written by the editor), false for old plain text. */
export function isHtmlAnswer(text: string): boolean {
  return HTML_TAG.test(text);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Plain text → HTML for the editor. Blank lines make paragraphs, single line breaks stay line breaks. */
export function plainToHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return "";
  return normalized
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** What the editor should be filled with for a stored answer. */
export function answerToEditorHtml(stored: string): string {
  return isHtmlAnswer(stored) ? stored : plainToHtml(stored);
}

/** Answer → plain text (tags stripped) for lists and for the "is it empty" check. */
export function answerToPlainText(stored: string): string {
  if (!isHtmlAnswer(stored)) return stored.trim();
  return stored
    .replace(/<\/(p|h2|h3|li)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** An empty editor gives "<p></p>" — that counts as empty. */
export function isEmptyAnswer(stored: string): boolean {
  return answerToPlainText(stored) === "";
}
