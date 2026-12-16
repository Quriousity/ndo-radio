// 디자인(테마) 고르기. 설정 시트와, 몸체 안에서 설정을 여는 테마(클래식)가 함께 쓴다.
export default function ThemePicker({ themes, themeId, onTheme, className = '' }) {
  return (
    <div className={`theme-options ${className}`} role="radiogroup" aria-label="디자인">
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
        </button>
      ))}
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
