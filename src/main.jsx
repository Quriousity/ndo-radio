import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { IS_TABLET } from './core/appWindow.js';

// 안드로이드 태블릿 앱: 화면 폭을 "예약표까지 다 연 웹 배치 폭"으로 잡아, 화면 크기와 상관없이
// 라디오 · 채널 목록 · 예약표가 가로 한 줄에 꼭 맞게 키우거나 줄인다(웹뷰가 통째로 확대 · 축소).
// 폭 = 라디오 400 + 채널 목록 256 + 예약표 620 + 좌우 여백 16 × 2
const TABLET_W = 1308;
if (IS_TABLET) {
  document.querySelector('meta[name="viewport"]')?.setAttribute('content', `width=${TABLET_W}, user-scalable=no`);
}

createRoot(document.getElementById('root')).render(<App />);
