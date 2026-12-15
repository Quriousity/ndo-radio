#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // 방송사 스트림 주소 API 호출용(브라우저 CORS 제한을 피한다)
        .plugin(tauri_plugin_http::init())
        .run(tauri::generate_context!())
        .expect("ndo-radio 실행 실패");
}
