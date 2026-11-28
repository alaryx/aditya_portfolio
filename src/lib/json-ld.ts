/** Serialises structured data for a <script type="application/ld+json"> tag, escaping "<" to prevent script injection. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\u003c") };
}
