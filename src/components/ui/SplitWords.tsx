/**
 * Renders each word in its own masked span (".w > span").
 * The scroll animation (SiteMotion) slides these spans up into view.
 * Without JavaScript or with reduced motion the text simply shows as normal.
 */
export function SplitWords({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className="w">
            <span>{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}
