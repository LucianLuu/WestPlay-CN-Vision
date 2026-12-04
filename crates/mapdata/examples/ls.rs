// Lists a folder of the game's files (for checking what a mod has to carry by hand).

use std::path::Path;

use westplay_mapdata::files::GameFiles;

fn main() {
    let mut args = std::env::args().skip(1);
    let dir = args.next().expect("the game dir (with base.scs)");
    let folder = args.next().expect("a folder in the game's files (ui/template)");

    let files = GameFiles::install(Path::new(&dir)).expect("install");
    let listed = files.list(&folder).expect("list");
    println!("{}: {} names", folder, listed.len());
    for name in listed {
        println!("  {name}");
    }
}
