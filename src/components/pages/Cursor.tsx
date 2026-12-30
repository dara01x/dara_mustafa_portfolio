/** The cursor that paints the roads; its point is its top left corner. */
export const Cursor = ({ name }: { name: string }) => (
  <svg className="pp-cursor" viewBox="0 0 92 80">
    <path className="is-shade" d="M0 0L6 53 19.5 40 37 38.5Z" />
    <circle r="9" />
    <path d="M0 0L6 53 19.5 40 37 38.5Z" />
    <g>
      <rect x="29" y="48" width="58" height="27" rx="8" />
      <text x="58" y="66.5">
        {name}
      </text>
    </g>
  </svg>
);
