// Walks a folder of the game's files for a text (for checking a definition by hand).

use std::path::Path;

use westplay_mapdata::files::GameFiles;

fn walk(files: &GameFiles, dir: &str, needle: &str, depth: usize, found: &mut usize) {
    if depth == 0 {
        return;
    }
    if let Ok(names) = files.list(dir) {
        for name in names {
            let path = format!("{dir}/{name}");
            let Ok(Some(bytes)) = files.read(&path) else { continue };
            let text = String::from_utf8_lossy(&bytes);
            if !text.contains(needle) {
                continue;
            }
            *found += 1;
            println!("--- {path} ({} bytes)", bytes.len());
            for line in text.lines().filter(|line| line.contains(needle)).take(6) {
                println!("  | {}", line.trim());
            }
        }
    }
    if let Ok(dirs) = files.dirs(dir) {
        for name in dirs {
            walk(files, &format!("{dir}/{name}"), needle, depth - 1, found);
        }
    }
}

fn main() {
    let mut args = std::env::args().skip(1);
    let dir = args.next().expect("the game dir (with base.scs)");
    let folder = args.next().expect("a folder in the game's files (ui)");
    let needle = args.next().expect("the text to look for");
    let depth: usize = args.next().and_then(|d| d.parse().ok()).unwrap_or(3);

    let files = GameFiles::install(Path::new(&dir)).expect("install");
    let mut found = 0;
    walk(&files, &folder, &needle, depth, &mut found);
    println!("done, {found} file(s) with it");
}
