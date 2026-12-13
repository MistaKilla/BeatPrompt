#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Native open/save dialogs for picking audio files and project files.
        .plugin(tauri_plugin_dialog::init())
        // Scoped file-system access; scopes are declared in
        // `capabilities/default.json`.
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("error while running BeatPrompt");
}
