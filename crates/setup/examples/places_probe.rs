// Prints where WestPlay thinks the game keeps its files (for checking a player's PC by hand).

fn main() {
    let kind = westplay_setup::game::Kind::Ets2;
    println!("documents_folders: {:#?}", westplay_setup::places::documents_folders(kind));
    let documents = westplay_setup::places::game_documents(kind);
    println!("game_documents: {documents:?}");
    println!("steam: {:?}", westplay_setup::places::steam());
    println!("steam_user: {:?}", westplay_setup::places::steam_user());
    if let Some(dir) = documents.as_deref() {
        println!("selected profile: {:?}", westplay_setup::profiles::selected(dir));
    }
    println!(
        "latest: {:?}",
        westplay_mapdata::save::latest_of(
            documents.as_deref().unwrap_or(std::path::Path::new(".")),
            westplay_setup::places::steam_user().as_deref(),
            kind.steam_app(),
            |_| true,
        )
    );
}
