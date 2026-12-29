/** A word in single letters, for helmet/lettering.ts. */
export const Letters = ({ of: text }: { of: string }) => (
  <>
    {[...text].map((char, i) => (
      <span key={i} data-letter={char}>
        {char}
      </span>
    ))}
  </>
);
