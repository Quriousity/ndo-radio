// 7세그먼트 숫자 표시(VFD·LED 느낌). 색은 currentColor, 꺼진 세그먼트는 희미하게(--seg-ghost).
// text 예: ' 93.1', '107.7', '05'. 점(.)은 앞 숫자의 소수점으로 붙는다.
const SEGS = {
  a: [4, 1, 12, 3],
  b: [16, 4, 3, 13],
  c: [16, 19, 3, 13],
  d: [4, 32, 12, 3],
  e: [1, 19, 3, 13],
  f: [1, 4, 3, 13],
  g: [4, 16.5, 12, 3],
};
const MAP = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };

export default function SegmentDisplay({ text, className = '' }) {
  const cells = [];
  for (const ch of String(text)) {
    if (ch === '.' && cells.length) cells[cells.length - 1].dp = true;
    else cells.push({ ch, dp: false });
  }
  return (
    <span className={`seg ${className}`} role="img" aria-label={String(text).trim()}>
      {cells.map((c, i) => (
        <svg key={i} viewBox="0 0 23 36" aria-hidden="true">
          <g transform="skewX(-6) translate(4 0)">
            {Object.entries(SEGS).map(([k, [x, y, w, h]]) => (
              <rect key={k} x={x} y={y} width={w} height={h} rx="1.4" className={(MAP[c.ch] ?? '').includes(k) ? 'on' : 'off'} />
            ))}
          </g>
          <circle cx="20" cy="33.5" r="1.7" className={c.dp ? 'on' : 'off'} />
        </svg>
      ))}
    </span>
  );
}
