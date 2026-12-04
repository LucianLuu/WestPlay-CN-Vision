// Finds which of the game's own files hold a text (for checking a dashboard script by hand).

use std::path::Path;

use westplay_mapdata::files::GameFiles;

fn main() {
    let mut args = std::env::args().skip(1);
    let dir = args.next().expect("the game dir (with base.scs)");
    let folder = args.next().expect("a folder in the game's files (ui/dashboard)");
    let needle = args.next().expect("the text to look for");

    let files = GameFiles::install(Path::new(&dir)).expect("install");
    let listed = files.list(&folder).expect("list");
    println!("{} has {} names", folder, listed.len());
    for name in listed {
        let path = format!("{folder}/{name}");
        let Ok(Some(bytes)) = files.read(&path) else { continue };
        let text = String::from_utf8_lossy(&bytes);
        if !text.contains(&needle) {
            continue;
        }
        println!("--- {path} ({} bytes)", bytes.len());
        let hits: Vec<_> = text.lines().filter(|line| line.contains(&needle)).collect();
        for line in hits.iter().take(40) {
            println!("  | {}", line.trim());
        }
        println!("  ({} lines with it)", hits.len());
    }
}
