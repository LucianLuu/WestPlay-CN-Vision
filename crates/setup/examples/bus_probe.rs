//! Probes the game's executable for where its own coach-job clock is read from: the code that loads each
//! telemetry attribute's name, and the getter it registers beside it. Run with the game's executable as the
//! argument.

use westplay_shared::game_route::section;

fn main() {
    let path = std::env::args().nth(1).expect("the game's executable");
    let image = std::fs::read(&path).expect("read");
    let text = section(&image, b".text\0").expect(".text");
    let rdata = section(&image, b".rdata\0").expect(".rdata");
    println!("text rva {:#x} ({} B), rdata rva {:#x} ({} B)", text.rva, text.bytes.len(), rdata.rva, rdata.bytes.len());
    let names: [&[u8]; 8] = [
        b"bus.stages.current\0",
        b"bus.stages.count\0",
        b"remaining.time\0",
        b"delivery.time\0",
        b"cargo.mass\0",
        b"truck.navigation.distance\0",
        b"truck.speed\0",
        b"game.time\0",
    ];
    for name in names {
        let Some(found) = rdata.bytes.windows(name.len()).position(|w| w == name) else {
            println!("{}: not in .rdata", String::from_utf8_lossy(name).trim_end_matches('\0'));
            continue;
        };
        let rva = rdata.rva + found;
        let code = text.bytes;
        let mut sites = Vec::new();
        for at in 0..code.len().saturating_sub(7) {
            let b = &code[at..at + 7];
            let rip_relative = (b[0] == 0x48 || b[0] == 0x4c) && b[1] == 0x8d && b[2] & 0xc7 == 0x05;
            if !rip_relative {
                continue;
            }
            let target = (text.rva + at + 7).wrapping_add_signed(i32::from_le_bytes(b[3..7].try_into().unwrap()) as isize);
            if target == rva {
                sites.push(at);
            }
        }
        println!("{}: rva {rva:x}, {} lea site(s)", String::from_utf8_lossy(name).trim_end_matches('\0'), sites.len());
        for site in sites {
            println!("  site at text+{site:#x}: {}", disassembly_hint(&code[site.saturating_sub(48)..(site + 48).min(code.len())]));
        }
    }
}

/// The bytes around a site, hex, so the getter's shape (`sub rsp, 28h; mov rax, [global]; lea rcx, [rax+off]`)
/// can be picked out by eye.
fn disassembly_hint(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect::<Vec<_>>().join(" ")
}

