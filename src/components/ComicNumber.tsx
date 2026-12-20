/* Hand-drawn 3D comic orange step numbers matching the user's reference screenshots */

export function ComicNumber({ value }: { value: number }) {
  return (
    <svg
      width="40"
      height="44"
      viewBox="0 0 40 44"
      aria-hidden="true"
      style={{ flexShrink: 0, overflow: 'visible' }}
    >
      {/* Offset 3D ink shadow */}
      <text
        x="21"
        y="35"
        textAnchor="middle"
        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
        fontWeight="900"
        fontSize="35"
        fill="#14110f"
        stroke="#14110f"
        strokeWidth="5"
        strokeLinejoin="round"
        transform="rotate(-5 20 22)"
      >
        {value}
      </text>
      {/* Main comic orange face */}
      <text
        x="18.5"
        y="32.5"
        textAnchor="middle"
        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
        fontWeight="900"
        fontSize="35"
        fill="#ff8424"
        stroke="#14110f"
        strokeWidth="2.8"
        paintOrder="stroke"
        strokeLinejoin="round"
        transform="rotate(-5 20 22)"
      >
        {value}
      </text>
      {/* Glossy highlight dot */}
      <circle cx="15" cy="14" r="1.7" fill="#ffe7c7" opacity="0.85" />
    </svg>
  );
}
