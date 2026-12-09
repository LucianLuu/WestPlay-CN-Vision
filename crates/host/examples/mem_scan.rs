//! Finds where a process keeps a value (32-bit, little endian): for locating the coach job's own clock in the
//! game's memory. Usage: `mem_scan <pid> <value> [<value>…]`.

use windows::Win32::Foundation::CloseHandle;
use windows::Win32::System::Diagnostics::Debug::ReadProcessMemory;
use windows::Win32::System::Memory::{MEM_COMMIT, MEMORY_BASIC_INFORMATION, VirtualQueryEx};
use windows::Win32::System::Threading::{OpenProcess, PROCESS_QUERY_INFORMATION, PROCESS_VM_READ};

fn main() {
    let mut args = std::env::args().skip(1);
    let pid: u32 = args.next().expect("pid").parse().expect("pid");
    let targets: Vec<u32> = args.map(|value| value.parse::<u32>().expect("value")).collect();
    let handle = unsafe { OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, false, pid) }.expect("open");
    let mut found: Vec<Vec<usize>> = vec![Vec::new(); targets.len()];
    let mut at = 0usize;
    let mut read = 0usize;
    loop {
        let mut info = MEMORY_BASIC_INFORMATION::default();
        // SAFETY: a query of this process's address space at an address we walk from zero.
        let got = unsafe {
            VirtualQueryEx(
                handle,
                Some(at as *const _),
                &mut info,
                std::mem::size_of::<MEMORY_BASIC_INFORMATION>(),
            )
        };
        if got == 0 {
            break;
        }
        let base = info.BaseAddress as usize;
        let size = info.RegionSize;
        let protect = info.Protect.0;
        let readable = info.State == MEM_COMMIT && protect & 0x01 == 0 && protect & 0x10 == 0;
        if readable && size > 0 {
            let mut buffer = vec![0u8; size];
            let mut done = 0usize;
            // SAFETY: the region is committed and readable; the buffer is ours, this long.
            let ok = unsafe {
                ReadProcessMemory(
                    handle,
                    base as *const _,
                    buffer.as_mut_ptr().cast(),
                    size,
                    Some(&mut done),
                )
            };
            if ok.is_ok() {
                read += done;
                buffer.truncate(done);
                for (index, target) in targets.iter().enumerate() {
                    let needle = target.to_le_bytes();
                    let mut from = 0usize;
                    while let Some(pos) = find(&buffer[from..], &needle) {
                        found[index].push(base + from + pos);
                        from += pos + 1;
                    }
                }
            }
        }
        let next = base.saturating_add(size);
        if next <= at {
            break;
        }
        at = next;
    }
    let _ = unsafe { CloseHandle(handle) };
    println!("read {:.1} MB", read as f64 / (1024.0 * 1024.0));
    for (index, target) in targets.iter().enumerate() {
        println!("{target}: {} hit(s)", found[index].len());
        for address in found[index].iter().take(40) {
            println!("  {address:#x}");
        }
    }
}

fn find(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    haystack.windows(needle.len()).position(|window| window == needle)
}
