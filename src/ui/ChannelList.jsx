// 라디오 오른쪽에 이어 붙은 채널 목록. 묶음 없이 FM은 주파수 낮은 순서로 한 줄씩, 그 아래 AM · 인터넷 · 지역을 각각 따로.
// 누르면 그 채널을 튼다. 예약표가 열려 있으면 줄을 끌어 시간표에 놓을 수 있다(channelDrag).
// 고른 줄 표시는 금색 판 하나가 줄 사이를 미끄러져 다닌다:
//  - 다이얼 · 막대로 고르는 중(previewId)에는 판이 그 줄로 바로바로 따라가고, 목록도 그 줄이 보이게 스크롤한다
//  - 손을 떼면 정해진 채널에 머문다. 지금 채널 줄 오른쪽에 표시등(재생 중이면 빨갛게)
//  - 아래 도구줄: 연필 = 고치기 모드(줄을 누르면 그 자리에서 고치기 · 지우기), 고치기 모드에서 + = 채널 더하기, 되돌리기 = 기본 목록으로 초기화(두 번 눌러 확인)
import { Check, PencilLine, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { parseFreq, sortByFreq } from '../core/channels.js';
import { thud, tick } from './parts/tick.js';

const sectionsOf = (channels) => {
  const all = sortByFreq(channels);
  return [
    { title: 'FM', list: all.filter((c) => c.freq) },
    { title: 'AM', list: all.filter((c) => !c.freq && c.am) },
    { title: '인터넷', list: all.filter((c) => !c.freq && !c.am && !c.region) },
    { title: '지역', list: all.filter((c) => !c.freq && c.region) },
  ].filter((s) => s.list.length);
};
const tag = (c) => c.freq ?? (c.am ? `AM ${c.am}` : c.region ?? 'WEB');
const HANGUL = /[가-힣]/; // 한글 글자(국방 · 부산 · 인터넷 …)는 영문 새김 글꼴과 따로 맞춘다
const ko = (text) => (HANGUL.test(text) ? 'is-ko' : '');

export default function ChannelList({ channels, channelId, previewId = null, on, pick, channelDrag, closing = false, edit }) {
  const list = useRef(null);
  const target = previewId ?? channelId;
  const [plate, setPlate] = useState(null); // { top, height } — 판이 놓일 줄
  const sections = useMemo(() => sectionsOf(channels), [channels]);
  const [editing, setEditing] = useState(false); // 고치기 모드
  const [form, setForm] = useState(null); // 고치는 채널 id, 새 채널이면 'new'
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 3000);
    return () => clearTimeout(t);
  }, [confirmReset]);
  const toggleEditing = () => {
    tick(0.04);
    setEditing((v) => !v);
    setForm(null);
    setConfirmReset(false);
  };
  const reset = () => {
    if (!confirmReset) {
      tick(0.04);
      return setConfirmReset(true);
    }
    thud(0.1);
    edit.reset();
    setConfirmReset(false);
    setForm(null);
  };

  const measure = useRef(null);
  measure.current = () => {
    const el = list.current?.querySelector(`[data-id="${target}"]`);
    if (!el) return;
    const top = el.offsetTop;
    const height = el.offsetHeight;
    setPlate((p) => (p && p.top === top && p.height === height ? p : { top, height }));
  };
  useLayoutEffect(() => measure.current(), [target, form, editing, channels]);
  useEffect(() => {
    // 글꼴이 늦게 들어오거나 창 크기가 바뀌어 줄 높이가 달라져도 맞춘다
    const again = () => measure.current();
    document.fonts?.ready.then(again);
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, []);
  useEffect(() => {
    list.current?.querySelector(`[data-id="${target}"]`)?.scrollIntoView({ block: 'nearest', behavior: previewId ? 'smooth' : 'auto' });
  }, [target]);

  const row = (c) => (
    <li key={c.id}>
      <button
        data-id={c.id}
        className={`ch ${c.id === target && !editing ? 'is-sel' : ''} ${c.id === channelId ? 'is-current' : ''} ${c.id === channelId && on ? 'is-on' : ''} ${form === c.id ? 'is-editing' : ''}`}
        onClick={() => (editing ? setForm(form === c.id ? null : c.id) : pick(c.id))}
        onPointerDown={(e) => !editing && channelDrag(e, c)}
        aria-pressed={editing ? form === c.id : c.id === channelId && on}
        title={editing ? '눌러서 고치기' : undefined}
      >
        <span className={`ch-freq ${ko(tag(c))}`}>{tag(c)}</span>
        <span className={`ch-brand ${ko(c.brand)}`}>{c.brand}</span>
        <span className="ch-name">{c.name}</span>
        {editing && <PencilLine className="ch-edit" aria-hidden="true" />}
      </button>
      {form === c.id && (
        <ChannelForm
          channel={c}
          onSave={(f) => {
            edit.save(c.id, f);
            setForm(null);
          }}
          onDelete={() => {
            edit.remove(c.id);
            setForm(null);
          }}
          onCancel={() => setForm(null)}
        />
      )}
    </li>
  );

  return (
    <aside className={`chlist ${closing ? 'is-closing' : ''} ${editing ? 'is-editing' : ''}`} aria-label="채널">
      <div className={`chlist-scroll ${previewId ? 'is-previewing' : ''}`} ref={list}>
        {plate && !editing && <span className="ch-plate" aria-hidden="true" style={{ transform: `translateY(${plate.top}px)`, height: plate.height }} />}
        {sections.map((sec) => (
          <section key={sec.title}>
            <h3 className={`chlist-head ${ko(sec.title)}`}>{sec.title}</h3>
            <ul>{sec.list.map(row)}</ul>
          </section>
        ))}
        {form === 'new' && (
          <ChannelForm
            onSave={(f) => {
              edit.save(null, f);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        )}
      </div>
      <div className="chlist-tools">
        {editing && (
          <>
            <button className={`chlist-tool ${form === 'new' ? 'is-on' : ''}`} onClick={() => setForm(form === 'new' ? null : 'new')} aria-label="채널 더하기" title="채널 더하기">
              <Plus aria-hidden="true" />
            </button>
            <button className={`chlist-tool chlist-reset ${confirmReset ? 'is-armed' : ''}`} onClick={reset} disabled={!edit.edited && !confirmReset} aria-label="기본 목록으로 초기화" title={confirmReset ? '한 번 더 누르면 기본 목록으로' : '기본 목록으로 초기화'}>
              <RotateCcw aria-hidden="true" />
              {confirmReset && <span>초기화?</span>}
            </button>
          </>
        )}
        <span className="spacer" />
        <button className={`chlist-tool ${editing ? 'is-on' : ''}`} onClick={toggleEditing} aria-pressed={editing} aria-label={editing ? '고치기 끝내기' : '채널 목록 고치기'} title={editing ? '고치기 끝내기' : '채널 목록 고치기'}>
          {editing ? <Check aria-hidden="true" /> : <PencilLine aria-hidden="true" />}
        </button>
      </div>
    </aside>
  );
}

// 채널 고치기 · 더하기 칸. 주파수(비우면 인터넷, 'AM 972'처럼 쓰면 AM) · 방송사 · 이름 · 스트림 주소
// 기본 채널 중 방송사 서버에서 주소를 받아오는 채널은 주소 칸이 없다(앱이 알아서 받아옴)
function ChannelForm({ channel, onSave, onDelete, onCancel }) {
  const urlEditable = !channel || channel.src.kind === 'fixed';
  const [v, setV] = useState(() => ({
    freq: channel ? (channel.freq ?? (channel.am ? `AM ${channel.am}` : '')) : '',
    brand: channel?.brand ?? '',
    name: channel?.name ?? '',
    url: urlEditable && channel ? channel.src.url : '',
  }));
  const [warn, setWarn] = useState('');
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    first.current?.closest('.ch-form')?.scrollIntoView({ block: 'nearest' });
  }, []);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => {
    e?.preventDefault();
    const tune = parseFreq(v.freq);
    if (!tune) return setWarn('주파수는 88.1 ~ 108.0, 또는 AM 972처럼 써 주세요.');
    if (!v.brand.trim() || !v.name.trim()) return setWarn('방송사와 이름을 써 주세요.');
    if (urlEditable && !/^https?:\/\/\S+$/.test(v.url.trim())) return setWarn('스트림 주소(https://…)를 넣어 주세요.');
    tick(0.05);
    onSave({ ...tune, brand: v.brand.trim(), name: v.name.trim(), url: urlEditable ? v.url.trim() : undefined });
  };
  return (
    <form className="ch-form" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onCancel())}>
      <div className="ch-form-row">
        <input ref={first} className="ch-in is-freq" value={v.freq} onChange={set('freq')} placeholder="93.1" aria-label="주파수(비우면 인터넷)" title="주파수 — 비우면 인터넷, AM은 'AM 972'" />
        <input className="ch-in is-brand" value={v.brand} onChange={set('brand')} placeholder="방송사" aria-label="방송사" maxLength={8} />
      </div>
      <input className="ch-in" value={v.name} onChange={set('name')} placeholder="채널 이름" aria-label="채널 이름" maxLength={20} />
      {urlEditable && <input className="ch-in is-url" value={v.url} onChange={set('url')} placeholder="https://… .m3u8 · .mp3" aria-label="스트림 주소" spellCheck={false} />}
      {warn && <p className="ch-warn">{warn}</p>}
      <div className="ch-form-row">
        {onDelete && (
          <button
            type="button"
            className="ch-form-btn is-del"
            onClick={() => {
              thud(0.08);
              onDelete();
            }}
            aria-label="이 채널 지우기"
            title="지우기"
          >
            <Trash2 aria-hidden="true" />
          </button>
        )}
        <span className="spacer" />
        <button type="button" className="ch-form-btn" onClick={onCancel}>
          취소
        </button>
        <button type="submit" className="ch-form-btn is-ok">
          <Check aria-hidden="true" />
          {channel ? '저장' : '더하기'}
        </button>
      </div>
    </form>
  );
}
