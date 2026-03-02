use serde::Serialize;

#[derive(Serialize)]
pub struct ScreenBounds {
    left: i32,
    top: i32,
    right: i32,
    bottom: i32,
}

#[derive(Serialize)]
pub struct CursorPos {
    x: i32,
    y: i32,
}

#[derive(Serialize)]
pub struct DisplayInfo {
    bounds: DisplayRect,
    #[serde(rename = "workArea")]
    work_area: DisplayRect,
    #[serde(rename = "scaleFactor")]
    scale_factor: f64,
}

#[derive(Serialize)]
pub struct DisplayRect {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
}

/// 获取所有显示器的合并边界
#[tauri::command]
pub fn get_screen_bounds(app: tauri::AppHandle) -> ScreenBounds {
    let monitors = app.available_monitors().unwrap_or_default();
    if monitors.is_empty() {
        return ScreenBounds {
            left: 0,
            top: 0,
            right: 1920,
            bottom: 1080,
        };
    }

    let mut left = i32::MAX;
    let mut top = i32::MAX;
    let mut right = i32::MIN;
    let mut bottom = i32::MIN;

    for m in &monitors {
        let pos = m.position();
        let size = m.size();
        left = left.min(pos.x);
        top = top.min(pos.y);
        right = right.max(pos.x + size.width as i32);
        bottom = bottom.max(pos.y + size.height as i32);
    }

    ScreenBounds {
        left,
        top,
        right,
        bottom,
    }
}

/// 获取工作区边界（排除任务栏）- 仅主显示器，保留用于兼容
#[tauri::command]
pub fn get_work_area_bounds() -> ScreenBounds {
    get_work_area_bounds_at_point_impl(0, 0)
}

/// 获取指定物理坐标所在显示器的工作区（多显示器适配）
#[tauri::command]
pub fn get_work_area_bounds_at_point(physical_x: i32, physical_y: i32) -> ScreenBounds {
    get_work_area_bounds_at_point_impl(physical_x, physical_y)
}

#[cfg(target_os = "windows")]
fn get_work_area_bounds_at_point_impl(physical_x: i32, physical_y: i32) -> ScreenBounds {
    #[repr(C)]
    struct RECT {
        left: i32,
        top: i32,
        right: i32,
        bottom: i32,
    }
    #[repr(C)]
    struct POINT {
        x: i32,
        y: i32,
    }
    #[repr(C)]
    struct MONITORINFO {
        cb_size: u32,
        rc_monitor: RECT,
        rc_work: RECT,
        dw_flags: u32,
    }
    extern "system" {
        fn MonitorFromPoint(pt: POINT, flags: u32) -> isize;
        fn GetMonitorInfoW(monitor: isize, info: *mut MONITORINFO) -> i32;
    }
    const MONITOR_DEFAULTTONEAREST: u32 = 2;
    unsafe {
        let pt = POINT { x: physical_x, y: physical_y };
        let hmon = MonitorFromPoint(pt, MONITOR_DEFAULTTONEAREST);
        if hmon == 0 {
            return fallback_work_area();
        }
        let mut mi = MONITORINFO {
            cb_size: std::mem::size_of::<MONITORINFO>() as u32,
            rc_monitor: RECT { left: 0, top: 0, right: 0, bottom: 0 },
            rc_work: RECT { left: 0, top: 0, right: 0, bottom: 0 },
            dw_flags: 0,
        };
        if GetMonitorInfoW(hmon, &mut mi) == 0 {
            return fallback_work_area();
        }
        ScreenBounds {
            left: mi.rc_work.left,
            top: mi.rc_work.top,
            right: mi.rc_work.right,
            bottom: mi.rc_work.bottom,
        }
    }
}

#[cfg(target_os = "windows")]
fn fallback_work_area() -> ScreenBounds {
    #[repr(C)]
    struct RECT {
        left: i32,
        top: i32,
        right: i32,
        bottom: i32,
    }
    extern "system" {
        fn SystemParametersInfoW(ui_action: u32, ui_param: u32, pv_param: *mut RECT, f_win_ini: u32) -> i32;
    }
    const SPI_GETWORKAREA: u32 = 0x0030;
    unsafe {
        let mut rect = RECT { left: 0, top: 0, right: 1920, bottom: 1080 };
        SystemParametersInfoW(SPI_GETWORKAREA, 0, &mut rect, 0);
        ScreenBounds { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
    }
}

#[cfg(not(target_os = "windows"))]
fn get_work_area_bounds_at_point_impl(_x: i32, _y: i32) -> ScreenBounds {
    ScreenBounds { left: 0, top: 0, right: 1920, bottom: 1080 }
}

/// 获取鼠标光标位置（Windows FFI）
#[tauri::command]
pub fn get_cursor_position() -> CursorPos {
    #[cfg(target_os = "windows")]
    {
        #[repr(C)]
        struct POINT {
            x: i32,
            y: i32,
        }
        extern "system" {
            fn GetCursorPos(lp_point: *mut POINT) -> i32;
        }
        unsafe {
            let mut pt = POINT { x: 0, y: 0 };
            GetCursorPos(&mut pt);
            CursorPos { x: pt.x, y: pt.y }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        CursorPos { x: 0, y: 0 }
    }
}

/// 获取所有显示器信息
#[tauri::command]
pub fn get_all_displays(app: tauri::AppHandle) -> Vec<DisplayInfo> {
    let monitors = app.available_monitors().unwrap_or_default();
    monitors
        .iter()
        .map(|m| {
            let pos = m.position();
            let size = m.size();
            DisplayInfo {
                bounds: DisplayRect {
                    x: pos.x,
                    y: pos.y,
                    width: size.width,
                    height: size.height,
                },
                work_area: DisplayRect {
                    x: pos.x,
                    y: pos.y,
                    width: size.width,
                    height: size.height,
                },
                scale_factor: m.scale_factor(),
            }
        })
        .collect()
}
