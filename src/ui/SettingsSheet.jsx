// 설정 시트. 지금은 디자인(테마) 고르기만 있다. 항목을 늘릴 때는 <section className="sheet-group">을 추가한다.
import { useEffect } from 'react';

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
          <div className="theme-options" role="radiogroup" aria-label="디자인">
            {themes.map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={t.id === themeId}
                className={`theme-option ${t.id === themeId ? 'is-on' : ''}`}
                onClick={() => onTheme(t.id)}
              >
                <ThemeSwatch preview={t.preview} />
                <span className="theme-name">{t.name}</span>
                <span className="theme-desc">{t.description}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

// 테마 미리보기: 몸체, 상단 패널, 표시창, 포인트 색으로 그린 작은 기기 그림
function ThemeSwatch({ preview: p }) {
  return (
    <span className="swatch" aria-hidden="true" style={{ background: p.body }}>
      <span className="swatch-panel" style={{ background: p.panel }} />
      <span className="swatch-display" style={{ background: p.display }}>
        <span className="swatch-dot" style={{ background: p.accent }} />
      </span>
      <span className="swatch-keys">
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ background: p.key }} />
        ))}
      </span>
    </span>
  );
}
