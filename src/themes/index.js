// 테마 목록. 모든 테마는 같은 라디오 몸체(ui/Radio.jsx + themes/radio.css)를 쓰고, 재질(색 · 질감 · 글꼴)만 다르다.
// 새 테마: themes/<이름>/<이름>.css에 [data-theme='<이름>'] 재질 변수를 채우고 여기에 등록한다(docs/DESIGN.md).
import { BangLogo, SlabLogo, StencilLogo } from '../ui/logos.jsx';
import './base.css';
import '../ui/ui.css';
import '../ui/planner/planner.css';
import '../ui/parts/parts.css';
import './radio.css';
import './classic/classic.css';
import './digital/digital.css';
import './field/field.css';
import './modern/modern.css';

// 라디오 오른쪽 채널 목록 폭(ui.css의 .chlist와 같게). 데스크톱 앱 창 폭 계산에 쓴다
export const SIDE_WIDTH = 256;

export const THEMES = [
  {
    id: 'classic',
    en: 'Classic',
    tone: 'dark', // 창 제목줄 밝기(윈도우)
    logo: 'NDO', // 스피커 그릴 가운데 글씨(글자) 또는 그린 로고(컴포넌트, ui/logos.jsx)
    // SET 판 미리보기 그림 색
    preview: { body: '#3a2315', panel: '#d7b46a', display: '#c9a24f', accent: '#e0402a', key: '#d7b46a' },
  },
  {
    id: 'digital',
    en: 'Japanese',
    tone: 'dark',
    logo: SlabLogo,
    preview: { body: '#18191a', panel: '#c9ccc8', display: '#b7c4b5', accent: '#3ddc6a', key: '#2b2c2e' },
  },
  {
    id: 'field',
    en: 'Battle Field',
    tone: 'dark',
    logo: StencilLogo,
    preview: { body: '#3c4030', panel: '#2a2c2f', display: '#ffa53a', accent: '#ff7a1a', key: '#5c6066' },
  },
  {
    id: 'modern',
    en: 'Modern',
    tone: 'light',
    logo: BangLogo,
    preview: { body: '#ece7dc', panel: '#f8f5ee', display: '#1c1f1d', accent: '#ff5a1f', key: '#fffdf8' },
  },
];

export const DEFAULT_THEME = 'classic';

export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME);
