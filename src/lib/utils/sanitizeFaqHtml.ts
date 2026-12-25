import sanitizeHtml from "sanitize-html";
import { isHtmlAnswer, isEmptyAnswer } from "@/lib/utils/faqHtml";

/**
 * Server-side clean-up of an FAQ answer before it is saved.
 * Only simple formatting survives; scripts, styles, event handlers and
 * javascript: links are removed.
 *
 * Old plain-text answers are returned untouched, so their wording (including
 * characters like & and <) is never changed.
 */
export function sanitizeFaqAnswer(value: string): string {
  if (!isHtmlAnswer(value)) return value;
  const clean = sanitizeHtml(value, {
    allowedTags: ["p", "br", "strong", "em", "u", "s", "h2", "h3", "ul", "ol", "li", "a"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.target === "_blank" ? { rel: "noopener noreferrer" } : {}),
        },
      }),
    },
  }).trim();
  return isEmptyAnswer(clean) ? "" : clean;
}
