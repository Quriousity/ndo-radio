// 데이터 파일(JSON) 읽기·쓰기. 앱 데이터 폴더(macOS ~/Library/Application Support/kr.ndo.radio,
// Windows %APPDATA%\kr.ndo.radio, Linux ~/.local/share/kr.ndo.radio)에 <이름>.json으로 둔다.
// - 쓰기: 올바른 JSON인지 확인 → <이름>.json.tmp에 쓰고 디스크에 내림 → 지금 파일을 <이름>.json.bak으로 복사
//   → tmp를 <이름>.json으로 바꿔 넣는다(저장 중 앱이 꺼져도 반쯤 쓴 파일이 남지 않게)
// - 읽기: <이름>.json이 없거나 깨져 있으면 .bak, 둘 다 없으면 None(처음 실행)
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};
use tauri::{LogicalSize, Manager};

// 화면 쪽에서 열 수 있는 파일 이름(이 밖의 이름은 거절)
const FILES: [&str; 2] = ["schedules", "channels"];

fn data_path(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    if !FILES.contains(&name) {
        return Err(format!("알 수 없는 데이터 파일: {name}"));
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join(format!("{name}.json")))
}

fn read_json(path: &PathBuf) -> Option<String> {
    let text = fs::read_to_string(path).ok()?;
    serde_json::from_str::<serde_json::Value>(&text).ok()?;
    Some(text)
}

#[tauri::command]
fn read_data(app: tauri::AppHandle, name: String) -> Result<Option<String>, String> {
    let path = data_path(&app, &name)?;
    Ok(read_json(&path).or_else(|| read_json(&path.with_extension("json.bak"))))
}

#[tauri::command]
fn write_data(app: tauri::AppHandle, name: String, text: String) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&text).map_err(|e| format!("JSON 형식 오류: {e}"))?;
    let path = data_path(&app, &name)?;
    let tmp = path.with_extension("json.tmp");
    {
        let mut f = fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    if read_json(&path).is_some() {
        fs::copy(&path, path.with_extension("json.bak")).map_err(|e| e.to_string())?;
    }
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

// ── 창 크기 애니메이션 ──
// 화면(JS)은 "어느 크기로, 몇 ms 동안, 어떤 곡선으로"만 한 번 보내고, 중간 단계는 여기서 일정한 간격으로 채운다.
// 매 프레임 JS → Rust를 오가며 크기를 바꾸면 박자가 들쭉날쭉해 창이 덜컥거렸다.
// 곡선은 CSS cubic-bezier(x1, y1, x2, y2)와 같은 값이라 서랍 애니메이션(CSS)과 같은 박자로 움직인다.
// 창 왼쪽 위 모서리는 그대로 두고 오른쪽 · 아래로만 늘고 준다.
static RESIZE_RUN: AtomicU64 = AtomicU64::new(0);

fn bezier(c: [f64; 4], x: f64) -> f64 {
    let at = |t: f64, p1: f64, p2: f64| 3.0 * (1.0 - t).powi(2) * t * p1 + 3.0 * (1.0 - t) * t * t * p2 + t.powi(3);
    let (mut lo, mut hi) = (0.0, 1.0);
    for _ in 0..30 {
        let mid = (lo + hi) / 2.0;
        if at(mid, c[0], c[2]) < x { lo = mid } else { hi = mid }
    }
    at((lo + hi) / 2.0, c[1], c[3])
}

#[tauri::command]
fn resize_window(window: tauri::WebviewWindow, width: f64, height: f64, ms: u64, curve: [f64; 4]) -> Result<(), String> {
    let run = RESIZE_RUN.fetch_add(1, Ordering::SeqCst) + 1;
    let scale = window.scale_factor().map_err(|e| e.to_string())?;
    let from = window.inner_size().map_err(|e| e.to_string())?.to_logical::<f64>(scale);
    if ms == 0 || ((from.width - width).abs() < 0.5 && (from.height - height).abs() < 0.5) {
        return window.set_size(LogicalSize::new(width, height)).map_err(|e| e.to_string());
    }
    std::thread::spawn(move || {
        let start = Instant::now();
        loop {
            if RESIZE_RUN.load(Ordering::SeqCst) != run {
                return; // 더 새로운 크기 변경이 시작됨
            }
            let t = (start.elapsed().as_secs_f64() * 1000.0 / ms as f64).min(1.0);
            let k = bezier(curve, t);
            let w = (from.width + (width - from.width) * k).round();
            let h = (from.height + (height - from.height) * k).round();
            let _ = window.set_size(LogicalSize::new(w, h));
            if t >= 1.0 {
                return;
            }
            std::thread::sleep(Duration::from_millis(8));
        }
    });
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 방송사 스트림 주소 API 호출용(브라우저 CORS 제한을 피한다)
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![read_data, write_data, resize_window])
        .run(tauri::generate_context!())
        .expect("ndo-radio 실행 실패");
}
