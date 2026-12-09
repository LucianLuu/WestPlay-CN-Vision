//! Dumps a process's memory around an address, as 32-bit words: for reading the coach job's own fields.
//! Usage: `mem_dump <pid> <address> [<bytes>]`.

use windows::Win32::Foundation::CloseHandle;
use windows::Win32::System::Diagnostics::Debug::ReadProcessMemory;
use windows::Win32::System::Threading::{OpenProcess, PROCESS_QUERY_INFORMATION, PROCESS_VM_READ};

fn main() {
    let mut args = std::env::args().skip(1);
    let pid: u32 = args.next().expect("pid").parse().expect("pid");
    let address = parse::<usize>(args.next().expect("address"));
    let size: usize = args.next().map_or(0x200, |value| parse(value));
    let handle = unsafe { OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, false, pid) }.expect("open");
    let mut buffer = vec![0u8; size];
    let mut done = 0usize;
    // SAFETY: a plain read of this process's memory into a buffer of ours.
    let ok = unsafe {
        ReadProcessMemory(handle, address as *const _, buffer.as_mut_ptr().cast(), size, Some(&mut done))
    };
    let _ = unsafe { CloseHandle(handle) };
    if ok.is_err() {
        println!("cannot read {address:#x}: {ok:?}");
        return;
    }
    println!("{address:#x}: {done} B");
    for (line, chunk) in buffer[..done].chunks(16).enumerate() {
        let at = address + line * 16;
        let words: Vec<String> = chunk
            .chunks(4)
            .filter(|word| word.len() == 4)
            .map(|word| format!("{:>12}", u32::from_le_bytes(word.try_into().unwrap())))
            .collect();
        let floats: Vec<String> = chunk
            .chunks(4)
            .filter(|word| word.len() == 4)
            .map(|word| {
                let value = f32::from_le_bytes(word.try_into().unwrap());
                if value.is_finite() && value.abs() > 1e-6 && value.abs() < 1e9 {
                    format!("{value:>11.1}")
                } else {
                    format!("{:>11}", "-")
                }
            })
            .collect();
        println!("{at:012x}  u32: {:<60}  f32: {}", words.join(" "), floats.join(" "));
    }
}

fn parse<T: std::str::FromStr>(text: String) -> T {
    let text = text.trim();
    match text.strip_prefix("0x") {
        Some(hex) => usize::from_str_radix(hex, 16).unwrap().to_string().parse().ok().unwrap(),
        None => text.parse().ok().expect("a number"),
    }
}
