#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs::File,
    io::{Read, Write},
    path::Path,
};
use tauri_plugin_dialog::DialogExt;

const MAX_BYTES: usize = 32 * 1024 * 1024;

fn json_path(path: &Path) -> bool {
    path.extension()
        .is_some_and(|ext| ext.eq_ignore_ascii_case("json"))
}

fn read_backup(path: &Path) -> Result<String, &'static str> {
    if !json_path(path) {
        return Err("Выберите файл с расширением .json.");
    }
    let file = File::open(path).map_err(|_| "Не удалось открыть выбранный файл.")?;
    let mut bytes = Vec::new();
    file.take(MAX_BYTES as u64 + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| "Не удалось прочитать файл.")?;
    if bytes.len() > MAX_BYTES {
        return Err("Размер файла превышает 32 МБ.");
    }
    String::from_utf8(bytes).map_err(|_| "Сохраните файл в кодировке UTF-8.")
}

fn write_backup(path: &Path, contents: &str) -> Result<(), &'static str> {
    if !json_path(path) {
        return Err("Для резервной копии выберите расширение .json.");
    }
    if contents.len() > MAX_BYTES {
        return Err("Размер копии превышает 32 МБ.");
    }
    let dir = path.parent().ok_or("Выберите папку для сохранения.")?;
    // Only replace an existing backup once the complete new file is on disk.
    let mut output = tempfile::NamedTempFile::new_in(dir)
        .map_err(|_| "Нет доступа к папке. Выберите другую папку.")?;
    output
        .write_all(contents.as_bytes())
        .and_then(|_| output.as_file().sync_all())
        .map_err(|_| "Не удалось записать копию. Проверьте свободное место.")?;
    output
        .persist(path)
        .map_err(|_| "Не удалось сохранить файл. Выберите другое имя.")?;
    Ok(())
}

#[tauri::command]
async fn export_backup(
    app: tauri::AppHandle,
    contents: String,
    date: String,
) -> Result<bool, &'static str> {
    let date: String = date
        .chars()
        .filter(|c| c.is_ascii_digit() || *c == '-')
        .take(19)
        .collect();
    let file = app
        .dialog()
        .file()
        .set_title("Сохранить копию Kitsune")
        .set_file_name(format!("Kitsune-{date}.json"))
        .add_filter("JSON", &["json"])
        .blocking_save_file();
    let Some(file) = file else { return Ok(false) };
    write_backup(
        &file.into_path().map_err(|_| "Выберите локальный файл.")?,
        &contents,
    )?;
    Ok(true)
}

#[tauri::command]
async fn import_backup(app: tauri::AppHandle) -> Result<Option<String>, &'static str> {
    let file = app
        .dialog()
        .file()
        .set_title("Открыть копию Kitsune")
        .add_filter("JSON", &["json"])
        .blocking_pick_file();
    let Some(file) = file else { return Ok(None) };
    read_backup(&file.into_path().map_err(|_| "Выберите локальный файл.")?).map(Some)
}

fn update_url(pull_number: Option<u32>) -> String {
    const REPO: &str = "https://github.com/JoJoSatoru06/kitsune-tauri-app";
    match pull_number {
        Some(number) => format!("{REPO}/pull/{number}"),
        None => format!("{REPO}/releases/latest"),
    }
}

#[tauri::command]
fn open_update(pull_number: Option<u32>) -> Result<(), &'static str> {
    open::that_detached(update_url(pull_number)).map_err(|_| "Не удалось открыть GitHub.")
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            export_backup,
            import_backup,
            open_update
        ])
        .run(tauri::generate_context!())
        .expect("Не удалось запустить Kitsune");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn links_only_to_kitsune() {
        assert_eq!(
            update_url(Some(42)),
            "https://github.com/JoJoSatoru06/kitsune-tauri-app/pull/42"
        );
        assert_eq!(
            update_url(None),
            "https://github.com/JoJoSatoru06/kitsune-tauri-app/releases/latest"
        );
    }

    #[test]
    fn backup_roundtrip_and_replace() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("Мой словарь.JSON");
        write_backup(&path, "{}").unwrap();
        let data = r#"{"猫":"Кошка","かな":"Хирагана"}"#;
        write_backup(&path, data).unwrap();
        assert_eq!(read_backup(&path).unwrap(), data);
    }
    #[test]
    fn reject_invalid_sources_without_writing() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("data.txt");
        std::fs::write(&path, "keep").unwrap();
        assert!(write_backup(&path, "{}").is_err());
        assert_eq!(std::fs::read_to_string(path).unwrap(), "keep");
        let bad = dir.path().join("invalid.json");
        std::fs::write(&bad, [0xff]).unwrap();
        assert!(read_backup(&bad).is_err());
        File::create(&bad)
            .unwrap()
            .set_len(MAX_BYTES as u64 + 1)
            .unwrap();
        assert!(read_backup(&bad).is_err());
    }
}
