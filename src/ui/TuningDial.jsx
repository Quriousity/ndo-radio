// 큰 주파수 다이얼: 검은 눈금 링(88–108MHz) 가운데에 금색 노브. 잡고 돌리면 방송국마다 딸깍 걸린다.
// 휠로는 돌지 않는다: 눌러 잡은 동안에만 돌아간다(잡으면 노브가 살짝 눌려 들어간다).
// 무거운 다이얼(StepKnob heavy): 손보다 덜 돌고, 칸마다 멈춤쇠를 밀어 넘겨야 '턱' 넘어간다. 목록에서 고르면 잠깐 뒤 천천히 돌아간다.
// 실제로 주파수를 맞추는 게 아니라 정해진 방송국 자리에만 걸린다: 링에는 MHz 잔눈금 없이
// 큰 숫자와 방송국 점(지금 방송국은 빨강)만 있고, 노브는 방송국 자리로만 딱딱 옮겨 간다.
// 지금 주파수 숫자는 윗줄 가운데 표시창(Radio.jsx의 .fp-freq)에 나온다.
// 어디까지 돌아가는지:
//  - 끝 멈춤쇠: 첫 방송국 · 끝 방송국 바로 바깥에 황동 핀. 쓰지 않는 아래 구간(108 → 88)은 홈으로 파여 있다
//  - 이동 범위 호: 잡은 동안 링 안쪽에 첫 ~ 끝 방송국 범위가 흐리게, 지금 위치까지는 호박색으로 찬다
//  - 끝을 넘겨 돌리면 노브가 살짝 밀렸다 튕겨 돌아오고(StepKnob), 그쪽 핀이 빨갛게 깜빡이며 둔탁한 소리
import { useRef, useState } from 'react';
import StepKnob from './parts/StepKnob.jsx';
import { thud } from './parts/tick.js';

const LO = 88;
const HI = 108;
const SWEEP = 270;
export const freqAngle = (f) => -SWEEP / 2 + ((f - LO) / (HI - LO)) * SWEEP;
const NUMS = [88, 92, 96, 100, 104, 108];
const PIN_GAP = 6; // 끝 방송국에서 핀까지(도)

// 중심 (110, 110), 반지름 r의 호(시계 방향, 각도는 12시 = 0°)
const at = (deg, r) => [110 + r * Math.sin((deg * Math.PI) / 180), 110 - r * Math.cos((deg * Math.PI) / 180)];
const arc = (a0, a1, r) => {
  const [x0, y0] = at(a0, r);
  const [x1, y1] = at(a1, r);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

export default function TuningDial({ stations, index, preview, onPreview, onCommit, onPress }) {
  const R = 100; // 링 바깥 반지름 (viewBox 220 기준, 중심 110)
  const shown = preview ?? index;
  const freq = stations[shown] ? Number(stations[shown].freq) : null;
  const [held, setHeld] = useState(false);
  const [hit, setHit] = useState(null); // 방금 닿은 끝: 'lo' | 'hi'
  const hitTimer = useRef(null);
  const first = stations.length ? freqAngle(Number(stations[0].freq)) : -SWEEP / 2;
  const last = stations.length ? freqAngle(Number(stations[stations.length - 1].freq)) : SWEEP / 2;

  const onLimit = (side) => {
    thud();
    setHit(side);
    clearTimeout(hitTimer.current);
    hitTimer.current = setTimeout(() => setHit(null), 450);
  };

  return (
    <div className={`tuner ${held ? 'is-held' : ''}`}>
      <svg className="tuner-ring" viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="110" cy="110" r={R} className="ring-band" />
        <path d={arc(SWEEP / 2 + 7, 360 - SWEEP / 2 - 7, 93)} className="ring-dead" />
        {NUMS.map((f) => (
          <line key={f} x1="110" y1={110 - 80} x2="110" y2={110 - 85} transform={`rotate(${freqAngle(f)} 110 110)`} className="ring-tick" />
        ))}
        {NUMS.map((f) => (
          <text key={f} x="110" y={110 - 89} transform={`rotate(${freqAngle(f)} 110 110)`} textAnchor="middle" className="ring-num">
            {f}
          </text>
        ))}
        <path d={arc(first, last, 81.5)} className="ring-range" />
        {shown > 0 && <path d={arc(first, freqAngle(freq), 81.5)} className="ring-travel" />}
        {stations.map((s, i) => (
          <circle key={s.id} cx="110" cy={110 - 77} r={i === shown ? 2.4 : 1.6} transform={`rotate(${freqAngle(Number(s.freq))} 110 110)`} className={i === shown ? 'ring-dot is-on' : 'ring-dot'} />
        ))}
        {[
          ['lo', first - PIN_GAP],
          ['hi', last + PIN_GAP],
        ].map(([side, a]) => (
          <g key={side} transform={`rotate(${a} 110 110)`} className={`ring-pin ${hit === side ? 'is-hit' : ''}`}>
            <circle cx="110" cy={110 - 77 + 0.9} r="4.3" className="ring-pin-shadow" />
            <circle cx="110" cy={110 - 77} r="3.9" className="ring-pin-head" />
          </g>
        ))}
      </svg>
      <StepKnob
        className="tuner-knob"
        mode="circular"
        wheel={false}
        heavy
        label="주파수 다이얼"
        count={stations.length}
        index={index}
        outerPreview={preview}
        angleFor={(i) => (stations[i] ? freqAngle(Number(stations[i].freq)) : -SWEEP / 2 - 12)}
        onPreview={onPreview}
        onCommit={onCommit}
        onPress={onPress}
        onHold={setHeld}
        onLimit={onLimit}
      />
    </div>
  );
}

