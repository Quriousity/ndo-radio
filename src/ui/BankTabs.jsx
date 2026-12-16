// 채널 묶음 탭(지상파 · 방송사 · 종교·음악 · 수도권 · 부산 · 대구).
// 라디오의 프리셋 버튼 9개는 지금 고른 묶음의 채널을 보여 준다(실제 라디오의 FM1·FM2 프리셋 묶음처럼).
// 지금 듣는 채널이 든 묶음에는 작은 점이 붙는다.
import { useEffect, useState } from 'react';
import { BANKS } from '../core/channels.js';
import { tick } from './parts/tick.js';

// 묶음 상태: 채널이 바뀌면(다이얼·예약 등) 그 채널의 묶음으로 따라간다
export function useBank(channel) {
  const [bank, setBank] = useState(channel.bank);
  useEffect(() => setBank(channel.bank), [channel.id, channel.bank]);
  return [bank, setBank];
}

export default function BankTabs({ bank, onChange, currentBank, className = '' }) {
  return (
    <div className={`banks ${className}`} role="tablist" aria-label="채널 묶음" style={{ '--bank-i': bank }}>
      {BANKS.map((b, i) => (
        <button
          key={b.id}
          role="tab"
          aria-selected={i === bank}
          className={`bank ${i === bank ? 'is-active' : ''} ${i === currentBank ? 'has-current' : ''}`}
          onClick={() => {
            if (i !== bank) tick(0.03);
            onChange(i);
          }}
        >
          {b.name}
        </button>
      ))}
    </div>
  );
}
