// The site's mark: a page of text with two of its lines picked out. The text is in the page's ink and
// the two lines in the amber the page uses for the words in hand, so the mark follows the day and
// night schemes. web/public/favicon.svg is the same drawing on a fixed ground.

export function SiteMark({ size = 22 }: { size?: number }) {
  return (
    <svg className="sitemark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path d="M5 6 H27 M5 16 H27 M5 26 H18" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <path d="M5 11 H22 M5 21 H27" fill="none" stroke="var(--lit-line, var(--lit))" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
