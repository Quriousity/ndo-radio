// 앰프 테마: 검은 가죽 몸체, 황동 컨트롤 패널, 그릴 천 위의 주파수 다이얼, 상아색 피아노 건반식 채널 버튼.
// 빈티지 기타 앰프와 진공관 라디오에서 분위기를 가져왔다(특정 상표의 로고·이름은 쓰지 않는다).
import PlannerButton from '../../ui/PlannerButton.jsx';
import SettingsButton from '../../ui/SettingsButton.jsx';
import Dial from './Dial.jsx';
import Knob from '../../ui/parts/Knob.jsx';
import ToggleSwitch from '../../ui/parts/ToggleSwitch.jsx';
import BankTabs, { useBank } from '../../ui/BankTabs.jsx';
import { bankSlots, freqLabel, onFmDial } from '../../core/channels.js';

const STATUS_LABEL = {
  stopped: 'STANDBY',
  loading: 'TUNING',
  buffering: 'TUNING',
  retrying: 'RECONNECT',
  playing: 'ON AIR',
  blocked: 'TAP TO PLAY',
};

export default function AmpRadio({ radio, planner, channelDrag, onOpenSettings }) {
  const { channels, channel, channelId, status, on, volume, setVolume, toggle, pick } = radio;
  const [bank, setBank] = useBank(channel);

  return (
    <main className="radio">
      <header className="panel">
        <div className="panel-cell lamp-cell">
          <span className={`lamp is-${status}`} aria-hidden="true" />
          <span className="engrave" role="status">
            {STATUS_LABEL[status]}
          </span>
        </div>
        <div className="panel-cell">
          <Knob value={volume} onChange={setVolume} />
          <span className="engrave">VOLUME</span>
        </div>
        <div className="panel-cell">
          <ToggleSwitch on={on} onToggle={toggle} />
          <span className="engrave">POWER</span>
        </div>
      </header>

      <section className={`grille ${on ? 'is-on' : ''}`}>
        <div className="logo" aria-hidden="true">
          NDO <span>Radio</span>
        </div>
        <Dial channels={channels.filter(onFmDial)} freq={onFmDial(channel) ? channel.freq : null} lit={on} />
        <div className="nameplate">
          <span className="nameplate-brand">{channel.brand}</span>
          <span className="nameplate-name">{channel.name}</span>
          <span className="nameplate-freq">{freqLabel(channel)}</span>
        </div>
      </section>

      <BankTabs bank={bank} onChange={setBank} currentBank={channel.bank} />

      <section className="keys" aria-label="채널">
        {bankSlots(bank).map((c, i) =>
          c ? (
            <button
              key={c.id}
              className={`key ${c.id === channelId ? 'is-current' : ''} ${c.id === channelId && on ? 'is-down' : ''}`}
              onClick={() => pick(c.id)}
              onPointerDown={(e) => channelDrag(e, c)}
              aria-pressed={c.id === channelId && on}
            >
              <span className="key-brand">{c.brand}</span>
              <span className="key-name">{c.name}</span>
              <span className="key-freq">{c.freq ?? c.region ?? (c.am ? 'AM' : 'NET')}</span>
            </button>
          ) : (
            <span key={i} className="key is-empty" />
          ),
        )}
      </section>

      <PlannerButton count={radio.schedule.length} open={planner.open} onClick={planner.toggle} />
      <SettingsButton onClick={onOpenSettings} />
    </main>
  );
}
