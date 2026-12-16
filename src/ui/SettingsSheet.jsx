// 설정 시트. 지금은 디자인(테마) 고르기만 있다. 항목을 늘릴 때는 <section className="sheet-group">을 추가한다.
// 클래식처럼 몸체 안에서 설정을 여는 테마는 이 시트를 쓰지 않는다(themes/classic/ClassicRadio.jsx).
import { useEffect } from 'react';
import ThemePicker from './ThemePicker.jsx';

export default function SettingsSheet({ themes, themeId, onTheme, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="설정" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>설정</h2>
          <button className="text-btn" onClick={onClose}>
            닫기
          </button>
        </div>

        <section className="sheet-group">
          <h3>디자인</h3>
          <ThemePicker themes={themes} themeId={themeId} onTheme={onTheme} />
        </section>
      </div>
    </div>
  );
}
