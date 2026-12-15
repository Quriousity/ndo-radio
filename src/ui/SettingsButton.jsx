import { GearIcon } from './icons.jsx';

export default function SettingsButton({ onClick }) {
  return (
    <footer className="app-foot">
      <button className="settings-btn" onClick={onClick}>
        <GearIcon /> 설정
      </button>
    </footer>
  );
}
