// The desktop shell is deliberately thin: the codex is a static site, so the
// window is the whole app. Anything that needs the network lives in the Studio.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Legend of Litiguh");
}
