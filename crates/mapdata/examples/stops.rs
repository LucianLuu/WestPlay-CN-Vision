// Looks up how the game names a bus stop's token (for checking a real install by hand).

use std::path::Path;

use westplay_mapdata::archive::Archive;
use westplay_mapdata::files::{GameFiles, Mount};
use westplay_mapdata::locale::Strings;

fn main() {
    let mut args = std::env::args().skip(1);
    let dir = args.next().expect("the game dir (with base.scs)");
    let mods = args.next().expect("the mod dir");
    let token = args.next().unwrap_or_else(|| "chzurichw".to_owned());

    let mut files = GameFiles::install(Path::new(&dir)).expect("install");
    let mut mounted = 0;
    if let Ok(entries) = std::fs::read_dir(&mods) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("scs") {
                continue;
            }
            if let Ok(archive) = Archive::open(&path) {
                files.mount(Mount::Archive(archive));
                mounted += 1;
            }
        }
    }
    println!("mounted {} mods on top of the game", mounted);

    println!("def/bus_stop: {:?}", files.list("def/bus_stop").map(|list| list.len()));

    let viewpoints = files.read("def/photo_album/viewpoints.sui").ok().flatten().unwrap_or_default();
    let text = String::from_utf8_lossy(&viewpoints).to_string();
    println!("viewpoints.sui: {} bytes", text.len());
    for line in text.lines() {
        if line.to_lowercase().contains(&token.to_lowercase()[2..]) {
            println!("  | {line}");
        }
    }

    let strings = Strings::load(&files, "zh_cn").expect("zh_cn");
    println!("zh_cn strings: {}", strings.len());
    for (key, value) in strings.entries() {
        if value.contains("苏黎世") || key.contains("zurich") || key.contains("marseille") {
            println!("  {key} = {value}");
        }
    }

    let mut cuts = 0;
    for (key, value) in strings.entries() {
        let bytes = key.as_bytes();
        if bytes.len() > 7 && bytes[2] == b'_' && key[3..].starts_with("cut_") {
            if cuts < 6 {
                println!("  cut | {key} = {value}");
            }
            cuts += 1;
        }
    }
    println!("`xx_cut_` keys: {cuts}");
}
