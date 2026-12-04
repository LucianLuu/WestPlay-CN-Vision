//! Lists every truck's and coach's interior dashboard script: the cluster window it draws, and whether WestPlay's
//! page fits it (`game_mod::digital_cluster`).
//!
//! `cargo run --release --example cluster_list -- <game dir>`
use std::path::Path;

use westplay_mapdata::files::GameFiles;

fn window_size(text: &str) -> Option<(f64, f64)> {
    let mut left = None;
    let mut right = None;
    let mut top = None;
    let mut bottom = None;
    for line in text.lines() {
        let trimmed = line.trim();
        for (name, slot) in
            [("coords_l", &mut left), ("coords_r", &mut right), ("coords_t", &mut top), ("coords_b", &mut bottom)]
        {
            if let Some(value) = trimmed.strip_prefix(name).and_then(|rest| rest.trim_start().strip_prefix(':')) {
                let number: f64 = value.trim().parse().ok()?;
                if slot.is_none() {
                    *slot = Some(number);
                }
            }
        }
        if left.is_some() && right.is_some() && top.is_some() && bottom.is_some() {
            break;
        }
    }
    let (left, right, top, bottom) = (left?, right?, top?, bottom?);
    Some((right - left, top - bottom))
}

fn main() {
    let dir = std::env::args().nth(1).expect("game dir");
    let files = GameFiles::install(Path::new(&dir)).expect("game files");
    for root in ["def/vehicle/truck", "def/vehicle/bus"] {
        let Ok(vehicles) = files.dirs(root) else { continue };
        for vehicle in vehicles {
            let interiors = format!("{root}/{vehicle}/interior");
            let Ok(entries) = files.list(&interiors) else { continue };
            for entry in entries.into_iter().filter(|name| name.starts_with("computers")) {
                let Some(bytes) = files.read(&format!("{interiors}/{entry}")).unwrap_or(None) else { continue };
                let text = String::from_utf8_lossy(&bytes).to_string();
                let Some(dashboard) = text
                    .lines()
                    .find_map(|line| line.trim().strip_prefix("dashboard_path"))
                    .and_then(|rest| rest.split('"').nth(1))
                else {
                    continue;
                };
                let script = files.read(dashboard).unwrap_or(None);
                let Some(bytes) = script else {
                    println!("{vehicle:32} {dashboard:44} (not installed)");
                    continue;
                };
                let text = String::from_utf8_lossy(&bytes).to_string();
                let fits = westplay_setup::game_mod::digital_cluster(&text);
                match window_size(&text) {
                    Some((width, height)) => println!(
                        "{vehicle:32} {dashboard:44} {:>7.0} x {:<5.0} {:>7.4} {}",
                        width,
                        height,
                        width / height,
                        if fits { "CLUSTER" } else { "" }
                    ),
                    None => println!("{vehicle:32} {dashboard:44} (no window)"),
                }
            }
        }
    }
}
