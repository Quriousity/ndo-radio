// 테마 목록. 새 테마를 추가하려면 themes/<이름>/ 폴더에 컴포넌트와 CSS를 만들고 여기에 등록한다.
// (자세한 방법: docs/DESIGN.md)
import './base.css';
import '../ui/ui.css';
import '../ui/planner/planner.css';
import '../ui/parts/parts.css';
import './classic/classic.css';
import './amp/amp.css';
import './modern/modern.css';
import './digital/digital.css';
import './field/field.css';
import ClassicRadio from './classic/ClassicRadio.jsx';
import AmpRadio from './amp/AmpRadio.jsx';
import ModernRadio from './modern/ModernRadio.jsx';
import DigitalRadio from './digital/DigitalRadio.jsx';
import FieldRadio from './field/FieldRadio.jsx';

export const THEMES = [
  {
    id: 'classic',
    name: '클래식',
    description: '나무 상자 탁상 라디오 느낌',
    Component: ClassicRadio,
    // 설정 화면 미리보기 그림 색
    preview: { body: '#3a2315', panel: '#d7b46a', display: '#c9a24f', accent: '#e0402a', key: '#d7b46a' },
  },
  {
    id: 'amp',
    name: '앰프',
    description: '빈티지 기타 앰프 느낌',
    Component: AmpRadio,
    preview: { body: '#16130f', panel: '#cfae63', display: '#e3d3ac', accent: '#d2382a', key: '#efe4c8' },
  },
  {
    id: 'digital',
    name: '디지털',
    description: '검은 소형 디지털 라디오 느낌',
    Component: DigitalRadio,
    preview: { body: '#18191a', panel: '#2b2c2e', display: '#dfe5e3', accent: '#3ddc6a', key: '#1f2022' },
  },
  {
    id: 'field',
    name: '필드',
    description: '군용·차량 무전기 느낌',
    Component: FieldRadio,
    preview: { body: '#1b1c1e', panel: '#2a2c2f', display: '#ffa53a', accent: '#ff7a1a', key: '#5c6066' },
  },
  {
    id: 'modern',
    name: '모던',
    description: '밝고 단순한 기본 디자인',
    Component: ModernRadio,
    preview: { body: '#f6f3ec', panel: '#f6f3ec', display: '#1c1f1d', accent: '#ff5a1f', key: '#fffdf8' },
  },
];

export const DEFAULT_THEME = 'classic';

export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME);
