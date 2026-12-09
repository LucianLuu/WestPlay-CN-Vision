//! Finds the game's coach job object: the record that holds the delivery time at +0x114 and the stage at
//! +0x58 (both read by the game's own telemetry getters). Usage: `job_find <pid> <delivery time, minutes>`.

use windows::Win32::Foundation::CloseHandle;
use windows::Win32::System::Diagnostics::Debug::ReadProcessMemory;
use windows::Win32::System::Memory::{MEM_COMMIT, MEMORY_BASIC_INFORMATION, VirtualQueryEx};
use windows::Win32::System::Threading::{OpenProcess, PROCESS_QUERY_INFORMATION, PROCESS_VM_READ};

const DELIVERY_TIME: usize = 0x114;
const STAGE: usize = 0x58;
const STAGE_COUNT: usize = 0x40;

fn main() {
    let mut args = std::env::args().skip(1);
    let pid: u32 = args.next().expect("pid").parse().expect("pid");
    let due: u32 = args.next().expect("due").parse().expect("due");
    let handle = unsafe { OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, false, pid) }.expect("open");
    let mut hits = Vec::new();
    let mut at = 0usize;
    loop {
        let mut info = MEMORY_BASIC_INFORMATION::default();
        // SAFETY: a query of this process's address space walked from zero.
        let got = unsafe {
            VirtualQueryEx(handle, Some(at as *const _), &mut info, std::mem::size_of::<MEMORY_BASIC_INFORMATION>())
        };
        if got == 0 {
            break;
        }
        let base = info.BaseAddress as usize;
        let size = info.RegionSize;
        let protect = info.Protect.0;
        if info.State == MEM_COMMIT && protect & 0x01 == 0 && protect & 0x10 == 0 && size > 0 {
            let mut buffer = vec![0u8; size];
            let mut done = 0usize;
            // SAFETY: the region is committed and readable; the buffer is ours, this long.
            let ok = unsafe {
                ReadProcessMemory(handle, base as *const _, buffer.as_mut_ptr().cast(), size, Some(&mut done))
            };
            if ok.is_ok() {
                buffer.truncate(done);
                let needle = due.to_le_bytes();
                let mut from = 0usize;
                while let Some(pos) = find(&buffer[from..], &needle) {
                    hits.push(base + from + pos);
                    from += pos + 1;
                }
            }
        }
        let next = base.saturating_add(size);
        if next <= at {
            break;
        }
        at = next;
    }
    println!("{due}: {} hit(s)", hits.len());
    for hit in hits {
        let Some(object) = hit.checked_sub(DELIVERY_TIME) else { continue };
        let stage = read_word(handle, object + STAGE);
        let count = read_word(handle, object + STAGE_COUNT);
        let near: Vec<(usize, u32)> = (0..0x40).step_by(8).filter_map(|call| read_word(handle, object + call).map(|value| (call, value))).collect();
        let plausible = stage.is_some_and(|value| value < 64) && count.is_some_and(|value| value > 0 && value < 64);
        println!(
            "  due at {hit:#x}: object {object:#x}  stage(+{STAGE:#x})={stage:?}  count(+{STAGE_COUNT:#x})={count:?}  {}",
            if plausible { "PLAUSIBLE" } else { "" }
        );
        if plausible {
            let fields: Vec<String> = near.iter().map(|(offset, value)| format!("+{offset:#x}={value}")).collect();
            println!("     {}", fields.join("  "));
        }
    }
    let _ = unsafe { CloseHandle(handle) };
}

fn read_word(handle: windows::Win32::Foundation::HANDLE, address: usize) -> Option<u32> {
    let mut word = [0u8; 4];
    let mut done = 0usize;
    // SAFETY: a plain read of four bytes.
    let ok = unsafe { ReadProcessMemory(handle, address as *const _, word.as_mut_ptr().cast(), 4, Some(&mut done)) };
    (ok.is_ok() && done == 4).then(|| u32::from_le_bytes(word))
}

fn find(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    haystack.windows(needle.len()).position(|window| window == needle)
}
