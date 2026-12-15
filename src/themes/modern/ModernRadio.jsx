// 모던 테마: 밝은 몸체, 어두운 표시창, 둥근 재생 버튼, 채널 카드.
import PlannerButton from '../../ui/PlannerButton.jsx';
import SettingsButton from '../../ui/SettingsButton.jsx';
import { PlayIcon, SpeakerIcon, StopIcon } from '../../ui/icons.jsx';
import BankTabs, { useBank } from '../../ui/BankTabs.jsx';
import { bankSlots, freqLabel } from '../../core/channels.js';

const STATUS_LABEL = {
  stopped: '꺼짐',
  loading: '연결 중',
  buffering: '버퍼링',
  retrying: '재연결 중',
  playing: 'ON AIR',
  blocked: '눌러서 재생',
};

export default function ModernRadio({ radio, planner, channelDrag, onOpenSettings }) {
  const { channel, channelId, status, on, volume, setVolume, toggle, pick } = radio;
  const [bank, setBank] = useBank(channel);

  return (
    <main className="radio">
      <section className={`display ${on ? 'is-on' : ''}`}>
        <div className="display-top">
          <span className="brand">{channel.brand}</span>
          <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>
        </div>
        <div className="station">{channel.name}</div>
        <div className="freq">
          {channel.freq ? (
            <>
              FM <b>{channel.freq}</b> MHz
            </>
          ) : (
            <b>{freqLabel(channel)}</b>
          )}
        </div>
      </section>

      <section className="controls">
        <button className={`power ${on ? 'is-on' : ''}`} onClick={toggle} aria-label={on ? '끄기' : '켜기'}>
          {on ? <StopIcon /> : <PlayIcon />}
        </button>
        <label className="volume">
          <SpeakerIcon muted={volume === 0} />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            style={{ '--v': `${volume}%` }}
            aria-label="음량"
          />
          <span className="volume-num">{volume}</span>
        </label>
      </section>

      <BankTabs bank={bank} onChange={setBank} currentBank={channel.bank} />

      <section className="presets">
        {bankSlots(bank).map((c, i) =>
          c ? (
            <button
              key={c.id}
              className={`preset ${c.id === channelId ? 'is-current' : ''} ${c.id === channelId && on ? 'is-live' : ''}`}
              onClick={() => pick(c.id)}
              onPointerDown={(e) => channelDrag(e, c)}
            >
              <span className="preset-brand">{c.brand}</span>
              <span className="preset-name">{c.name}</span>
              <span className="preset-freq">{c.freq ?? c.region ?? (c.am ? 'AM' : 'NET')}</span>
            </button>
          ) : (
            <span key={i} className="preset is-empty" />
          ),
        )}
      </section>

      <PlannerButton count={radio.schedule.length} open={planner.open} onClick={planner.toggle} />
      <SettingsButton onClick={onOpenSettings} />
    </main>
  );
}
