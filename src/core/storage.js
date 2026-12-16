// 저장.
// - 설정(테마 · 음량 · 마지막 채널): localStorage. 키 앞에 'ndo.'를 붙인다.
//   테마는 첫 화면이 그려지기 전에(index.html) 바로 읽어야 해서 동기 저장소에 둔다.
// - 데이터 파일(스케줄): 데스크톱 앱이면 앱 데이터 폴더의 JSON 파일(src-tauri/src/lib.rs의 read_data · write_data),
//   브라우저면 localStorage 'ndo.file.<이름>'에 같은 JSON 문자열을 둔다.
export function load(key, fallback) {
  try {
    const v = localStorage.getItem(`ndo.${key}`);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  localStorage.setItem(`ndo.${key}`, JSON.stringify(value));
}

const inApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const invoke = async (cmd, args) => (await import('@tauri-apps/api/core')).invoke(cmd, args);

// 파일이 없으면(처음 실행) null
export async function readData(name) {
  const text = inApp ? await invoke('read_data', { name }) : localStorage.getItem(`ndo.file.${name}`);
  if (text == null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// 쓰기는 부른 순서대로 하나씩(앞 쓰기가 끝나기 전에 다음 쓰기가 끼어들지 않게)
let queue = Promise.resolve();
export function writeData(name, value) {
  const text = JSON.stringify(value, null, 2);
  queue = queue
    .then(() => (inApp ? invoke('write_data', { name, text }) : localStorage.setItem(`ndo.file.${name}`, text)))
    .catch((e) => console.error(`[ndo] ${name} 저장 실패`, e));
  return queue;
}
