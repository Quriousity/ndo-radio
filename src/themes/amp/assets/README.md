# 앰프 테마 질감 에셋

모두 손으로 쓴 SVG이고 외부 이미지·폰트 파일은 없다. `amp.css`에서 `url('./assets/…')`로 불러오면 빌드할 때 CSS 안에 들어간다.

| 파일 | 쓰는 곳 | 만드는 방법 | 타일 크기 |
|---|---|---|---|
| `tolex.svg` | 몸체(`.radio`) | 노이즈(feTurbulence) + 빛 받은 요철(feDiffuseLighting), 검은 바탕 | 160×160 |
| `grille.svg` | 그릴 천(`.grille`) | 실 4가닥 바구니 짜임 + 금빛 실 2점 | 12×12 (CSS에서 9px로 축소) |
| `brass.svg` | 황동 패널(`.panel`) | 가로로 긴 노이즈 = 헤어라인. 금색 그라데이션 위에 겹침 | 400×80 |
| `paper.svg` | 다이얼, 건반, 예약 카드(`--surface-tex`) | 큰 얼룩 노이즈 + 고운 결 노이즈, 갈색 반투명 | 240×240 |

색을 바꿀 때:
- tolex: `<rect fill>`(바탕), `lighting-color`(요철 밝기)
- grille: 각 `stroke` 색, 금빛 실은 마지막 `path`
- brass, paper: `feColorMatrix` 마지막 열 앞 세 값이 R·G·B, 네 번째 줄이 투명도
