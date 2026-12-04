//! Which GPU the cab is drawn on. Normally nobody: WebView2 draws on whatever Windows lists first, and the
//! frames are copied across if the game sits on another card. WestPlay only names a GPU when the player chose
//! one in the companion (a serial of the same card draws it on that card). It no longer picks the game's or
//! Windows' high-performance card on its own: drawing on the card the game runs on competes with the game
//! for it, which cost players frames (2026-12-03). A different GPU than the one WebView2 was started on takes
//! starting WebView2 again (lib.rs ends the host's run with [`GpuChanged`]).

use windows::Win32::Foundation::LUID;
use windows::Win32::Graphics::Dxgi::{
    CreateDXGIFactory1, DXGI_ADAPTER_FLAG_SOFTWARE, DXGI_GPU_PREFERENCE_HIGH_PERFORMANCE, IDXGIAdapter1, IDXGIFactory1,
    IDXGIFactory6,
};
use windows::core::Interface;

/// A GPU: its id (what the player's choice is kept as: its PCI ids, the same from boot to boot, where a
/// LUID isn't), its name, and its LUID this boot.
#[derive(Clone, Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Adapter {
    pub id: String,
    pub name: String,
    #[serde(skip)]
    pub luid: LUID,
}

/// The PC's GPUs (not Windows' software one), the high-performance ones first, as Windows ranks them.
pub fn adapters() -> Vec<Adapter> {
    // SAFETY: plain DXGI calls with locals; the factory and adapters are released as they go.
    let listed: Vec<IDXGIAdapter1> = unsafe {
        let Ok(factory) = CreateDXGIFactory1::<IDXGIFactory1>() else { return Vec::new() };
        match factory.cast::<IDXGIFactory6>() {
            Ok(ranked) => (0..)
                .map_while(|i| ranked.EnumAdapterByGpuPreference(i, DXGI_GPU_PREFERENCE_HIGH_PERFORMANCE).ok())
                .collect(),
            Err(_) => (0..).map_while(|i| factory.EnumAdapters1(i).ok()).collect(),
        }
    };
    let mut adapters: Vec<Adapter> = Vec::new();
    for adapter in listed {
        // SAFETY: the adapter is alive; the description is a local.
        let Ok(desc) = (unsafe { adapter.GetDesc1() }) else { continue };
        if desc.Flags & DXGI_ADAPTER_FLAG_SOFTWARE.0 as u32 != 0 {
            continue;
        }
        let pci = format!("{:04x}:{:04x}:{:08x}:{}", desc.VendorId, desc.DeviceId, desc.SubSysId, desc.Revision);
        // Two of the same card: the second is told apart by its place.
        let twins = adapters.iter().filter(|a| a.id.split('#').next() == Some(pci.as_str())).count();
        let id = if twins == 0 { pci } else { format!("{pci}#{}", twins + 1) };
        let name = String::from_utf16_lossy(&desc.Description).trim_end_matches('\0').trim().to_string();
        adapters.push(Adapter { id, name, luid: desc.AdapterLuid });
    }
    adapters
}

pub fn same(a: LUID, b: LUID) -> bool {
    (a.HighPart, a.LowPart) == (b.HighPart, b.LowPart)
}

/// The GPU to draw the cab on: the player's `chosen` one, and only it. `None` (Windows' own choice) for
/// nothing chosen, or a chosen card that's gone: WestPlay never picks one by itself, so it never draws on
/// the game's card unless asked to.
pub fn choose(chosen: Option<&str>, adapters: &[Adapter]) -> Option<LUID> {
    chosen.and_then(|id| adapters.iter().find(|a| a.id == id)).map(|a| a.luid)
}

/// The browser argument that has WebView2 draw on `luid`.
pub fn browser_argument(luid: LUID) -> String {
    format!("--use-adapter-luid={},{}", luid.HighPart, luid.LowPart)
}

/// The GPU's name, among `adapters`.
pub fn name_of(luid: LUID, adapters: &[Adapter]) -> Option<String> {
    adapters.iter().find(|a| same(a.luid, luid)).map(|a| a.name.clone())
}

/// The host's run ended to draw the cab on another GPU: start it again (once WebView2's browsers have gone,
/// `webview::wait_for_browsers`).
#[derive(Debug)]
pub struct GpuChanged;

impl std::fmt::Display for GpuChanged {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "the cab moves to another GPU")
    }
}

impl std::error::Error for GpuChanged {}

#[cfg(test)]
mod tests {
    use super::*;

    fn luid(low: u32) -> LUID {
        LUID { LowPart: low, HighPart: 0 }
    }

    fn gpus() -> Vec<Adapter> {
        vec![
            Adapter {
                id: "10de:2702:00000000:161".into(),
                name: "NVIDIA GeForce RTX 4080 SUPER".into(),
                luid: luid(0x10e61),
            },
            Adapter {
                id: "1002:164e:00000000:197".into(),
                name: "AMD Radeon(TM) Graphics".into(),
                luid: luid(0x11deb),
            },
        ]
    }

    #[test]
    fn picks_only_the_players_choice_and_never_one_of_its_own() {
        let gpus = gpus();
        let pick = |chosen: Option<&str>| choose(chosen, &gpus).map(|l| l.LowPart);
        // Nothing chosen: Windows' own choice, which is WebView2's default.
        assert_eq!(pick(None), None);
        // The player's choice.
        assert_eq!(pick(Some("1002:164e:00000000:197")), Some(0x11deb));
        assert_eq!(pick(Some("10de:2702:00000000:161")), Some(0x10e61));
        // A chosen GPU that's gone (unplugged), or an id not listed: nothing, not a pick of WestPlay's.
        assert_eq!(pick(Some("10de:0000:00000000:1")), None);
        assert_eq!(choose(None, &[]), None);
        assert_eq!(choose(Some("1002:164e:00000000:197"), &[]), None);
    }

    #[test]
    fn tells_webview2_the_gpu_in_decimal_halves() {
        // As measured with Edge: `0,73195` drew on the Radeon (LUID 0x0:0x11deb).
        assert_eq!(browser_argument(luid(0x11deb)), "--use-adapter-luid=0,73195");
    }

    #[test]
    fn lists_this_pcs_gpus_with_ids_that_tell_them_apart() {
        let adapters = adapters();
        let mut ids: Vec<&str> = adapters.iter().map(|a| a.id.as_str()).collect();
        ids.dedup();
        assert_eq!(ids.len(), adapters.len());
        assert!(adapters.iter().all(|a| !a.name.is_empty() && !a.name.contains("Basic Render")));
    }
}
