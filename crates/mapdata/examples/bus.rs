// Reads a save and prints the passenger job it has (for checking a real game.sii by hand).

fn main() {
    let path = std::env::args().nth(1).expect("a game.sii path");
    let data = std::fs::read(&path).expect("read the save");
    let units = westplay_mapdata::save::read(&data).expect("decode the save");
    println!("units: {}", units.len());
    match westplay_mapdata::save::bus_schedule(&units) {
        Some(bus) => {
            println!("leg {} of {}", bus.stage + 1, bus.stages.len());
            for stage in &bus.stages {
                println!(
                    "  {} -> {}  {} km ({} driven)  {} min  due {:?}",
                    stage.source, stage.target, stage.distance, stage.travelled, stage.stage_time, stage.due()
                );
            }
        }
        None => println!("no passenger job"),
    }
}
