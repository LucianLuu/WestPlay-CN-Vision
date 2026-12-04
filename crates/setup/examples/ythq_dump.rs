//! Prints a file from a mod archive, unscrambled (`westplay_mapdata::save::text`; for a look at YTHQ's defs).
//!
//! `cargo run --release -p westplay-setup --example ythq_dump -- <archive> <path>...`

use std::path::Path;

fn main() {
    let mut args = std::env::args().skip(1);
    let Some(archive) = args.next() else {
        eprintln!("usage: ythq_dump <archive> <path>...");
        return;
    };
    let archive = match westplay_mapdata::archive::Archive::open(Path::new(&archive)) {
        Ok(archive) => archive,
        Err(error) => {
            eprintln!("{error:?}");
            return;
        }
    };
    for path in args {
        println!("== {path}");
        match archive.read(&path) {
            Ok(Some(bytes)) => match westplay_mapdata::save::text(&bytes) {
                Ok(text) => println!("{}", String::from_utf8_lossy(&text)),
                Err(error) => println!("  not text: {error}"),
            },
            Ok(None) => println!("  (none)"),
            Err(error) => println!("  error: {error:?}"),
        }
    }
}
