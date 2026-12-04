//! Lists what a mod archive has under the directories given (a look at YTHQ Tablet's own, for the mod builder).
//!
//! `cargo run --release -p westplay-setup --example ythq_list -- <archive> <dir>...`

use std::path::Path;

fn main() {
    let mut args = std::env::args().skip(1);
    let Some(archive) = args.next() else {
        eprintln!("usage: ythq_list <archive> <dir>...");
        return;
    };
    let archive = match westplay_mapdata::archive::Archive::open(Path::new(&archive)) {
        Ok(archive) => archive,
        Err(error) => {
            eprintln!("{error:?}");
            return;
        }
    };
    println!("{} entries", archive.len());
    for dir in args {
        println!("== {dir}");
        match archive.list(&dir) {
            Ok(Some(listing)) => {
                for file in listing.files {
                    println!("  {file}");
                }
                for dir in listing.dirs {
                    println!("  [{dir}]");
                }
            }
            Ok(None) => println!("  (none)"),
            Err(error) => println!("  error: {error:?}"),
        }
    }
}
