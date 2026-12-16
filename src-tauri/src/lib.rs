// 데이터 파일(JSON) 읽기·쓰기. 앱 데이터 폴더(macOS ~/Library/Application Support/kr.ndo.radio,
// Windows %APPDATA%\kr.ndo.radio, Linux ~/.local/share/kr.ndo.radio)에 <이름>.json으로 둔다.
// - 쓰기: 올바른 JSON인지 확인 → <이름>.json.tmp에 쓰고 디스크에 내림 → 지금 파일을 <이름>.json.bak으로 복사
//   → tmp를 <이름>.json으로 바꿔 넣는다(저장 중 앱이 꺼져도 반쯤 쓴 파일이 남지 않게)
// - 읽기: <이름>.json이 없거나 깨져 있으면 .bak, 둘 다 없으면 None(처음 실행)
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use tauri::Manager;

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 방송사 스트림 주소 API 호출용(브라우저 CORS 제한을 피한다)
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![read_data, write_data])
        .run(tauri::generate_context!())
        .expect("ndo-radio 실행 실패");
}
