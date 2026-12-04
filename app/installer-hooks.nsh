; WestPlay's NSIS hooks.
;
; Why this exists (owner 2026-12-01, "the main program turned into the old build again"): the installer copies
; the built UI over the installed one without ever deleting what the previous build left behind. Every build
; names its files by content hash, so each upgrade stacked a new `companion-XXXXXXXX.js` beside all the old
; ones — and WebView2's cache, still holding an older `index.html`, went on pointing at one of them. The stale
; page was on disk, so it loaded, and the companion drew the previous build.
;
; So the UI folder goes before the new one is copied in, and the companion's WebView2 cache goes with it (the
; app is closed this far into an install, or NSIS would not be running). The pages also carry a `?v=` of their
; own now (`companion_address`, `westplay_host::page_address`), which is what makes this stick.

!macro NSIS_HOOK_PREINSTALL
  ; The built UI: new names every build, and no old one may survive beside them — the folders and pages the build
  ; itself writes, not the whole `ui` folder: `ui\plugins` holds third-party plugins and their registration
  ; (`plugins.json`), which an update must keep (owner 2026-12-02, 百步's request: "官方更新时请保留第三方插件及其登记").
  RMDir /r "$INSTDIR\ui\assets"
  RMDir /r "$INSTDIR\ui\brand-logos"
  RMDir /r "$INSTDIR\ui\chinese"
  RMDir /r "$INSTDIR\ui\icons"
  RMDir /r "$INSTDIR\ui\mock"
  RMDir /r "$INSTDIR\ui\wallpapers"
  Delete "$INSTDIR\ui\*.html"
  Delete "$INSTDIR\ui\*.png"

  ; The companion's WebView2 profile cache — not its cookies (`Network\Cookies` holds the player's sign-ins,
  ; and the music apps keep profiles of their own).
  RMDir /r "$LOCALAPPDATA\app.westplay\EBWebView\Default\Cache"
  RMDir /r "$LOCALAPPDATA\app.westplay\EBWebView\Default\Code Cache"
  RMDir /r "$LOCALAPPDATA\app.westplay\EBWebView\Default\GPUCache"
  RMDir /r "$LOCALAPPDATA\app.westplay\EBWebView\Default\Service Worker"
!macroend
