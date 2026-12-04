//! Prints a file from a mod archive (a look at YTHQ Tablet's own defs, for the mod builder).
//!
//! `cargo run --release -p westplay-setup --example ythq_show -- <archive> <path>...`

use std::path::Path;

fn main() {
    let mut args = std::env::args().skip(1);
    let Some(archive) = args.next() else {
        eprintln!("usage: ythq_show <archive> <path>...");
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
            Ok(Some(bytes)) => println!("{}", String::from_utf8_lossy(&bytes)),
            Ok(None) => println!("  (none)"),
            Err(error) => println!("  error: {error:?}"),
        }
    }
}
