// Makes WestPlay's mod from a game install (for checking a build by hand).

use std::path::Path;

use westplay_mapdata::files::GameFiles;
use westplay_setup::{cab_mark, game, game_mod};

fn main() {
    let mut args = std::env::args().skip(1);
    let dir = args.next().expect("the game dir (with base.scs)");
    let out = args.next().expect("where to write the .scs");

    let files = GameFiles::install(Path::new(&dir)).expect("install");
    let (bytes, built) =
        game_mod::build(&files, &[], &cab_mark::Marks::default(), game::Kind::Ets2, None).expect("build");
    std::fs::write(&out, &bytes).expect("write");
    println!("{} patched: {:?}", bytes.len(), built.patched);
    println!("wrote {out}");
}
