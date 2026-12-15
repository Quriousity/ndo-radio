// 필드 테마: 차량용 무전기(CB 송수신기) 느낌. 검은 플라스틱 몸체, 호박색 백라이트 LCD에
// 검은 7세그먼트 숫자(채널 · 주파수), 작은 표시 글자, S미터 막대. 깔쭉이 무늬 검은 노브(VOL, CH),
// 주황 고무 PWR 단추, 회색 고무 채널 키.
// (실제 회사·모델 이름은 쓰지 않는다. CB-9은 지어낸 것)
import { useState } from 'react';
import PlannerButton from '../../ui/PlannerButton.jsx';
import SettingsButton from '../../ui/SettingsButton.jsx';
import Knob from '../../ui/parts/Knob.jsx';
import StepKnob from '../../ui/parts/StepKnob.jsx';
import SegmentDisplay from '../../ui/parts/SegmentDisplay.jsx';
import BankTabs, { useBank } from '../../ui/BankTabs.jsx';
import { bankSlots } from '../../core/channels.js';

const STATUS_LABEL = {
  stopped: 'STANDBY',
  loading: 'SCAN',
  buffering: 'SCAN',
  retrying: 'RETRY',
  playing: 'RX',
  blocked: 'PRESS PWR',
};
const TUNING = ['loading', 'buffering', 'retrying'];
const BARS = 12;
const CH_STEP = 30; // CH 노브 한 칸 각도

export default function FieldRadio({ radio, planner, channelDrag, onOpenSettings }) {
  const { channels, channel, channelId, status, on, volume, setVolume, toggle, pick, select, autoSlot } = radio;
  const index = channels.findIndex((c) => c.id === channelId);
  const [preview, setPreview] = useState(null);
  const shownIndex = preview ?? index;
  const shown = channels[shownIndex];
  const playing = status === 'playing';
  const [bank, setBank] = useBank(channel);
  // 주파수 칸: FM은 MHz 소수 셋째 자리, AM은 kHz, 인터넷·지역 채널은 줄표
  const freq = shown.freq ? Number(shown.freq).toFixed(3).padStart(7, ' ') : shown.am ? shown.am.padStart(6, ' ') : ' -----';
  const unit = shown.freq ? 'MHz' : shown.am ? 'kHz' : shown.region ?? 'NET';
  const band = shown.freq ? 'FM' : shown.am ? 'AM' : 'NET';

  return (
    <main className="radio">
      <header className="cb-head">
        <span className="cb-model">
          NDO <b>CB-9</b>
        </span>
        <span className="cb-sub">FM BROADCAST RECEIVER</span>
      </header>

      <section className={`cb-lcd ${on ? 'is-lit' : ''} ${TUNING.includes(status) ? 'is-scan' : ''}`}>
        <div className="cb-flags" aria-hidden="true">
          <span className={playing ? 'on' : ''}>RX</span>
          <span className={TUNING.includes(status) ? 'on blink' : ''}>SCAN</span>
          <span className={autoSlot ? 'on' : ''}>TIMER</span>
          <span className={preview !== null ? 'on blink' : ''}>CH SEL</span>
          <span className="on">{band}</span>
          <span className={volume === 0 ? 'on' : ''}>MUTE</span>
        </div>
        <div className="cb-main">
          <div className="cb-ch">
            <small>CH</small>
            <SegmentDisplay text={String(shownIndex + 1).padStart(2, '0')} />
          </div>
          <div className="cb-freq">
            <SegmentDisplay text={freq} />
            <small>{unit}</small>
          </div>
        </div>
        <div className="cb-name" role="status">
          <span>
            {shown.brand} {shown.name}
          </span>
          <b>{STATUS_LABEL[status]}</b>
        </div>
        <div className={`cb-meter ${playing ? 'is-live' : ''}`} aria-hidden="true">
          <span className="cb-scale">
            <i>S</i>
            <i>1</i>
            <i>3</i>
            <i>5</i>
            <i>7</i>
            <i>9</i>
            <i>+20</i>
          </span>
          <span className="cb-bars">
            {Array.from({ length: BARS }, (_, i) => (
              <i key={i} style={{ '--i': i }} />
            ))}
          </span>
        </div>
      </section>

      <section className="cb-controls">
        <div className="cb-ctl">
          <Knob value={volume} onChange={setVolume} numbers={false} className="cb-knob" />
          <span className="cb-label">VOL</span>
        </div>
        <div className="cb-ctl">
          <button className={`cb-pwr ${on ? 'is-on' : ''}`} onClick={toggle} aria-pressed={on} aria-label="전원">
            PWR
          </button>
          <span className="cb-label">
            <i className={`cb-led is-${status}`} /> {on ? 'ON' : 'OFF'}
          </span>
        </div>
        <div className="cb-ctl">
          <StepKnob
            className="cb-knob cb-chknob"
            mode="vertical"
            label="채널"
            count={channels.length}
            index={index}
            angleFor={(i) => -120 + i * CH_STEP}
            onPreview={setPreview}
            onCommit={(i) => select(channels[i].id)}
          />
          <span className="cb-label">CH</span>
        </div>
      </section>

      <BankTabs bank={bank} onChange={setBank} currentBank={channel.bank} />

      <section className="cb-keys" aria-label="채널">
        {bankSlots(bank).map((c, i) =>
          c ? (
            <div key={c.id} className="cb-keycell">
              <span className="cb-keysub">{c.brand}</span>
              <button
                className={`cb-key ${c.id === channelId ? 'is-current' : ''} ${c.id === channelId && on ? 'is-down' : ''}`}
                onClick={() => pick(c.id)}
                onPointerDown={(e) => channelDrag(e, c)}
                aria-pressed={c.id === channelId && on}
              >
                <span className="cb-keynum">{channels.indexOf(c) + 1}</span>
                <span className="cb-keyname">{c.name}</span>
              </button>
            </div>
          ) : (
            <div key={i} className="cb-keycell is-empty">
              <span className="cb-keysub">&nbsp;</span>
              <span className="cb-key" />
            </div>
          ),
        )}
      </section>

      {status === 'blocked' && <p className="cb-note">PWR를 한 번 눌러 주세요</p>}

      <PlannerButton count={radio.schedule.length} open={planner.open} onClick={planner.toggle} />
      <SettingsButton onClick={onOpenSettings} />
    </main>
  );
}
