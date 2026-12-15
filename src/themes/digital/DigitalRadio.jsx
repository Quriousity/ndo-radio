// 디지털 테마: 손바닥만 한 검은 휴대용 디지털 라디오.
// 왼쪽 검은 천 스피커, 윗면에 작은 전원 단추 · 숫자 프리셋 단추 · 납작한 음량 휠,
// 오른쪽에 흰 백라이트 LCD(방송국 · 주파수 · 큰 시계)와 은색 테두리 조그 다이얼 + 작은 둥근 단추 4개.
// (특정 회사의 로고·이름은 쓰지 않는다)
import { useRef, useState } from 'react';
import PlannerButton from '../../ui/PlannerButton.jsx';
import SettingsButton from '../../ui/SettingsButton.jsx';
import ThumbWheel from '../../ui/parts/ThumbWheel.jsx';
import StepKnob from '../../ui/parts/StepKnob.jsx';
import BankTabs, { useBank } from '../../ui/BankTabs.jsx';
import { BANKS, bankSlots, freqLabel } from '../../core/channels.js';

const STATUS_LABEL = {
  stopped: 'STANDBY',
  loading: 'TUNING',
  buffering: 'TUNING',
  retrying: 'RETRY',
  playing: 'ON AIR',
  blocked: 'PRESS ▶',
};
const STEP = 36; // 조그 다이얼 한 칸 각도
const pad = (n) => String(n).padStart(2, '0');

export default function DigitalRadio({ radio, planner, channelDrag, onOpenSettings }) {
  const { channels, channel, channelId, status, on, volume, setVolume, toggle, pick, select, now, autoSlot } = radio;
  const index = channels.findIndex((c) => c.id === channelId);
  const [preview, setPreview] = useState(null);
  const [hover, setHover] = useState(null); // 프리셋 버튼 위에 올린 채널
  const [volShown, setVolShown] = useState(false);
  const [bank, setBank] = useBank(channel);
  const shown = preview !== null ? channels[preview] : (hover ?? channel);
  const browsing = shown.id !== channelId;
  const slotNo = bankSlots(shown.bank).findIndex((c) => c?.id === shown.id) + 1;
  const band = shown.freq ? 'FM' : shown.am ? 'AM' : 'NET';
  const step = (n) => select(channels[(index + n + channels.length) % channels.length].id);
  const volTimer = useRef(null);
  const nudgeVol = (n) => {
    setVolume(Math.min(100, Math.max(0, volume + n)));
    setVolShown(true);
    clearTimeout(volTimer.current);
    volTimer.current = setTimeout(() => setVolShown(false), 1200);
  };

  return (
    <main className="radio">
      <header className="dg-top">
        <button className={`dg-power ${on ? 'is-on' : ''}`} onClick={toggle} aria-pressed={on} aria-label="전원">
          <i className="dg-power-led" />
        </button>
        <div className="dg-keys" aria-label="채널">
          {bankSlots(bank).map((c, i) =>
            c ? (
              <button
                key={c.id}
                className={`dg-key ${c.id === channelId ? 'is-current' : ''}`}
                title={`${c.brand} ${c.name}`}
                aria-label={`${i + 1}번 ${c.brand} ${c.name}`}
                aria-pressed={c.id === channelId && on}
                onClick={() => pick(c.id)}
                onPointerDown={(e) => channelDrag(e, c)}
                onPointerEnter={() => setHover(c)}
                onPointerLeave={() => setHover(null)}
              >
                {i + 1}
              </button>
            ) : (
              <span key={i} className="dg-key is-empty">
                {i + 1}
              </span>
            ),
          )}
        </div>
        <ThumbWheel value={volume} onChange={setVolume} onActive={setVolShown} className="dg-wheel" />
      </header>
      <div className="dg-print-row" aria-hidden="true">
        <span>POWER</span>
        <span>PRESET</span>
        <span>VOL</span>
      </div>
      <BankTabs bank={bank} onChange={setBank} currentBank={channel.bank} />

      <section className="dg-face">
        <div className="dg-speaker" aria-hidden="true">
          <span className="dg-logo">NDO</span>
        </div>

        <div className="dg-side">
          <div className={`dg-lcd ${on ? 'is-lit' : ''}`} role="status">
            <div className="lcd-top">
              <span className="lcd-band">{band}</span>
              <span className={browsing ? 'lcd-blink' : ''}>
                {BANKS[shown.bank].name} P{slotNo}
              </span>
              <span className="lcd-status">{STATUS_LABEL[status]}</span>
            </div>
            <div className="lcd-station">
              <small>{shown.brand}</small> {shown.name}
            </div>
            <div className="lcd-sub">
              {volShown ? (
                <span className="lcd-vol">
                  VOL
                  <span className="lcd-bar">
                    {Array.from({ length: 10 }, (_, i) => (
                      <i key={i} className={i < Math.round(volume / 10) ? 'on' : ''} />
                    ))}
                  </span>
                  {volume}
                </span>
              ) : (
                `Now: ${freqLabel(shown)}`
              )}
            </div>
            <div className="lcd-clock">
              <span className={`lcd-flag ${autoSlot ? 'on' : ''}`}>TIMER</span>
              <span className="lcd-time">
                {pad(now.getHours())}:{pad(now.getMinutes())}
              </span>
            </div>
          </div>

          <div className="dg-jog">
            <StepKnob
              className="jog"
              mode="circular"
              label="채널 다이얼"
              count={channels.length}
              index={index}
              angleFor={(i) => i * STEP}
              onPreview={setPreview}
              onCommit={(i) => select(channels[i].id)}
              onPress={toggle}
            >
              <span className="jog-ring" />
            </StepKnob>
            <button className="jog-btn jog-tl" onClick={() => step(-1)} aria-label="이전 채널">
              <i />
              <span>◂ CH</span>
            </button>
            <button className="jog-btn jog-tr" onClick={() => step(1)} aria-label="다음 채널">
              <i />
              <span>CH ▸</span>
            </button>
            <button className="jog-btn jog-bl" onClick={() => nudgeVol(-10)} aria-label="소리 줄이기">
              <i />
              <span>VOL −</span>
            </button>
            <button className="jog-btn jog-br" onClick={() => nudgeVol(10)} aria-label="소리 키우기">
              <i />
              <span>VOL +</span>
            </button>
            <span className="jog-hint" aria-hidden="true">PUSH ▶/■</span>
          </div>
        </div>
      </section>

      <PlannerButton count={radio.schedule.length} open={planner.open} onClick={planner.toggle} />
      <SettingsButton onClick={onOpenSettings} />
    </main>
  );
}
