// 스피커 그릴 가운데 로고(직접 그린 글자). 글꼴로는 원하는 굵기 대비 · 모양이 안 나와서 SVG로 그린다.
// 글자 높이 100 기준 좌표. 색은 currentColor(--logo-ink), 강조색은 .logo-accent(--logo-accent).
// 크기는 CSS --logo-h(높이), 그림자는 --logo-filter. 실제 회사 로고를 본뜨지 않고 '느낌'만 빌린다.

const Svg = ({ w, children }) => (
  <svg viewBox={`-2 -3 ${w + 4} 106`} role="img" aria-label="NDO">
    {children}
  </svg>
);

// 일본산: 클라렌던풍 슬랩 세리프. 세로획은 가늘고 사선 · 둥근 옆면은 굵게, 위아래는 얇게(굵기 대비가 큼).
// 세리프와 기둥이 만나는 곳은 작은 곡선(브래킷)으로 이어 붙인다.
export function SlabLogo() {
  return (
    <Svg w={294}>
      {/* N: 가는 두 기둥 + 굵은 사선 */}
      <rect x="9" y="0" width="8" height="100" />
      <rect x="75" y="0" width="8" height="100" />
      <polygon points="9,0 35,0 83,100 57,100" />
      <rect x="0" y="0" width="30" height="4.5" />
      <rect x="0" y="95.5" width="26" height="4.5" />
      <rect x="66" y="0" width="26" height="4.5" />
      <path d="M2,4.5 Q9,4.5 9,11 V4.5 Z M2,95.5 Q9,95.5 9,89 V95.5 Z M17,89 Q17,95.5 24,95.5 H17 Z M68,4.5 Q75,4.5 75,11 V4.5 Z M83,11 Q83,4.5 90,4.5 H83 Z" />
      {/* D: 기둥(20)보다 오른쪽 배(24)를 조금 더 굵게, 위아래는 아주 얇게(4.5) */}
      <path
        transform="translate(102 0)"
        fillRule="evenodd"
        d="M0,0 H44 A44,50 0 0 1 44,100 H0 V95.5 H3 Q10,95.5 10,89 V11 Q10,4.5 3,4.5 H0 Z M30,4.5 H44 A20,45.5 0 0 1 44,95.5 H30 Z"
      />
      {/* O: 옆은 굵게(23), 위아래는 아주 얇게(5) */}
      <path transform="translate(198 0)" fillRule="evenodd" d="M0,50 a48,51 0 1,0 96,0 a48,51 0 1,0 -96,0 Z M23,50 a25,46 0 1,0 50,0 a25,46 0 1,0 -50,0 Z" />
    </Svg>
  );
}

// 모던: 굵고 꽉 찬 고딕에 가벼운 굵기 대비(세로 26 · 가로 20).
// N의 왼쪽 기둥은 위쪽이 끊긴 검은 막대, 아래 끝에 위를 향한 주황 정삼각형 하나를 끼워 넣는다.
export function BangLogo() {
  return (
    <Svg w={266}>
      {/* N: 폭 84(D · O와 비슷하게), 사선은 기둥(26)보다 가늘게(가로 22 → 실제 굵기 약 20) */}
      <polygon points="20,0 42,0 84,100 62,100" />
      <rect x="58" y="0" width="26" height="100" />
      {/* 왼쪽 기둥: 위는 끊긴 검은 막대, 아래 끝에 위를 향한 정삼각형 하나 */}
      <rect x="0" y="0" width="26" height="71" />
      <polygon className="logo-accent" points="0,100 26,100 13,77.5" />
      {/* D */}
      <path transform="translate(92 0)" fillRule="evenodd" d="M0,0 H38 A42,50 0 0 1 38,100 H0 Z M26,20 H38 A16,30 0 0 1 38,80 H26 Z" />
      {/* O */}
      <path transform="translate(180 0)" fillRule="evenodd" d="M0,50 a43,51 0 1,0 86,0 a43,51 0 1,0 -86,0 Z M26,50 a17,31 0 1,0 34,0 a17,31 0 1,0 -34,0 Z" />
    </Svg>
  );
}

// 야전: 모서리를 깎은 굵은 각진 글자 + 스텐실 다리(획이 끊긴 틈). 군용 장비에 칠로 찍은 표기 느낌.
export function StencilLogo() {
  return (
    <Svg w={518}>
      <defs>
        <mask id="stencil-n">
          <rect x="-2" y="-3" width="88" height="106" fill="#fff" />
          <rect x="22" y="47" width="40" height="6" fill="#000" transform="rotate(-31 42 50)" />
        </mask>
        <mask id="stencil-s">
          <rect x="-2" y="-3" width="80" height="106" fill="#fff" />
          <rect x="44" y="-3" width="6" height="28" fill="#000" />
          <rect x="22" y="75" width="6" height="28" fill="#000" />
        </mask>
      </defs>
      {/* N: 사선 가운데를 가로지르는 틈 하나(기둥은 이어 둬야 N으로 읽힌다) */}
      <g mask="url(#stencil-n)">
        <rect x="0" y="0" width="22" height="100" />
        <rect x="62" y="0" width="22" height="100" />
        <polygon points="0,0 24,0 84,100 60,100" />
      </g>
      {/* D */}
      <g transform="translate(94 0)">
        <rect x="0" y="0" width="22" height="100" />
        <path d="M28,0 H50 L72,22 V78 L50,100 H28 V78 H44 L50,72 V28 L44,22 H28 Z" />
      </g>
      {/* O */}
      <g transform="translate(176 0)">
        <path d="M33,0 H22 L0,22 V78 L22,100 H33 V78 H28 L22,72 V28 L28,22 H33 Z" />
        <path d="M39,0 H50 L72,22 V78 L50,100 H39 V78 H44 L50,72 V28 L44,22 H39 Z" />
      </g>
      {/* Y */}
      <g transform="translate(278 0)">
        <polygon points="0,0 22,0 34,52 12,52" />
        <polygon points="72,0 50,0 38,52 60,52" />
        <rect x="25" y="58" width="22" height="42" />
      </g>
      {/* S */}
      <g transform="translate(360 0)" mask="url(#stencil-s)">
        <path d="M72,0 V22 H24 V39 H50 L72,61 V78 L50,100 H0 V78 H48 V61 H22 L0,39 V22 L22,0 Z" />
      </g>
      {/* - */}
      <rect x="442" y="40" width="28" height="20" />
      {/* 1 */}
      <g transform="translate(480 0)">
        <polygon points="0,16 12,4 12,26 0,32" />
        <rect x="16" y="0" width="22" height="100" />
      </g>
    </Svg>
  );
}
