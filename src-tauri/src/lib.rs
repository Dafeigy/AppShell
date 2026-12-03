// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn set_window_opacity(window: tauri::Window, opacity: u8) -> Result<(), String> {
    let opacity = opacity.clamp(40, 100);

    #[cfg(windows)]
    {
        use std::ffi::c_void;

        type Hwnd = *mut c_void;

        #[link(name = "user32")]
        unsafe extern "system" {
            fn GetWindowLongPtrW(hwnd: Hwnd, index: i32) -> isize;
            fn SetWindowLongPtrW(hwnd: Hwnd, index: i32, value: isize) -> isize;
            fn SetLayeredWindowAttributes(hwnd: Hwnd, color_key: u32, alpha: u8, flags: u32) -> i32;
        }

        let hwnd = window.hwnd().map_err(|error| error.to_string())?.0 as Hwnd;
        const GWL_EXSTYLE: i32 = -20;
        const WS_EX_LAYERED: isize = 0x0008_0000;
        const LWA_ALPHA: u32 = 0x0000_0002;

        // Keep the native window handle layered so Windows can apply alpha to
        // the composed webview and custom titlebar as one surface.
        unsafe {
            let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
            if style & WS_EX_LAYERED == 0 {
                SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED);
            }
            if SetLayeredWindowAttributes(hwnd, 0, (u16::from(opacity) * 255 / 100) as u8, LWA_ALPHA) == 0 {
                return Err("Windows 无法设置窗口透明度。".into());
            }
        }
        Ok(())
    }

    #[cfg(not(windows))]
    {
        let _ = window;
        Err("当前平台暂不支持窗口透明度调节。".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![greet, set_window_opacity])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
