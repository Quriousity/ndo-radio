// 설정·예약 저장(localStorage). 키 앞에 'ndo.'를 붙인다.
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
