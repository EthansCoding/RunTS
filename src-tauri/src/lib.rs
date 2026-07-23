// RunTS Library - Tauri 2 backend
// This file is the entry point for the Tauri application.
// The actual TypeScript execution happens in a Web Worker in the frontend
// (sandboxed browser environment), so the Rust backend stays minimal.

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
            // Get the main window and ensure it focuses on launch
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_title("RunTS");
                #[cfg(debug_assertions)]
                let _ = window.open_devtools();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
