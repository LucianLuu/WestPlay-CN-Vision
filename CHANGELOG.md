# Changelog

What changed in each release of WestPlay. The newest release's notes are what the app shows when it offers the
update.

## 3.1.2 (2026-12-24)

**🔧 修复**

1. 修复 Apple Music 播完一首就跳下一首：预取的分片响应没有地址，播放器解析相对地址失败就当这首播不出来
2. 修复欧卡渡轮前「到下一个路口」的距离显示成几十、几百公里（现在不会超过本段道路本身的长度）
3. 修复 QQ 音乐搜索出来的标题全是歌手名；以及未登录/登录过期时搜不到任何结果
4. 修复 TruckersMP 联机一进游戏就崩溃（插件初始化时读了还没准备好的玩家列表，改到首帧再读并校验）
5. 修复切换「关闭车外音量削减」时 WestPlay 卡一秒：不再为镜头进出车外整张重接音频图
6. 安装包改为纯覆盖安装：不再弹「卸载后再安装 / 不卸载直接安装」，也不再调用旧版卸载程序，直接铺在原目录上，设置、ui、插件都保留

**⬆️ 更新**

1. Apple Music 现在跟随车机设置里的「空间音效」开关
2. 车机设置 › 声音 新增「关闭车外音量削减」：打开后切到车外视角音乐不再变闷、变小（只在「空间音效」打开时可操作）
3. 去掉自绘的倒车影像示意画面：未适配游戏原版倒车影像的车辆倒车时，保持 WestPlay 原有画面

## 3.1.1 (2026-12-24)

**🔧 修复**

1. 修复酷我音乐点击「登录」只弹出 `{"error":"no such route","path":"/kuwo/login"}` 的问题：3.1.0 的安装包里带的音乐中间层仍是 12-05 的旧版（源码里早有酷我，打包时没有同步），现在已同步并加了打包断言

## 3.1.0 (2026-12-11)

**🔧 修复**

1. 为主程序界面添加自适应缩放，修复带鱼屏、超宽屏主界面UI错乱的bug
2. 为仪表盘油耗添加实时计算，修复Vision Dash仪表盘油耗显示=滚木的问题
3. 修复部分车型侧栏图标不会纵向居中的问题
4. 修复打开百步地图再切回westplay自带地图不会切换回Apple Map样式的问题
5. 修复百步地图缩放卡顿（待验证）

**⬆️ 更新**

1. 为网易云及酷狗音乐添加高音质拉取机制（至高无损flac）
2. 添加酷我音乐，支持空间音频播放和手动添加歌单（未测试VIP歌曲播放，受限于酷我网页拉取的限制无法拉取账号的歌单，只能手动导入，可能也无法播放VIP歌曲）
3. 地图卡片滚动信息栏返场：滚动显示距离下次强制休息时间及剩余油量与续航（只在地图卡片缩小时显示，因为地图卡片全屏后会被车道推荐卡片遮挡）
4. Vision Dash速度显示新增超速变红提醒
5. 删除“正在播放”卡片下方的音量条，使整体卡片更加简洁美观（可以在主程序的控制里设置加减音量快捷键控制音量）

## 3.0.5 (2026-12-04)

**🔧 修复**

1. 修复部分玩家安装新版本后加载游戏闪退的问题
2. 修复百步地图在新版本无法使用的问题
3. 修复 WestPlay 设置为高性能后导致游戏掉帧的问题

**⬆️ 更新**

1. 新增原生支持百步地图卡片
2. Vision Dash 新增百公里油耗显示
3. 新增客运时刻表 App，可以实时查看客运任务信息（仅在客运模式显示）
4. Vision Dash 仪表盘部分图标调整

### 修复

- **仪表盘的地图按原样恢复**：640×322、22px 圆角、`#0a1220` 的底、左右 13%/87% 与上下 18%/82% 的两道交叉
  淡出，都回到改之前的样子，不再调整（用户 2026-12-04： 「地图完全改回原始样式」）。
- **仪表盘的示廓灯、近光、远光换成车自己的画法**：示廓灯是两个朝内的小三角、外侧各三道光线；近光、远光都是
  「D」形灯体加四道光线，近光的往下斜、远光的水平直射，远光单独用蓝色（按用户给的图重画，`ui/src/cluster/main.tsx`）。
- **仪表盘上的限速牌改成白底、红圈、黑字**：原来是半透明红底加淡红字，现在照路边的限速牌画——白底 `#f7f7f7`、
  4px 红色描边 `#e02424`、黑色数字，字号和位置不动（`ui/src/cluster/cluster.css`）。
- **仪表盘地图两边的「断层」没了**：地图原来靠两层线性渐变做边缘淡出，两层叠起来在 Chromium 里不是交集，
  左右两边根本没淡，露出地图方块自己的直边和一圈阴影，在转速表那一侧看着像块半透明面板断了（用户：转速表左边
  有个透明背景+阴影像断层）。现在改成一层椭圆遮罩（`radial-gradient`，边缘正好收到框边），四边一起柔下去、
  四角先淡，中间仍是实的地图（`ui/src/cluster/cluster.css`）。
- **转速表下面显示百公里油耗**：和车速表下面的挡位框同高同宽的一个小框，`26.4 L/100km` 这样显示；按游戏给的
  剩余油量和剩余续航反推（升 ÷ 公里 × 100），没有续航或没油时显示「—」。数据是车机页自己算的，司机换车、
  空载重载都跟着变（`ui/src/cabin/cluster/ClusterFeed.tsx`）。
- **导航路线不再一闪一闪**：仪表地图只画「车前方还没走的那段」，起点是「离车最近的那个路线点」。原路折返
  （客运来回同一段、盘山路折返）时，两条腿的点和车几乎一样远，最近点每帧在两条腿之间来回跳，线就从另一条腿
  起画，中间那段一闪一闪地消失又出现。现在只看「上一次那个点」前后一小段（-40 ~ +400 个点），并且车机页不再
  因为前端每帧重写一遍路线就把起点重置（之前每次写入都重新全路线找最近点，本身就是抖动源）；
  车被瞬移或换路线（最近点超过 200 米）才回退到全路线搜（`ui/src/cluster/nav.tsx`）。
- **主窗口「地图」页插件卡片的调试栏撤掉**：卡片脚本里那段临时探针（`#wp-plugin-card-probe` 及其
  `__wpcRaw` / `__wpcError` 诊断字段）删掉，页面只剩卡片本身；卡片也从标题那块挪进了内容列
  （排在「原版地图」「TruckersMP」下面、「重新准备地图」上面），不再盖住下面第一张地图卡。
- **卡片上的按钮只交给插件，不再动 WestPlay 自己的地图**：「重新识别第三方地图」原先还顺带调了 host 的
  `prepare_maps_again`，等于把 WestPlay 的地图整个重建一遍（就是页面右下那颗「重新准备地图」）。现在只把
  `rescan` / `cancel` / `report` 写进插件目录的 `command.json`，由插件自己去识别、渲染、打包。
- **插件自己在「地图」页画的卡优先，WestPlay 的卡只在它没画时兜底**：有些插件会把卡直接注入面板页（百步 2.1.2
  那版安装包就是，卡 id 是 `baibu-map-page-210`，读它自己的 `status.json` / `progress.json`）。它画了卡，卡片脚本
  就整张让位——只给它的卡套一层毛玻璃（半透明灰底、模糊、圆角、悬浮阴影），内容、进度、按钮全归它自己；它没画
  （或 WestPlay 更新冲掉了它注入的那张）时，才由 WestPlay 自带的卡按它留下的 status/progress 出现。这样装过百步的
  玩家两种情形都不空着，WestPlay 更新也不会再把百步的卡弄丢。
- **新增车机 App「客运时刻表」（切到客运模式就出现）**：桌面多一个「客运时刻表」，客车布局（`ob-gps` /
  `scania-touring` / `man-lions-24` / `volvo-9700-dd`）或客运任务在跑时显示。里面是这一段客运的班表：第几段、
  出发站 → 到达站、本段剩余距离与按计划要花的时长、预计到达、规定到达，以及正点 / 晚点 N 分 / 早点 N 分，
  底部一条本趟的段进度。**目的地和规定到达来自玩家的存档**（`player_bus_job_stage` 的 `target_bus_stop` /
  `departure_time` + `planned_stage_time`）：SDK 的 `bus_job` 只给段数和当前段，这两样它根本没有，
  游戏自己的路线顾问也是同一组数算出来的。存档每 5 分钟自动写一次，写新的就重读。没在跑客运任务时打开
  就写「无可用时刻表」，时间都按车机时钟（多人会话与时区偏移照旧）。
- **客运时刻表的站名按游戏自己的语言显示**：存档里站点是内部名（`bus_stop.city.marseille`、
  `bus_stop.viewpoints.chzurichw`），原来只能把最后一截原样贴出来（「Chzurichw」）。现在从游戏的
  `locale/<语言>/local` 里取：城市用同名键（`marseille` › 马赛），观景点是 `<国家>_cut_<地名>`
  （`ch_cut_zurichw` › 苏黎世西区），拼起来正好是存档里的那个内部名。游戏里是什么语言就显示什么语言，
  没有的仍退回内部名（`crates/mapdata/src/stops.rs`）。
- **装了我们 mod 的游戏一进档就闪退，已修**：WestPlay 把游戏的仪表盘脚本改名成 `westplay_*.sii` 放进自己的包，
  却没带它配套的文字模板。游戏是按仪表盘名找 `ui/template/dashboard_text.<名字>.sii` 的，改名后找不到，
  脚本里每一个 `look_template`（`txt.scania_sd_25.vall_gray` 等）都成了悬空指针，`load_unit_tree()` 失败、
  整个 UI 脚本加载不了，进档即闪退（日志停在 `Failed to load ui script`）。现在生成副本时把模板一起带上，
  并把模板里的 look 改成 WestPlay 自己的短名（`txt.wpfc06.*`，游戏拒绝超过 31 个字符的 unit 名），
  与游戏原模板互不覆盖（`crates/setup/src/game_mod.rs`）。
- **卡片在识别中不再停住不动**：没有 `mapCard` 的老插件，清单里没有卡片那一段，脚本原来会去读它、空值一抛，
  700 毫秒一次的刷新就被整段吞掉——识别已经跑到第 3/5 步，卡上还写着「识别完成」，进度条和「取消识别」也
  不出来。空值给了兜底，百步那种 7 位小数秒的时间戳（`2026-12-03T11:44:50.2478174Z`）也照常解析，心跳判得出来。
- **没有 `mapCard` 的老插件（百步 2.1.2）也由我们这张卡来画**：它把 `status.json` / `progress.json` / `report.json`
  留在 `westplay-maps://` 底下的 `<插件 id>-status/`（WestPlay 自己的地图服务里，面板页读得到），卡片脚本发现这
  份报文就照它的内容画：始终是同一张毛玻璃卡，标题、装没装、在识别/已完成/中断/失败、第几步、已用时间、地图名、
  自检都对得上，按钮也按它的深链 `<插件 id>://recognize|cancel|report/<installId>` 交给插件。这样 WestPlay 更新
  冲掉插件注入的那张卡以后，地图页也不会空着。
- **新手引导的三个登录步接回本产品的站点**：YouTube → 哔哩哔哩、Spotify → 网易云音乐、
  Apple Music → QQ 音乐，登录态与登录/退出都走宿主的 `bilibili_*` / `netease_*` / `qq_music_*`；
  这几步底部按钮取不到 `notNow` 词条时兜底「跳过」；账号页第一行改「哔哩哔哩」，
  「酷狗音乐」一行补上中文词条（`tools/scripts/patch-companion-onboarding.ps1`，构建时随包打上）。
- **车机页不再跟游戏抢显卡**：3.0.4 给 WebView2 加了 `--force-high-performance-gpu`，宿主也按「游戏在哪块卡上」
  「Windows 的高性能卡」自己选卡（`--use-adapter-luid`）：结果车机页常驻游戏用的那块独显，游戏反而掉帧。
  这两处都撤掉了，现在只有玩家在设置里指定显卡时才指定，其余交给 Windows 默认
  （`crates/host/src/webview.rs`、`crates/host/src/graphics.rs`）。
- **新手引导「检查结果」的卡车清单与我们自己的适配对齐**：美卡的 Volvo VNL（2018/2025）、
  Freightliner Cascadia（2019/2024）、Western Star 57X 现在打勾；欧卡补上 MAN TGX 2020
  （与 Iveco S-Way 同一块屏）（`crates/setup/src/trucks.rs`）。
- **主窗口「关于 WestPlay」的版本号不再空着**：那一行原本去读官方 3.0 面板的一个分页 chunk
  （`app-B1Rt6EbS.js` 的 `getVersion()`），而面板只发了 5 个文件、这个 chunk 不在包里，读不到就显示空白。
  现在改由宿主答 `app_version`（`app/src/main.rs`），值就是包的版本（`Cargo.toml`）。
- **车机首页与侧栏不显示第三方插件入口**：3.0.4 之后插件用 `apps.register()` 注册的 `launcher` / `sidebar` 按钮不再出现，
  只能从别处进插件。现在首页网格按插件的 `launcher` 序号插回一格、侧栏按 `sidebar` 序号插回一个图标
  （`ui/src/cabin/home/Home.tsx`、`ui/src/cabin/shell/Sidebar.tsx`）；插件的窗口开着时按 Home 先关插件窗口再回首页。

### 更新

- **主窗口「地图」页多出插件卡片，外观照 3.0.7 那一版**：页面从 `ui/plugins` 的清单里找带 `mapCard` 段的插件，
  把它自己的名称、卡片版本号、状态、提示、地图档位与识别进度显示成一张卡（深绿实底、14px 圆角、
  标题与版本号一行，下面状态、提示、进度条，底下一排圆角按钮）。
  「取消识别」与「重新识别第三方地图」是同一个槽位：平时只有「重新识别第三方地图」，
  插件真在跑（`statusKind: busy` 或 `progress < 1`，以及刚点过 `rescan` 的 20 秒内）时换成「取消识别」，
  识别完成就还原。进度条下面一行照插件的 `step` / `elapsed` 写「第 3/5 步：…」「已用 43 秒」，
  没给就写「识别中 · N%」。按钮只把动作交给插件：
  写 `ui/plugins/<id>/command.json`（`{"action":"rescan","at":<毫秒>}`），车机页每 1.2 秒读一次，
  读到就派发 `westplay-plugin-command` 并把该插件的窗口打开——识别、静默地图渲染与报错打包都在插件里跑，
  WestPlay 自己不重建地图。卡片排在「原版地图」那组之后、「重新准备地图」上面。
  面板是官方 3.0 的产物、认不到玩家后来装进去的插件目录，所以 host 另开一个只读
  命令 `plugin_cards`（`app/src/plugins.rs`）把清单与 `plugin.json`、`card.json` 读出来交给卡片
  （`ui/assets/panel-plugin-card.js`）。
- **左栏「账号」行的服务名跟着改**：`Bilibili` → `哔哩哔哩`。
- **插件接口不变**：仍是 `westplay-plugin-host/1`、`api: 1`，已装的插件与其 `plugins.json` 登记都不用改。

## 3.0.4 (2026-12-01)

### 修复

- **网易云与 QQ 音乐的收藏按钮无效**：点了不亮也不进「我喜欢的音乐」，两家的收藏/取消收藏现在都照各自接口走，图标随之亮灭。
- **QQ 音乐已登录却提示未登录**：播放器没在跑时读的是留存的会话，现在按留存的会话判登录状态，账号页与应用里不再误报。
- **网易云全屏播放页歌名和歌词重叠**：全屏页的歌名、歌手与歌词分行排布，长歌名不再压到歌词上。
- **Vision Dash 斯堪尼亚 S 仪表挡位多一挡**：游戏给的 `displayedGear` 在 S/R 上比卡车自己的仪表多一挡（我们的 6 对车上的 5），
  `ui/src/cabin/cluster/ClusterFeed.tsx` 的 `gearOf` 现在对 `scania.s_*` / `scania.r_*` 一律减一（1 挡仍是 1，0 是 N，负数是 R）。

### 更新

- **网易云新增心动模式与歌单刷新按钮**：心动模式按「我喜欢的音乐」与相近新歌混合挑下一首（`ui/src/cabin/apps/netease/netease.ts`），
  歌单一页多出刷新按钮。
- **网易云随机播放与列表循环按钮二合一**：两种播放模式收在一个按钮里切换，控制条少一格。
- **B 站收藏新增播放全部**：收藏页可以直接连着播（`ui/src/cabin/apps/youtube`）。
- **Vision Dash 新增驻车制动指示灯并调整部分仪表 UI**：仪表盘状态行多出红色 `(P)` 灯（读 `parkingBrake`），
  ACC 速度放大后挪到 SPEED 字样下面，续航/里程/气压/尿素那组放大并在油量条与播放条之间居中，
  中间的歌曲不再有背后的矩形面板（`ui/src/cluster/main.tsx`、`cluster.css`）。

## 3.0.3+17 (2026-12-01)

### 修复

- **账号页把「酷狗音乐」和「Apple Music」加回来了**：3.0 官方面板的账号页只有 YouTube / Spotify / Apple Music，我们换成
  Bilibili / 网易云 / QQ 音乐时把后两项挤掉了。现在 `ui/vendor-300/panel-patches.json` 的注入里补上这两个服务：
  `kugou_sign_in` / `kugou_sign_out` / `kugou_check` 与 `apple_music_*` 的 host 命令本来就在，状态读
  `kugouSignedIn`、`appleMusicSignedIn`，顺序 `Bilibili, 网易云音乐, QQ 音乐, 酷狗音乐, Apple Music`，侧栏「账号」的摘要一起列。
- **斯堪尼亚 S / R 的数字仪表挡位多一挡**：游戏给的 `displayedGear` 在这两台上比卡车自己的仪表多一挡（我们的 6 对车上的 5），
  原来只在 `displayedGear` 为 0、退回齿轮箱号时才减一。现在 `gearOf` 对 `scania.s_*` / `scania.r_*` 无论用哪个值都减一
  （1 挡仍是 1，0 是 N，负数是 R）。

### 优化

- **ACC 速度显示放大并挪到 SPEED 字样下面**（`ui/src/cluster/main.tsx` 的 `Dial`）：字号 16→21，内边距 6/18，
  顺序改为数字 → km/h → SPEED → `ACC 96` 药丸，仍在环内。
## 3.0.3+16 (2026-12-01)

### 修复

- **卡片页地图全屏（`map-grown`）时左上角重新出现转向卡片**：转向卡片原本只在 `interactive` 的地图 App 页挂载
  （`ui/src/cabin/dashboard/MapView.tsx`），卡片页的地图全屏只是把右侧组件列滑走；现在它总是挂载，卡片页里由
  `maps.css` 的 `.dashboard .guidance-banner` 贴到地图左上角 22px、只在右侧组件列不在时显示（`has-widgets:not(.map-grown)`
  隐藏），与地图 App 页的横幅位置一致。
- **带车道箭头的转向卡片改回原版圆角矩形尺寸**：PR #12 为了塞车道条把卡片撑成了长条 —— 地图横幅的
  `min-inline-size: min(324px, …)`、卡片页 `guidance-has-lanes` 的 `flex: 0 0 auto`、`padding: 13px clamp(…5cqw…)`、
  放大的距离 / 指令字号与 36px 车道格全部去掉（`maps.css`、`dashboard.css`），车道条回到卡片自身宽度内，圆角与内边距
  回到 `.widget` 的 18/24。

### 优化

- **数字仪表盘的 ACC 速度移到速度数字下面**（`ui/src/cluster/main.tsx` 的 `Dial` 新增 `note`）：原来是状态行右侧的
  `CC` 药丸，现在在环内 `km/h` 下方显示为 `ACC 96`，状态行不再被它挤偏。
- **续航 / 里程 / 气压 / 尿素那组数字放大并居中**：字号 23→26（标签 14→15），`rows` 由左对齐改为 `flex: 1` 居中，
  落在油量条与播放条之间（`ui/src/cluster/cluster.css`）。
- **新增红色驻车制动状态**（`(P)`，参考仪表盘上的驻车制动指示灯）：`ClusterFeed` 写入 `parkingBrake`
  （`telemetry.parkingBrake`），`Lamps` 末尾多一个红灯图标，与其它状态灯同一 9px 间距。
- **状态行整体重新居中**：状态灯从 51px 收到 44px（多一个灯也要放得下），`.top` 由 `space-between` 改为 `center`，
  限速牌与状态灯作为一组居中。
## 3.0.3+15 (2026-12-01)

### 优化

- **合并 PR #11「图标大小设置」和 PR #12「路口车道推荐」**（作者 BoboCheese74）：车型自适应图标大小（`ui/src/cabin/state/iconSize.ts`、`ui/src/cabin/shell/iconSize.css`，界面图标加 `data-cabin-icon` 属性），导航路口车道推荐（车机地图车道条 `ui/src/cabin/maps/LaneStrip.tsx`、`routeArrow.ts`、`crates/mapdata` 的 junction / lane / prefab 解析、`crates/host/src/route.rs` 的车道选择）。
- 车机地图在接近路口时按车道推荐该走哪一条，该走的高亮，其余变暗。

### 修复

- 合并时保住我们这一版：956 / 1440 屏幕布局、`MAN_TGX_PAGES`、侧栏 `recents` 槽位（PR 侧带的是 11-28 之前的旧值，直接用会把 MAN TGX 与 Volvo 9700 DD 的仪表盘设置冲回去）。
- `crates/mapdata/src/sector.rs` 补上 `BusStop`（37）的解析与 `coach_destination` 字段，`crates/shared/src/route_feed.rs` 同步：PR 只带了其中一半，照原样套进来编译不过。

## 3.0.3+14 (2026-12-01)

### 修复

- **「网页远程」开关和账号页改动找回来了** —— +13 盖回去的是 1,041,448 B 那一版面板，只有「选项」「优先显示在平板」，
  没有「网页远程」。现在固定的是 1,047,791 B 那一版（`D:\WestPlay-dev\kugou-3001\tree\WestPlay-CN-Vision-3.0.1-源码\ui\dist`
  里的 `companion-BB_QWF30.js`），「选项」侧栏、「优先显示在平板」、「网页远程」（`mobileWebUi`）和账号页那套文案都在。
- `scripts/legacy-panel.mjs` 增加内容校验：产物里必须同时含「选项」「优先显示在平板」「网页远程」，缺一项就中止打包。

## 3.0.3+13 (2026-12-01)

### 修复

- **主窗口回到「选项」那一套界面**：11-23 的 3.0 界面把侧栏压成 8 项、砍掉了「选项」和屏幕显示里的
  「优先显示在平板」，`npm run build` 之后就直接生效，于是 +12 装出来和以前不一样。现在面板产物固定放在
  `ui/legacy-panel/`，`build:release` 结束会自动盖回 `dist`（`scripts/legacy-panel.mjs` 会校验
  `index.html` 指向 `companion-BB_QWF30.js`，指向不对就报错中断打包），再也不会被下次构建冲掉。
- 车机（`cabin.html`/`cluster.html`）仍然用最新构建，网易云/B 站 +11 的改动不受影响。

## 3.0.3+12 (2026-12-01)

### 修复

- **升级后主程序又变回旧版界面** —— 界面文件是新的，显示出来的却是上一版：WebView2 的磁盘缓存里还留着旧的
  `index.html`，它指向的旧 `companion-*.js` 又从来没被安装器删掉，于是缓存和磁盘双双命中，新界面被压在底下。
  现在主程序每版按 `index.html?v=<版本>` 取页面，车机 `cabin.html`/`cluster.html` 按文件时间戳取，缓存条目
  必然换新；安装器在覆盖前先清掉 `ui` 目录和主程序的 WebView2 缓存（Cookie 不动，登录态不丢）。

## 3.0.3+11 (2026-12-01)

### 修复

- **网易云的收藏按钮现在真的收藏** —— 之前那个心点亮了，歌却没进账号的「我喜欢的音乐」：写接口用的是歌单编辑器
  （`/weapi/playlist/manipulate/tracks`），被风控挡下；`csrf_token` 还一直发空，服务端对不上 cookie 里的
  `__csrf`。现在改走网页版自己的 `/weapi/radio/like`（`alg: itembased`、把 cookie 里的 `__csrf` 带上），
  并把客户端版本压回 `appver 2.9.7` —— 新的 8.9.x 会被判"当前环境异常"（524）。层里那个布尔参数也改了：
  `str(True)` 是 `"True"`，原来按字符串比 `"true"`，每一下心都读反了方向，所以点了是取消、再点是加回。
- **网易云心动模式（我喜欢的音乐）** —— 页头多一个带心跳线的心：打开后下一首从「我喜欢的音乐」和新发现（每日推荐 +
  当前歌手其他作品）各取一半，按歌手/专辑相近度挑，玩过的 12 首不连着重复；未登录时开关是灰的。
- **网易云歌词和歌名叠在一起** —— 长歌手名在居中的 flex 列里撑成整行、压到封面上，歌名与歌词也没有行数上限。
  现在每一行都锁在列宽内（`max-width: 100%`、`min-width: 0`、`overflow-wrap: anywhere`），歌词与歌名各限 2 行。
- **网易云歌单页加「刷新歌单」** —— 页头右侧一个刷新按钮，重读这张歌单：在手机端或别处加的歌立刻出现，不用退出重进。
- **网易云播放模式合成一个按钮** —— 原来"随机"和"循环"是两个键，现在一个键轮转列表 → 随机 → 单曲循环，
  与网易云自己的控件一致。
- **B 站「我的收藏」可以全部播放** —— 收藏列表成了播放队列：点任意一集就从它往后连着放，滚到底会继续取下一页；
  标签行右侧多一个粉色的「全部播放」，空列表时是灰的。
- **QQ 音乐暂停会把音频元素交给宿主** —— `westplayPauseOwn` 现在拿到的是当前那个 `<audio>`；两家的页面同时开着时，
  暂停不再点到另一家的元素上。

## 3.0.3+10 (2026-12-01)

### 修复

- **取消收藏后歌还留在「我喜欢」** —— 「我的」页只在首次打开时问一次账号的「我喜欢」，答案被缓存，取消收藏
  只改了歌单本身，页面没有重问，于是刚被取出的歌还挂在列表最前面（截图上「欲泪海」就是）。现在点星会记一次
  收藏变化，凡是显示账号「我喜欢」的页（「我的」页、以列表页打开的「我喜欢」）都在下一次显示时重问一遍，
  取出的歌立刻消失、新收的歌立刻出现。页面侧的写现在也排成一队，「我喜欢」的读会等最后一次写落定再答
  —— 否则刚收的歌会因为读抢在写前面而从列表里漏掉一拍。

## 3.0.3+9 (2026-12-01)

### 修复

- **半份登录被当成已登录** —— 登录窗口的 cookie 是**一次性快照**（`take_cookies` 在窗口报“已登录”那一刻拍），
  而 QQ 音乐的账号 cookie（`uin`、`qm_keyst`、`login_type`、`psrf_qqopenid`）比落地页晚一拍才到；拍到空档
  就是半份串 —— 账号相关读接口靠 `euin`/`qqmusic_key` 还能用，站点自己的页面却全读作匿名，写接口一律
  `500026`（+7/+8 都栽在这上面）。现在三处收口：① `take_cookies` 拍到缺 `uin`（或 `qm_keyst`）的串，窗口
  多留 1.5 s 再看一眼；② `apply_cookies` 见到缺 `uin`/`qm_keyst`/`login_type`/`psrf_qqopenid` 的串，日志明
  说是半份登录；③ 页面拿到凭据后问站点一次（`SongFavRead`），站点回 `1000`（匿名）或 `500026`（不许写）
  就把“已登录”收回，让面板提示重新登录，而不是亮着一个假登录。

## 3.0.3+8 (2026-12-01)

### 修复

- **QQ 音乐那颗星现在真的收进账号** —— +7 只做到"读账号的「我喜欢」+ 本机记录"，点星并没有进账号；
  +7 认定写不进（`500026`）是错的，那是页面手里只有半份登录（`uin`、`qm_keyst` 不在 cookie 串里，站
  点连自己的页面都当匿名）。重新扫码登录、完整凭据落进页面 jar 后，站点自己的两个接口未签名也照收：
  `music.musicasset.SongFavRead / IsSongFanByMid` 读（`m_fan`），`music.musicasset.PlaylistDetailWrite
  / AddSonglist`（`dirId` 201）写 —— 实测 code 0、`m_fan` 变 true、刷新后仍在，取消走 `DelSonglist`。
  星标现在按歌曲问一次站点即亮（不再预读 559 首），点一下直接写账号。万一这份请求被拒，会退到站点自
  己的歌曲页点它那颗 `收藏` 按钮（那一路由站点自己签名），不再静默失败。

## 3.0.3+7 (2026-12-01)

### 修复

- **QQ 音乐播放页的收藏是空壳** —— 那颗星以前什么都不做（`qq_music.js` 里 `favorite: () => {}`，命令到
  页面就丢了）。现在星标会**读账号真实的"我喜欢"**（`/user/{uin}/fav/songs`，进车机后读一次，账号里
  已收藏的歌直接亮着），点一下就能在本机收/取消、下次启动还在（页面自己的存储）。账号侧的写入暂不可
  用：网页端的写操作要过站点的签名加密（`cgi-bin/musics.fcg`、`encoding=ag-1`），未签名的同一个请求
  实测一律 `500026`，收藏列表读回来一字未变。

## 3.0.3+6 (2026-12-01)

### 优化

- **仪表盘页随开关挂起** —— `settings.screen.cluster` 关着时，cluster 页（1280×480）不再持续绘制。新增
  `OffscreenWebView::set_drawn`，把 WebView2 的 `Controller.IsVisible` 关掉：WebView2 不再为它产帧，页面自己的
  `requestAnimationFrame` 也停下；开关打开时再打开。实测同一台机器：关掉时该页 rAF 从 165 帧/秒掉到
  **0 帧/秒**，cabin 页不受影响（165 帧/秒），打开后 cluster 页回到 166 帧/秒。

### 修复

- **3.0.3+5 的全局挂起退回** —— +5 让所有 `show(false)` 的页面（切走的站点、Safari 收起的标签页、以及
  创建时就隐藏的 QQ 音乐页）都停止产帧。QQ 音乐随即完全没声：`[qq music] no stream: result 104003`，随后
  每一把新 vkey 都被 CDN 拒（403），退回"朴素播放"也没有声音。同一次会话里没有任何一首歌进入 playing。
  挂起与凭据失效从一台机器上分不开，所以挂起收窄成调用方显式选择：只有既不上台、也不播放任何东西的页面
  （cluster 页）才挂起，其余页面回到 3.0.3+4 的行为。

## 3.0.3+4 (2026-11-30)

### 修复

- **播视频时车机画面冻住（第三版：跨显卡）** —— 3.0.3+3 换上真开关 `--disable-direct-composition-video-overlays` 后，
  同一位玩家（RTX 4080 + AMD 核显、显示器接 4080）跑完仍是 `0 captured, 0 woke`，而且视频开播前也只有 7 帧/秒
  （页面 159 帧）。那条路的问题是显卡不对：Chromium 的 GPU 进程跟着系统"节能"偏好落在核显上，车机这一页的每一帧
  都要从核显拷到 4080 上合成，1080p 视频一进来这件拷贝直接垮掉，Windows 的抓帧一次都不回调。现在给所有页面加
  `--force-high-performance-gpu`（gpu_switches.cc），让 Chromium 按高性能挑显卡，和宿主合成用同一块。
  单显卡机器上这条等于没写。

## 3.0.3+3 (2026-11-30)

### 修复

- **播视频时车机画面冻住（第二版）** —— 3.0.3+2 把 `DirectCompositionVideoOverlays` 当作 Chromium 的 feature 塞进
  `--disable-features`，玩家跑完日志仍是 `0 captured, 0 woke`：Chromium 没有这个 feature，写了等于没写。现在改用
  真正的命令行开关 `--disable-direct-composition-video-overlays`（ui/gl/gl_switches.cc），视频不再被提升成 DComp
  叠加层，落回页面自己的合成面里。

### 诊断

- 玩家 3.0.3+2 的日志（RTX 4080 + AMD 核显、165 Hz、欧卡 71 帧）：冻结前就已经只有 `6 frames a second sent
  (7 captured, 7 woke)`（页面 152 帧）；视频开播约 6 秒后每次重建只等到 1 帧（`capture: Windows called back 15 ms`），
  随后 66 秒 `0 captured, 0 woke` —— 回调一次都没来，不是帧丢在出口。同一份脚本在开发机（单 NVIDIA）跑不出这个现象。

## 3.0.3+2 (2026-11-30)

### 修复

- **播视频时车机画面冻住（B 站等）** —— 玩家的现场日志：页面自己每秒画 165 帧、视频进度 1:1 在走，Windows
  抓帧那边连续 45 秒 `0 frames a second sent (0 captured …)`，抓帧管线自动重建两次也没恢复一帧。原因是
  Chromium 把视频提升成 DComp 叠加层后，抓的视觉（`CreateFromVisual`）不再产出新帧。现在所有页面（不只是
  B 站那个 profile）都关掉 `DirectCompositionVideoOverlays`，视频帧留在页面自己的合成面里，抓得到。

### 诊断

- `performance` 行新增 `woke`（Windows 抓帧回调的次数）：`N frames a second sent (X captured, Y woke, …)`。
  `captured` 为 0 而 `woke` 在涨 → 有回调但拿不到帧；两者都为 0 → 那一路视觉已经不再被合成，重建也没用。
- 抓帧启动时记一行 `capture: watching a visual of WxH`；首帧到达的毫秒数、从帧池取不到帧的错误各记一次。

## 3.0.3+1 (2026-11-30)

### 修复

- **网页远程的车机画面全黑** —— 车机的共享帧纹理从 Vision Dash 起变成 1280 x 1440（车机在上、仪表在下），
  镜像那边仍按 1280 x 720 整块拷贝，尺寸对不上，`CopyResource` 会直接丢弃，一帧都拷不进 staging，
  `/stream` 也就没有画面。现在改用 `CopySubresourceRegion` 只取车机那 1280 x 720，出帧正常。
  浏览器里那页要重新打开一次：配对 token 每次启动都换，旧 token 的页面会一直停在黑屏。
- **更新之后读不出地图或壁纸** —— 车机页面用的 `https://westplay.maps`、`https://westplay.customize`
  这些虚拟域名，原来是在页面打开之后才注册的。页面先跑起来去取图，那时域名还没有东西，图片就一直坏着，
  地图和壁纸轮流中招（每次装完新版本第一次启动最容易撞上）。现在四个玩家目录（地图、壁纸与图标、音乐封面、
  Safari 标签图）的映射全部提前到打开页面之前。

## 3.0.3 (2026-11-30)

### 新功能

- **Vision Dash 数字仪表** —— 自研的仪表页面，画在仪表那一块上：中间一首歌（封面、歌名、歌手、进度）或
  导航地图，右下角一张带箭头的转向卡，左右两个环、中间的速度与挡位。在车机设置的「显示与性能」里打开，
  只对欧卡里仪表本来就是 1440 x 540（或 1280 x 480、DAF 2021/XD 的 800 x 302）数字窗口的车生效，机械指针的仪表不动。
  支持车型：MAN TGX 2020、Scania S/R 的 Smart Dash（含 Smart Dash Advanced 内饰）、DAF XF/XG 2021、DAF XD、
  DAF XF Electric、Volvo FH 2021 与 FH 2024、Renault T 2024（含英国 mph 仪表）、Iveco S-Way（IC10）；
  客车为 Coaches DLC 的 MAN Lion's Coach 2024 与 Volvo 9700 DD。斯堪尼亚统领的仪表是 1000 x 784 的老式窗口，
  Scania S 2024e 的仪表是 800 x 800，两者都不在支持范围里。
- **仪表里按 I 键在 GPS 与歌曲之间切换** —— 车机的 I 键（`CLUSTER_KEY`）翻一次仪表中部：导航地图与正在
  播放轮流显示，右下角的转向卡始终在。转向数据要路线，路线读不到时中部只显示歌曲。

### 修复

- **QQ 音乐的空间音频在某些场景下失效，而且之后的歌一直没有** —— 车门的车镜音（`cab_sound.js`）会被判成
  「车内静音」，判一次就放弃车镜，后面每首歌都退回普通立体声。两种误判都在这次改掉：读不到音量层级，是
  声场还没建起来，不是歌没响，不再据它判断；静音或音量拖到 0，是玩家自己按的，也不该把车镜丢下。
  现在切到菜单淡出、或者音量 0 换歌，都不再影响后面的歌。
- **车机画面偶发停住不动** —— 车机页面一直在画帧，可 Windows 那边不再把帧送过来，画面就冻在最后一帧上，
  帧率看着掉下去。现在每轮都盯着「页面在画、帧却没来」：3 秒没新帧就重建采集，重建后还不来就退避到 9 秒、
  30 秒、一分钟，等它自己接上；页面本来就不画（比如没开）时不折腾。
- **酷狗音乐 VIP 账号播不了 VIP 歌曲** —— 原来用的是开放的 `kgcloudv2` 密钥，背后没有账号，付费或 VIP 的
  文件一律回「本次请求需要验证」。现在先用登录账号自己的令牌走 `/v5/url`（`trackercdn` 路由），`key` 按
  客端的方式混进 hash、盐、appid、mid 与 userid，整条查询用安卓盐签名；游客或者账号那条路被拒，才退回开放
  密钥，和以前一样。
- **玻璃卡片的字色在浅色外观下不跟着壁纸走** —— 原来按整张卡片的亮度判断，卡上一块高光就能把整张卡判成
  「浅」，于是深壁纸上也照旧用黑字；侧边栏又整条被跳过。现在按中位数判断（哪边占多数），侧边栏改成逐项
  判断——时钟与 5G 一次，底部两个图标按钮各一次；自带图片的卡（封面、地图、照片）不碰，字色仍归它们自己。
  只换字的颜色，玻璃材质不动，通透感保持原样。
- **WestPlay 误报「游戏正在以管理员身份运行」** —— 原来是查游戏进程的令牌是不是 elevated，UAC 关掉、
  跨用户、受保护进程这些都会误判。现在按官方 3.0 的做法改成实测：用 route、导航、天气读取器真正要的那套
  权限（`PROCESS_QUERY_INFORMATION | PROCESS_VM_READ`）去打开游戏进程，打不开才提示，读得到就什么都不说。

## 3.0.2 (2026-11-26)

### 修复

- **QQ 音乐的歌单播到第 31 首就回到第 1 首** —— 列表能完整显示，但播放时只认得前 30 首。
  两个原因：一是应用按 id 向层要歌单时，层的查询写死了 `num=30`；二是应用点歌单里的歌时
  只把 id 交给播放器，让它自己去查。现在应用把自己已经拿到的整张列表直接交给播放器。

## 3.0.1 (2026-11-25)

### 新功能

- **沃尔沃 9700 DD 屏幕适配** —— 感谢 **@BoboCheese74**（[PR #9](https://github.com/LucianLuu/WestPlay-CN-Vision/pull/9)）。
  客运 DLC 的这辆客车，中控屏由 WestPlay 接管：它自己的屏幕脚本
  （`volvo_9700_23_gps.sii`），出厂 1024 x 512 的表面，画面在整个表面里每边留 0.32%。

### 修复

- **网易云 / QQ 音乐加载不出来** —— 一位玩家写了个 `.bat`：杀掉中间层再重启就好。
  这说中了根因 —— 两个中间层是独立进程，会停（被清理工具杀掉、被 Windows 回收内存、
  或者自己出错），而应用从来不知道，只顾着问一个没人听的端口。
  现在应用每 20 秒问它们一次：进程还在、健康接口也应答，才算是活的；不在了就自己重新
  启动。实测手动 kill 之后，网易云 5 秒、QQ 音乐 8 秒回来。
  失败 5 次就停手，免得安装残缺时一直去启动一个注定失败的进程。

- **哔哩哔哩接入空间音频** —— 声音从卡车的扬声器出来，转头不再断（之前整张音频图会被
  重接一次，切断音源）。上游 3.0 给 B 站留的五条命令（扬声器、头部、车外、音调、频谱）
  都写好了，只是从来没连上，接的时候发现断在五个地方，都修了。

- **哔哩哔哩的仪表盘卡片** —— 视频的封面和标题放进「正在播放」，和音乐软件同一张卡片，
  不再是铺满的视频画面（YouTube 的仍是画面）。

- **哔哩哔哩的音量/暂停/切集键** —— 它现在是应用认得的播放器之一：音量键、暂停键、
  长按切集都作用于它，切到它时别的播放器会暂停。

## 3.0.0 (2026-11-24)

### 新功能

- **界面焕新** —— 软件界面换成全新的液态玻璃 UI，更简洁、更流畅：设置向导、账号、地图各页
  重新排布，玻璃面板跟着壁纸取色。
- **哔哩哔哩座舱客户端** —— 感谢 **[@jntm-5686](https://github.com/jntm-5686)**（Westplay-improved-version）。
  不再是「网页套壳」：首页按它自己的左栏 + 标签分栏，播放页换成它的深色栏与底部控件，
  右侧带简介 / 评论，选集能真的换分P，清晰度可选，另外补上直播、我的、消息、动态。
- **中文输入法候选条** —— 感谢 **[@jntm-5686](https://github.com/jntm-5686)**（Westplay-improved-version）。
  候选条按手机输入法的样子重做：左边是正在拼的拼音（按音节分开），右边候选字带数字角标，
  两端翻页键；一页九个候选（数字键 1–9 直接选），字库 720 KB 随程序打包。
- **YTHQ 屏幕适配** —— 感谢 **[@jntm-5686](https://github.com/jntm-5686)**（Westplay-improved-version）。
  装好 YTHQ 平板后自动识别为 WestPlay 屏幕，不再需要手动挑：四组补丁按游戏与车型自动匹配
  （ETS2 / ATS，含福特与 YTHQ 自己的屏幕脚本），平板画面层内缩、倒车影像提层。

### 修复

- **高速行驶时声音断断续续** —— 判断「人在车里还是在车外」原来还看相机离司机的距离，
  而相机位置和卡车位置是隔一帧读的：130 km/h 时距离漂移半米，三秒内穿过阈值两百多次，
  声音就在两套滤波之间来回切。现在只按屏幕画不画来判断（和上游 2.3.0 / 2.4.1 / 3.0 一致）。
- **Edge WebView2 导致软件崩溃** —— 158 版在设置向导旁的车机预览里打开应用会让整页变白
  （`STATUS_BREAKPOINT`）。规避（结束有限动画、切换时关掉预览外框的倒影）上游 3.0 里就有，
  但它只存在于主窗口加载的那份文件里，而主窗口的地址没有 `?demo`，安装函数第一行就返回了 ——
  真正会崩的 iframe 从来没拿到这段代码。现在写进源码（`ui/src/cabin/demo.ts`），并加了
  `verify_158.py` 在构建后校验它在 iframe 会跑的那个 bundle 里。
- **崩溃之后卡在错误页** —— 新增心跳：预览页每秒给主程序报一次「还在」，六秒没有就认为它死了，
  自动重载界面。之前只数进程，而 158 杀的是渲染进程、浏览器进程还活着，所以从来察觉不到。
  顺带修了「关掉登录窗口就自动刷新」—— 进程列表分不清是谁的进程，现在只看心跳。
- **网易云音乐后台播放完不切歌** —— 窗口开合时清理把所有监听器都解了，`onended` 也在内，
  于是歌播完没有任何东西接下一首。现在只解「窗口画图用的」，播放相关的一律留着。
- **QQ 音乐和网易云音乐加载不出内容** —— 两个原因。一是部署少了两个中间层目录
  （`netease-layer/`、`qq-music-layer/`，含各自的 Python 运行时），现在随安装包一起装。
  二是 QQ 音乐的端口判断只测「能不能连上」，而某些程序（主板控制面板之类）会占着一个端口
  却不监听 —— 现在两个都测：连得上、或者绑不上，都算占用，自动换下一个。
- **拼音输入法不能用** —— 启用条件原来要求输入框带 `playerTypes: false`，而车机自己的输入框
  （Apple Music、网易云、QQ 音乐、电台）都没这个字段，于是输入法在那些框里永远不出现。
  另外候选字送不到网页里的输入框：原来走浏览器的 `Input.insertText`，它只落在浏览器自己
  聚焦的框里，而哔哩哔哩那些搜索框是页面自己的组件，浏览器从不认为它们被聚焦 —— 现在改走
  页内消息，由页面自己插字。

### 其他

- **账号页** —— YouTube / Spotify / Apple Music 三个换成哔哩哔哩 / 网易云音乐 / QQ 音乐，
  登录状态改成**实时查询**（各自问自己的客户端或中间层），不再重启就丢。
- **网易云音乐** —— 官方红底音符标志；全屏歌词和歌名改成白字（之前深色字沉在深色背景里）；
  QQ 音乐 VIP 歌曲能播了（换成带文件名的接口，并补上站点原名的 cookie）。
- **帧率** —— 3.0 界面的「帧率」和车的设置页里那个合并成一套。

### 致谢

这一版的 YTHQ 屏幕适配、中文输入法候选条、哔哩哔哩座舱客户端，主要代码都来自
**[@jntm-5686](https://github.com/jntm-5686)** 的
[Westplay-improved-version](https://github.com/jntm-5686/Westplay-improved-version)，
按上游 GPL-3.0-or-later 使用，原样或最小改动并入。谢谢！

## 2.4.1+2 (2026-11-20)

### 新功能

- **网易云音乐重写** —— 感谢 **@BoboCheese74**：不再是一个网页版（`music.163.com` 整页 WebView），
  而是座舱自己的应用 —— 自己的首页、歌单、搜索、歌词页与「正在播放」，和 Apple Music、QQ 音乐
  一致；扫码登录；音量、播放控制、与游戏的联动也都在内。中间是随程序一起打包的本地服务
  （只用 Python 标准库，约 18 MB），账号与请求都在本机完成。
- **仪表盘的「正在播放」** 认得网易云了：歌名、封面、三个按钮，和 QQ 音乐那张卡片一样。
- **Coaches 客运导航** —— 感谢 **@BoboCheese74**（PR #6）：往返任务会把**全部剩余途经站**标出来，
  只高亮到下一站，后续路线用较暗的颜色；停靠完成后自动移走本站、切到下一站。

### 修复

- **应用图标不见了** —— 上一版把图标打包成了浏览器读不了的格式（内嵌图片写成了不合法的
  `data:img/png`），全新安装的玩家首页一片空白只有文字。现在图标能正常显示，并且从 8.1 MB
  压到 0.56 MB（首页要同时画 9 个，原来每次打开都要解码 1.4 MB）。
- **QQ 音乐 VIP 歌曲放不了**（`104003`）—— 中间层要播放地址时没带文件名，站点因此判成没有权限。
  现在改用座舱自己的接口去要，带上文件名，VIP 歌曲正常播放。
- **QQ 音乐退出后重新登录还是自己** —— 退出时逐个删 cookie 会漏掉「记住我」，登录页一开就续上了。
  现在整个站点数据一起清（和 lingbz112 的 WestPlay-CN 一样），清完再开窗口。
- **QQ 音乐的空间音频没了** —— 上一版加的跨域探测在无源页面里对任何站点都答「拒绝」，
  所有歌都被推去普通播放。现在回到 2.4.1 的判定。
- **第三人称看车外声音不变闷** —— 原来靠「屏幕是否被绘制」判断，第三人称时屏幕常被画着。
  现在按相机到座舱的实际距离判断，第三人称、头部探出车窗都会变闷。
- **首页少了「今日为你打造」那一排**（每日30首、百万收藏、歌手漫游、新歌推荐）—— 去掉「每日30首」
  那张卡时把整个货架一起丢了。现在只去那一张，其余保留；首页顺序按 QQ 音乐网页版来。
- **网易云的四个播放松懈**：新建的音频上下文从不唤醒（无声）；点歌只交地址不播放（要手动暂停再播）；
  进度条停在 0:00（音频事件从未订阅）；暂停后切歌没声音（淡出没结束）。

## 2.4.1+1 (2026-11-18)

### 新功能

- **Live Radio（电台应用）** —— 感谢 **@juner122king**（PR #4）：一个独立的电台应用，在宿主的隐藏页里
  跑喜马拉雅电台目录，HLS 直播流，有自己的封面、节目表与「正在播放」页。它取代了原来的蜻蜓 FM：
  蜻蜓 FM 是网页版（`qtfm.cn` 一个整页 WebView），电台是宿主自己的实现，界面与座舱一致 ——
  （owner 2026-11-18 决定：把蜻蜓 FM 直接换成 Live FM）。
- **电台图标重绘** —— 感谢 **@GooseLLL**：Live Radio 的图标原来是一张手写 SVG（476 B，浅色与深色
  还是同一张图），和其余 Apple 风格图标的观感差得远。现在按图标集的规格重绘为 1024×1024、
  浅/深各一版，配色互为反色，与其它图标同一量级。
- **局域网手机遥控（LAN WebUI）** —— 感谢 **@LahantziBade**（PR #3）：可选开启，用手机浏览器
  在同一局域网内控制座舱（点按/滑动），设置里有配对地址与开关，默认关闭。

### 修复

- **「显示屏优先」开关重新生效**：设置 › 屏幕 里的平板优先开关（`tablet_first`）在同步上游 2.4.1 后
  拨了没反应 —— 上游重写 `crates/plugin/src/screens.rs` 时换了判定（谁先画出来谁上），我们原来
  「玩家指定谁优先」的逻辑被覆盖掉了，只剩设置项和桥接字段。现在两条规则合并：开关开（默认）平板优先，
  和 2.4.0 一致；开关关车机优先；大巴里保持上游的新行为（平板接管后大巴自己的屏幕还原成游戏的）。
- **QQ 音乐「载入失败」与 HTTP 429** —— 感谢 **@ManDik-Chan**（PR #5）：
  8080 被 Steam 的 `steamwebhelper` 占着时，原来会误以为中间层已在运行而不启动。现在首选 8787，
  并先确认应答的是不是我们的层（`/openapi.json` 的 `QQMusic API`），不是就顺延到下一个空闲端口，
  日志写明被谁占用。
  429 是中间层自己限流（每地址 60 次/60 秒）：一屏首页要发几十个请求，超了就载入失败。
  现在把回环地址放进 `rate_limit_exempt_ips`，本机请求不再被限流
  （实测：不带豁免 60 次 200 后全是 429；带豁免 120 次全 200）。
- QQ 音乐的空间音频：播放前先探测歌曲地址是否允许跨域，不允许就普通播放（浏览器报
  `MEDIA_ELEMENT_ERROR: Format error` 的那批玩家）；万一仍然失败，自动放弃空间音频、用普通方式
  重播这一首，不再整首歌放不出来。

## 2.4.1 (2026-11-17)
- Liquid Glass, as on iOS 26: the sidebar, the Dashboard's widgets, Apple Music's bar, buttons, mini player and
  menus, the map's buttons and search, the keyboard and the volume pill are glass again, made the way Apple's is.
  Clearer, so what's behind them shows through, softened; at their edge the glass bends what's behind it like a lens,
  and the edge's shine is the light of what's behind it (bright over a bright wallpaper, all but gone over a dark
  one), never a white line. Glass appears and goes by its frost and bend coming in, rather than fading; pressed, it
  lights up under the cursor and gives a little. The sidebar and the widgets stay readable over any wallpaper, in
  either look. In Apple Music, a page blurs softly as it scrolls under the bar and the mini player.
- Reduce Transparency (Settings › Appearance), as on the iPhone: the sidebar and every glass panel turn flat and
  solid, nothing behind them showing through or blurred.
- The music apps fit every screen: Now Playing's cover takes at most about a third of the screen in Apple Music,
  Spotify, YouTube Music and Player, so the song and its controls have room (on the MAN Lion's Coach's screen the
  artist was cut and repeat went off the screen). YouTube Music's Up next, Lyrics and Related open beside the
  controls instead of over them. On the Scania 7", Apple Music's, Spotify's and YouTube Music's bars, headers and
  tiles no longer run over each other.
- In a bus, the WestPlay tablet now shows WestPlay instead of the bus's own screen: fit the tablet in a coach of the
  Coaches DLC or in a bus mod with a WestPlay screen and, once the tablet comes into view, WestPlay moves onto it and
  the bus's screen shows the game's navigation and parking camera again, until you change vehicles. Without a tablet,
  WestPlay stays on the bus's screen. The bus mods with their own WestPlay screen now get the tablet too.
- Oyuncuyusbis' coaches now show WestPlay on their GPS part, as the Setra S 516 HD/2 already did: the Travego 16 SHD's
  tablet, the Setra S 531 DT's GPS and, in the MAN Lion's Coach, the game's portable navigator, each laid out in its
  own screen's shape. Their own dashboard screens show the game's navigation again, and WestPlay no longer copies
  anything of these bus mods.
- The WestPlay tablet now shows WestPlay in the Mercedes-Benz Travego 16 SHD, on TruckersMP too.
- A small game update (a hotfix, as 1.62.3.2 to 1.62.3.3) no longer prepares every map again: only a new release of
  the game (as 1.63) does. Maps already prepared for 1.62 stay as they are.
- A map with PL Rebuilding no longer stops at 98–99% for ever ("stuck at 99%"): it stretches a few of ProMods'
  village houses 130,000 times as long, and looking for bridges over a house 1,744 km long never ended. Only where
  there are bridges is looked at now; every other map comes out the same as before.
- Fixed the maps not being prepared after installing or updating WestPlay: WestPlay could start before the one the
  installer closed was fully gone, and stopped. It now waits for it.
- Fixed the Coaches DLC's coaches showing the game's navigation instead of WestPlay when the DLC was installed after
  WestPlay: WestPlay now sets its mod up again by itself, with the game closed, when a DLC with a WestPlay screen is
  installed or a game update changes one of the screens.
- Fixed WestPlay listing profiles the game doesn't have, with more than one Steam account on the PC: it read every
  account's Steam Cloud profiles, and now reads only the account signed in, as the game does. A map prepared for
  another account's profile is no longer kept.
- Fixed the game crashing on TruckersMP when a car or truck mod installed for single player has a dashboard at the
  same place as one of TruckersMP's own vehicles (a Škoda Superb mod and TruckersMP's Škoda Superb): WestPlay no
  longer copies any mod's dashboard into its mod, only the game's own.
- Fixed YouTube Music turning repeat back off: one press of repeat could go round all three modes to off.
- Fixed an app (Music on the MAN Lion's Coach's screen) pushing the whole screen up as it opened, a blank band below.

## 2.4.0 (2026-11-13)
- The Coaches DLC: WestPlay on the screens of the Scania Touring and the MAN Lion's Coach, shaped to each and drawn
  sharp. The game's parking camera shows over WestPlay, as on the game's own screen, and WestPlay under it takes no
  clicks while it shows. The Volvo 9700 keeps the game's navigation (its real one has no CarPlay); the WestPlay tablet
  in its dashboard shows WestPlay.
- The coaches play through their own speakers, from the moment you get in: the MAN Lion's Coach and the Scania
  Touring (both lengths each) and the Volvo 9700. The driver's pair, or every speaker over the passengers' seats,
  heard from the driver's seat: a choice in the companion (Truck Screen › Coach speakers), greyed out in a truck. In a
  coach it says how many speakers that coach's passengers' set plays at once, which a weak processor can feel.
- The screen's brightness on keys: Alt+4 darker, Alt+5 brighter (with WestPlay's key), shown at the top of the screen
  as the volume is. Both can be changed in the companion's Controls; a key you had already put another keybind on
  stays yours.
- Holding Volume up or Volume down changes the song after one second (it took two).
- The sidebar laid out as CarPlay's: its apps in the very middle of it on every screen, the clock at the top, the truck
  and Home/Dashboard buttons together at the bottom (a gap of most of a button stood between the two). Its buttons are
  larger, about half an app icon as on CarPlay (the tablet's stay as they were). The Scania 7" shows three apps (it
  had two).
- The map's speed limit sign keeps its figures inside its red ring at every Text Size, three-digit limits too (they
  grew with the Text Size and ran through the ring).
- Swiping the Home screen's pages no longer sticks when the mouse is let go at the screen's edge.
- Maps (and the Dashboard's map) move smoothly at 60 frames a second on every display: on displays faster than 60 Hz
  the game was handed as few as 45 new map frames a second (36 at 144 Hz), the map holding still up to 40 ms at a
  time, "moving like steps" whatever the graphics card. The map is now drawn evenly, so each of the 60 frames a second
  the game takes is a new one.
- Through every toll plaza and border crossing the route runs through the booth or gate the game's route drives
  through, wherever it stands: on many it ran straight through between the booths (south of Innsbruck), and where
  a booth or gate stood off the plaza's middle, beside it. On ETS2's map the line now passes through the booth on
  all 449 ways through toll plazas (252 before) and the gate on all 181 through border crossings (95 before).
- The game no longer crashes a while after it starts when the Steam overlay's code is in it (even switched off in Steam)
  and something makes another swap chain, as Trucky's app does as it connects: where the overlay had hooked the
  game's picture before WestPlay, the two called each other round until the game's stack ran out. WestPlay now leaves
  the overlay nothing to hook again.
- WestPlay starts its cab's browser again if it doesn't start the first time (up to three tries), instead of stopping
  with "WestPlay engine stopped: … the timeout period expired". When it does stop, app.log now says why.
- Every map is prepared again once with this update.
- A map with a map mod made of older models (Oyuncuyusbis map) no longer fails to prepare: an older model's parts
  were read as the game's current ones, and the build asked for 13 GB at once. Models in the game's three older
  formats are now read as they are, so their buildings, stations and roads are on the map too (on the Oyuncuyusbis
  map, 702 of its 4,523 models).
- Map mods whose definitions are written scrambled, encrypted or binary (as the game reads them) are read: their
  roads' looks, junctions and water were left out without a word. Whatever still can't be read is named in app.log.
- A map mod with damaged map files is left out and named, instead of the whole map failing to prepare or the
  preparation sitting still (a zip cut short, damaged sectors, junctions or models, a road of impossible length,
  ground placed nowhere; where a mod's sector doesn't fit the game's own, that mod is left out). A damaged or
  protected archive can no longer make a preparation ask for gigabytes at once ("memory allocation of … bytes
  failed").
- A map whose parts lie far apart (map mods across the world's oceans, or a DLC far from the rest: one player's
  spans 1,561 x 1,389 km) no longer needs tens of gigabytes of memory, or hundreds of thousands of files of open
  sea on disk, and its sea comes out right. Small lakes and islands far from the map's middle are drawn the right
  way (a lake could come out as land, an island as a hole).
- Prepare Maps Faster no longer runs out of memory on PCs where other programs use a good part of it (a laptop of
  16 GB failed with "memory allocation ... failed"): it now counts everything the PC uses. Preparing a map also
  takes less memory and less time on its own.
- Starting the game while a map is being prepared stops the preparation, and the companion says so: it went on
  under the game, taking the PC's memory and processor from it. It starts again from the beginning once the game
  is closed.
- The map bar moves the whole way through, at the pace the work really goes ("stuck at 92%" for minutes), and gives
  each map an equal share however many profiles play it.
- A map that fails ends with what went wrong, and the next profile's map is prepared: it could sit still at a
  percentage for ever. A failed map says the fault itself, not "a scoped thread panicked", and one that couldn't
  get the memory it needed says how much it asked for.
- A preparation that's stopped or fails no longer leaves gigabytes of unfinished files behind.
- Maps prepared by an older WestPlay are prepared again when the map builder changes: a map prepared by 2.2.0 that
  left no mod out was taken as up to date, so ATS's start at San Francisco (2.2.1) never reached it.

## 2.3.0 (2026-11-11)
- Safari: the web in the cab, in iPad Safari's look (iPadOS 26). Tabs in a tab bar of their own, or Compact, in the
  toolbar (Settings › Safari › Tabs); the bars take the colour of the page's top as it changes; the tab overview,
  History, the Start Page with your most visited sites, and the page menu's text size. What you type is a website or
  a search with the search engine you pick (Google, Yahoo, Bing, DuckDuckGo or Ecosia). Every website opens as its
  mobile site, laid out at Safari's width, and follows WestPlay's light and dark appearance. Sites keep you signed in
  (Google as YouTube and YouTube Music are), your open tabs and history are there next time, and Clear History clears
  the last hour, today, today and yesterday or all of it. Drag a page to scroll it as a finger does; a website's
  drop-down list opens in Safari's own menu; the cab's keyboard and your own type into a site's fields. A page's
  sound plays through the truck's speakers and pauses with the game, as the music apps do. Cloudflare's and other
  sites' "are you human" checks pass. No downloads, and nothing a page asks for (camera, location, notifications).
- Brightness, in Settings › Appearance: a slider between a small and a large sun, as iOS's. It turns down the light
  the screen gives off, the whole screen together (a video playing and the cursor too), not a dark layer over it.
- Through a toll plaza the route runs where the game sends a truck: through the trucks' booth, often off to the
  right, not straight through the cars' booths. Each plaza says which booths trucks may use, per direction, so some
  routes still go straight through. A weigh station's scale is passed by where there's another way (the plazas at
  Edirne and Istanbul): it calls a truck in only now and then, and you then drive off the route into it.
- Home has two rows of apps at most, as CarPlay's, the rest on the next page (the Scania Smart Dash had three). Its
  pages always move on to the page a drag settles on, from wherever it's let go: let go part of the way, they jumped.
- The sidebar's Dashboard button is CarPlay's: one rounded square, as large as the Home button's app grid. The
  sidebar's fourth app (on screens with room for it) is Calendar, Weather, Settings or Safari, whichever you used
  last.
- The tablet: no truck button (it's no truck's screen, so there was no way back), its sidebar's app icons a quarter
  larger and its Home button twice the size (they were smaller than a finger), and its screen less bright by day
  (it was far too bright).
- The cursor goes dark over anything light and light over anything dark, from what's on the screen under it: a web
  page, a video, a picture, the truck's own screen (it went by what the app said, and was often wrong).
- The keyboard's corners follow the screen's, and it rises over what's on the screen and slides away smoothly:
  nothing moves or changes size for it (a field low on the page scrolls up into sight). Typing on your own keyboard
  no longer pops each letter up over its key.
- A video playing on the Dashboard goes with its card as the map grows over the widgets (its picture stayed over
  the map), and shows again once the card is back.
- A map that fails to prepare says why: the companion showed only Rust's "note: run with `RUST_BACKTRACE=1`…" line,
  never the reason above it.
- WestPlay works with OptiScaler, Snowy Moon's TAA/DLSS and lighting mods, RivaTuner, the Steam overlay and other
  tools that wrap or hook the game's picture: the game crashed on its first frame with OptiScaler, and with Snowy
  Moon's mods or RivaTuner the truck's screen stayed black. WestPlay finds what to hook with a small program of its
  own outside the game (westplay-probe.exe, beside the plugin), hooks in front of those tools without changing any of
  their code, and hooks again should another tool write over its hook (RivaTuner's overlay still shows).
- An American Truck Simulator folder with ETS2's program copied into it is taken for ATS: setup didn't show it, and
  chosen by hand it was set up as ETS2.
- When WestPlay's engine starts again (the cab moved to another graphics card), what the one before ran stops with
  it: the same map was prepared twice at once, and the game's weather and route read twice.
- When the game crashes, plugin.log says which error ended it and the calls that led to it, and whose code each of
  WestPlay's hooks went into: a crash with an upscaler or another tool in the game can now be found from the log.

## 2.2.2 (2026-11-06)
- Prepare Maps Faster, for strong PCs: a switch on the companion's Map page, and a step of its own before WestPlay
  is installed, off unless you turn it on (and tick that you've read what it does). It prepares the maps with every
  thread of the processor and up to four fifths of the memory, in a map builder of its own with a faster way of
  taking memory: ETS2's map in about two minutes on a 16-core PC, where it took over five.
- Each map is prepared in a process of its own: a map that fails to prepare no longer takes WestPlay down with it.
- No map stops preparing for the memory it takes any more: a very large map mod (or several) stopped at three
  fifths of the PC's memory (19.2 GB with 32 GB) and was left out.
- Prepare Maps Again asks which maps to prepare: all of them, or the ones you pick.
- Preparing a map is faster on every PC, and takes less memory at the most: the buildings are placed on every
  thread, and a junction shaped the same as one already worked out isn't worked out again.
- Tablet: the music is no longer muffled when you look away from the tablet in the newer American trucks'
  interiors (the Volvo VNL 2025's, the Kenworth T680 2022's, the Freightliner Cascadia 2024's), nor when a mod
  changing a truck's dashboard is installed but active in none of your profiles.
- The Dashboard's map grows and shrinks smoothly: it moved at a stutter, the map drawn again at a new size each
  step of the way.
- When WestPlay or the game's plugin crashes, its log says what happened and where, and app.log keeps the run
  before as app.old.log and starts with WestPlay's version; setting WestPlay up writes each of its steps there:
  a crash on a player's PC can now be found from their logs.

## 2.2.1 (2026-11-05)
- Preparing a map takes less than half the memory it did, the same map coming out (ETS2's about 5.5 GB at the most
  where it was 12, ATS's under 3 where it was over 7): the roads' and junctions' shapes were kept three times over
  while it was drawn, the parts in the air copied once more for each piece of the map, and the densest pieces (the
  cities) all drawn at once. It takes a little longer.
- With no truck to follow (the companion's screen, the cab before you drive), ATS's map starts at San Francisco: it
  started in the middle of the states you own, which can be empty desert, and the companion's screen showed nothing.
  Every map is prepared again once after the update.
- Adding an icon set or wallpapers in the companion reads only the files it takes, and none past its size limit: a
  folder or a .zip with other big files in it (a video, a zip that unpacks to gigabytes) made WestPlay read them all
  into memory first (reported by kocaemre).

## 2.2.0 (2026-11-04)
- WestPlay comes to American Truck Simulator, next to Euro Truck Simulator 2: one WestPlay for both. The companion
  finds both games and sets WestPlay up in each in one go; its setup, map and update steps show each game. In ATS,
  WestPlay is on the tablet in every truck; the trucks whose real counterparts have CarPlay get WestPlay on their own
  screens later. ATS's map has only the states you own, its landmarks (the Strip's casinos, the Golden Gate, St
  Louis's arch, the downtowns), and zoomed out it goes on into the game's own picture of North America. Go, Add
  Stop and alternative routes work on ATS 1.62, and WestPlay finds the game's GPS in the game's own code, so an
  update that moves it doesn't break them.
- New on Home: Player, for the songs you put in the game's own music folder (Documents › Euro Truck Simulator 2 ›
  music, or American Truck Simulator's): all of them in one list, Play and Shuffle, Now Playing with shuffle,
  repeat and a volume bar, played through the truck's speakers as the other music apps are. A song without tags
  shows its file's name, and songs added to the folder show up as you add them. Player takes the sidebar's music
  place when you use it, shows on the Dashboard's Now Playing, and pauses with the game and when another app plays.
- WestPlay speaks your language on the truck's screen: the cab is in all 43 of the game's languages, not only
  English and Turkish, each saying things the way its players do, with the game's own words for the truck and its
  places. YouTube and YouTube Music answer in it too, and Apple Music names its Library's sorts in it. You can
  choose WestPlay's language in the companion (Setup › Language), over the game's own; place names on the map stay
  in the game's language. The companion's translations are written anew in every language.
- The on-screen keyboard has each language's own letters, laid out as on the iPhone: German's QWERTZ, French's
  AZERTY, the Nordic, Baltic and Central European letters, Greek, Cyrillic and Georgian. Korean's letters join into
  syllables as you type, and Japanese is typed in romaji that turns into kana. The globe key switches to English and
  back. Chinese and Vietnamese type Latin letters for now.
- Speeds and distances follow your profile's units (Options › Regional settings): with miles, the speed, the speed
  limit, the trip, turn-by-turn and search show mph, miles and feet.
- CarPlay's screen has its black rounded corners, as in a real car, round the sidebar at the same gap all the way, on
  every truck's screen. The Dashboard's widgets and map, the apps' windows and the keyboard round their corners as
  the sidebar does, the margin round CarPlay is smaller and the same on every screen, and the apps keep their buttons
  clear of the corners. The cursor goes under the corners, never over them.
- WestPlay fits each truck's screen as it really is, laid out to its shape instead of stretched onto it: it was drawn
  8% too narrow on the Scania Smart Dash, and a little out of shape on the Smart Dash Advanced, Volvo FH, Iveco S-Way
  and the tablet. Nothing is cut off at the screen's edges any more on the DAF, Iveco, Renault T and Volvo FH, and
  the bottom of the screen is no longer smeared. The coaches' screens are shown in their exact shape too.
- The sidebar works as CarPlay's: one app of each kind, the one you used last: Maps, then your music app, then
  Phone or Messages, and the Calendar where the screen has room.
- New on Home: Calendar, in Apple's look, its icon showing the day; and Phone and Messages, which aren't ready yet
  and say so.
- Driving at 30 km/h or more without touching the screen for 30 seconds, the Dashboard's map grows to fill it, the
  widgets sliding away; touch the screen or slow down and they come back. It can be turned off in Settings ›
  Dashboard.
- Hold Volume up for two seconds to skip to the next song, Volume down to go back. A short press still changes the
  volume.
- WestPlay's keys (Alt+1, Alt+2, Alt+3 or your own) are kept from the game from the moment you press them until you
  let go, also where the game reads the keyboard through DirectInput: there, Alt+1 and Alt+2 also switched the
  game's camera out of the cab.
- A new map, drawn from the game's own roads and junctions: intersections and bridges stand at their real heights,
  flyovers and interchange ramps rising over the roads under them and bridges over the sea and wide rivers as high
  as they are in the game, the route, your truck and the destination flag going up with them. The 3D buildings have
  their real shapes (pitched roofs, towers, domes, a stadium's bowl), from the game's own models. The companion's
  Map page has switches for the 3D roads and the 3D buildings; with the buildings off they lie flat in their shapes.
  The map is prepared again once, and takes more room.
- The map keeps its roads and yards as you zoom out, the streets the game leaves off its own map included, with a
  no-entry sign at their entrance. A filling station shows its road and forecourt, a tunnel stays a tunnel through
  its junctions, and the grass round junctions no longer shows as road.
- The route line runs on your side of the road: on any road without a wide central reservation it ran down the
  middle, and took your truck's mark there with it.
- Maps' search opens without the keyboard, its panel reaching down the map; the keyboard comes up when you press the
  search field, and the panel stops just above it on every screen. Find nearby's labels keep long words whole on
  small screens.
- On TruckersMP, WestPlay finds the server you're really on: it took most players to be on Simulation 1, its other
  players and traffic with it. On TruckersMP's ProMods servers the map is ProMods', kept beside the other servers'
  map. The TruckersMP map is no longer prepared again every time you quit the game.
- WestPlay shows on Oyuncuyusbis' coaches' screens again: their new versions scramble their files, which WestPlay
  couldn't read.
- The game could crash as it started, while WestPlay set itself up in it: WestPlay read a graphics object it had
  just let go of.
- Preparing a map takes half of your processor, never all of it, and the companion holds still behind the game on
  every PC, taking no processor time from it.
- The setup's last screen has its third step again: hitting the road, after starting the game and getting in the
  truck.
- The companion's YouTube and Discord buttons have Patreon beside them.

## 2.1.4 (2026-10-28)
- The cursor on WestPlay's screen stays where you left it when you let go of the interaction key, and fades away
  five seconds after you last moved it, as it does when you stop moving it: it went the moment you let go.
- The tablet stays blank in a truck whose own screen shows WestPlay (a Scania S with the tablet fitted): with both
  showing, WestPlay was laid out for one screen and then the other on every frame, and slowed down until it froze.
- YouTube Music plays songs YouTube shows a warning before ("this video may contain disturbing images"), as
  YouTube already does: the song stood still at its start behind the warning, which had no one to press continue.
- YouTube Music gets past YouTube's "Before you continue" cookie page in the EU, the UK and Switzerland: it could
  stay on it, nothing loading. WestPlay answers it as Reject all does, in YouTube too.
- Over a light album cover, Now Playing's words go dark, in Apple Music and in the Dashboard's widget, the
  sidebar's too: they stayed white on the light colours.
- The cab's sidebar is almost a pill again, its corners round, with more room at its top and bottom so the clock
  stays clear of its round ends: 2.1.3 left it nearly square.
- Music keeps playing while the game shows, with another window in front of it or not: with Lossless Scaling
  (its window is in front of the game it scales) YouTube, YouTube Music, Spotify and Apple Music paused as if
  you had tabbed out. It pauses as the game is minimised, and with the game's menu, as before. WestPlay's
  keybinds (volume, play/pause) work there too: they went dead with another window in front.
- With the camera outside the truck, music no longer plays for a moment as if you were in the cab while you
  go between the game's menus: WestPlay took the cab, drawn again behind a menu, for the menu gone and the
  camera back inside. The music now waits for the game to run again.
- With the game run as administrator, WestPlay says so: the companion's Truck Screen page, and Maps when you
  start a route ("The game didn't answer" before). WestPlay can't see the game's route, guidance or weather then;
  start the game normally, not as administrator.

## 2.1.3 (2026-10-27)
- The WestPlay tablet has a new look: a slim aluminium tablet with a black glass front, at a real tablet's size
  (24.8 x 17.9 cm), WestPlay laid out in the shape of its screen. The tablet's model is Art_bor's (Sketchfab,
  CC BY 4.0).
- Hanging, the tablet is held by a clamp over its top edge, on a short, sturdy arm: the long thin bar it hung
  from is gone.
- On the tablet, WestPlay uses more of the screen: the margin round it is smaller, as the tablet shows all of
  WestPlay's picture.
- Every panel's corners are rounded the same, as the Dashboard's widgets are: the sidebar, the map, the apps'
  windows and the keyboard each had their own.
- The truck's screen no longer freezes on its last picture after the game runs again from its menu: in some
  players' games, WestPlay stopped seeing the screen being drawn and left it as it was until the next pause.
- YouTube's videos fill the player: a video could play small in its top left corner, most often the next one
  after the first.
- Maps takes less of your graphics card and processor, most of all in towns with their 3D buildings: it was
  drawn as often as your monitor refreshes (144 times a second or more on some), though the game shows at most 60
  of WestPlay's frames. It's drawn at most 60 times a second now.
- In a truck with the tablet, the companion says WestPlay is on the truck's screen: it kept saying it was waiting
  for the cab, and its switch for WestPlay's screen stayed greyed out.
- The companion's window holds still while it isn't in front: its floating screen kept drawing behind the game,
  taking up to two processor threads the game could use. It goes on the moment you click it.
- The cursor on WestPlay's screen follows the mouse at once: it was drawn by the screen itself and showed three or
  four frames late, more at a low frame rate. WestPlay now draws it straight into the frame the game shows, the
  same dot as before, in a few milliseconds.
- WestPlay's log says more when its screen is slow: every 10 seconds instead of every minute, the screen's own
  frame rate beside the frames Windows delivers, the companion window's share of the processor, and the game's
  window (fullscreen, borderless or a window, and when it's in the background).
- The companion says when YMN One, another CarPlay mod, is installed in the game: it takes over the truck's GPS
  screen, so WestPlay can't show there, and the screen turns pink while YMN One isn't running. It says which file
  to delete.
- YouTube videos no longer stop playing altogether with "This content isn't available, try again later": the way
  WestPlay asks for a video without the ad's wait sometimes got that answer, and was kept for every video after it.
  That way is now dropped for the video asked again YouTube's own way, so it plays.
- YouTube and YouTube Music work in the EU, the UK and Switzerland: YouTube's "Before you continue to YouTube"
  cookie page stood in for them, with no one to answer it. WestPlay answers it for you as Reject all does.
- YouTube plays videos it shows a warning before ("this video may contain disturbing images"), such as some songs'
  videos: WestPlay's player stayed on the warning, which had no one to press continue.
- Spotify shows all your Liked Songs, and every song of a long playlist or album: the list stopped at the first
  50 (Liked Songs and albums) or 100 (playlists). The rest now load as you scroll down, as in Spotify.

## 2.1.2 (2026-10-26)
- On TruckersMP, your own truck no longer shows on the map as another player's dot following you.

## 2.1.1 (2026-10-26)
- Setup no longer says WebView2 isn't working on PCs where it is: 2.1.0's check looked in the wrong place in the
  registry, so it stopped every install and update.

## 2.1.0 (2026-10-26)
- WestPlay's plugin loads in the game on PCs without Microsoft's Visual C++ Redistributable: the game said
  "unable to load" (0000007E) in its game.log, and there was no WestPlay on the truck's screen while the app ran.
- Spotify pauses with the game and plays on as you come back, fading in, every time: leaving the game and
  coming back quickly could leave the music stopped, and a song could start late.
- Pausing with an outside camera no longer plays the music clear for a moment, as if from inside the cab: it
  stays muffled as it fades out.
- Text Size has two smaller steps, and Home's app names and Settings' titles follow it; the sidebar keeps its
  size, as in CarPlay.
- When a YouTube video doesn't start within 20 seconds, the log says why, as YouTube's page tells it: whether YouTube
  lets it play, its error, and what the video player has received. For players whose videos never start.
- The companion says when your truck isn't one WestPlay shows in ("This truck isn't supported"), instead of
  waiting for the cab, and that fitting the WestPlay tablet brings WestPlay into any truck.
- Setup checks that Microsoft Edge WebView2 Runtime works on your PC before installing: without it WestPlay
  couldn't start at all (it closed at once, showing nothing). Setup now says so, offers Microsoft's page to
  install it from, and stops.
- WestPlay in any truck: the WestPlay tablet, which you fit in the truck shop (Accessories: Hanging Items, or as
  a dashboard set), shows WestPlay in trucks with no screen of its own, the truck's own screen keeping the game's
  navigation. Hanging, it's on a short bar from the top of the dashboard, upright and level in every truck; on a
  dashboard set, it faces you. It also stands on the toy spots of a dashboard set you've fitted, such as a table's. As with the trucks' own screens, the music sounds from outside the cab as it would through its
  walls. It's in every truck with hanging items, mod trucks too: a truck mod you install later gets it the
  next time you start the game. The tablet's model is Kedi739's, used with his permission.
- Maps are prepared again for players with certain mods: a small packed file in a mod could stop WestPlay from
  preparing any map at all, leaving the setup's map step waiting for ever and Prepare Maps Again gone. A map
  that can't be made now fails on its own, with a reason, and the other profiles' maps are still made.
- YouTube Music starts at the volume you last set, instead of at full volume every time.
- Spotify no longer plays in silence once its volume is down to nothing: the volume bar disappeared at 0 (and
  with it the button to unmute), and the volume you last set was never given back, so a song seemed to play
  with no sound. The bar now stays, at 0, and Spotify is set back to your volume when it starts.
- More map mods show on the map: ones made with an older map editor (such as Sud de France and Bourges
  Updated), and ones protected in a way WestPlay couldn't read (such as Crni Kal). WestPlay had left them out
  of your map; a map that left a mod out is prepared again by itself, others are kept as they are.
- WestPlay's log (app.log) is always kept now. Where Windows' ransomware protection (Controlled folder access)
  or an antivirus keeps WestPlay out of Documents, there was no log at all; it's now kept in WestPlay's own
  folder, saying why, and About shows where it is. Starting WestPlay again while it was running also emptied
  the log; it no longer does.
- WestPlay on the screens of Oyuncuyusbis' coaches: the Mercedes-Benz Travego 16 SHD, the MAN Lion's Coach and the
  Setra S 531 DT on each one's own dashboard screen, and the Setra S 516 HD/2 on its tablet (its "Gps" part, fitted
  in the truck shop), each shaped to its screen and drawn sharp. Install the coach's mod and WestPlay sets its
  screen up by itself.
- Music plays from the speakers of JuseeTV's Scania PGR, as fitted in the truck shop: its door speakers, the
  A-pillars' tweeters, the top console's centre speaker (or Dark Diamond's pair), and the rear walls with
  speakers (JS Customs, V8 Power, Dark Diamond, Lights + speakers). A rear wall's biggest units play the bass;
  its smaller ones, where it has them, a quiet fill a moment after the front, so the music stays in front of
  you and the cab sounds bigger. Parts you change count once the game saves.
- The Renault T's speakers as each interior has them: the two speakers on the back wall over the bed in every
  T, the A-pillars' tweeters, and the door speakers only in the 2024 interiors. In the older interiors the music
  comes from the back wall, as in the truck. The low sleeper's speakers are now where its cab has them, no longer
  a high sleeper's, and right-hand-drive Ts have them mirrored. A truck you've just bought or changed counts once
  the game saves.
- The MAN TGX (2020)'s speakers: a woofer low in each door, a smaller unit above it for the voices, and a tweeter
  on each A-pillar, in every cab (GM, GN, GX), right-hand drive too.
- WestPlay on the screens of the DAF XF Electric and XD (the XF's screen, with its DAF strip) and the Scania S
  BEV (the S's 7" screen, drawn sharp as the S's is).
- The DAF XD's speakers: the XF and XG's, where its cab has them. The XF Electric has the XF's, and the Scania S
  BEV the S's, and the Renault E-Tech T the T 2024's.
- The Mercedes-Benz Actros (2014)'s speakers: a woofer low in each door, a unit high over each door for the voices,
  and a tweeter on each A-pillar, in every cab. The Actros (2009)'s: a woofer low in each door and a unit at each
  front corner of the overhead shelf. The Scania R (2009) and Streamline's: a woofer in each door, a tweeter in
  each A-pillar. The Volvo FH16 (2012) has the FH's, and the FH16 (2009) a speaker in each door. The DAF XF (105)'s
  as each cab has them: A-pillar tweeters, and two pairs on the overhead shelf in the Super Space Cab or one
  overhead speaker in the Space Cab and Space Cab Plus. The DAF XF Euro 6's: door woofers and A-pillar tweeters, with
  two pairs on the overhead shelf in the Super Space Cab or one overhead speaker in the other cabs. The MAN TGX's:
  door woofers, and in the XXL two small speakers high in each side wall. The MAN TGX Euro 6's: door woofers, and in
  the XL a small speaker in each roof corner. The Renault Magnum's: a speaker in each roof corner, and tweeters under
  the overhead console. The Renault Premium's: a speaker high in each side of the roof, as each roof has it.
  The Iveco Stralis's: a speaker in each end of the overhead console, and in the high roofs a small one high on the
  passenger's side; the Iveco Hi-Way's: the console's two, and one high on each side.

## 2.0.3 (2026-10-23)
- Spotify plays on when you come back to the game: leaving it and coming back could leave Spotify playing in
  silence, or quieter each time, its volume stuck part way through the fade.

## 2.0.2 (2026-10-23)
- WestPlay works on older versions of the game too, such as 1.58: 2.0.1 found what it needs in every version
  but there, where the game is built a little differently.
- The Companion's Map page shows its maps and its Prepare Maps Again button while WestPlay removes an old map
  no profile plays any more: removing a big one takes minutes, and until it was done the page had nothing to
  show and the button was gone.

## 2.0.1 (2026-10-23)
- WestPlay works on other versions of the game, not only the current Steam one: it now finds what it needs in
  the game itself, whatever its version. The VR version and older versions such as 1.60 included, and it should
  keep working through game updates.

## 2.0.0 (2026-10-22)
- TruckersMP: WestPlay works there, its screens brought into the game by its plugin as in single player.
  Maps uses TruckersMP's own map (its HQ and event cities), prepared as soon as TruckersMP is found.
- TruckersMP: the other players show on the map, live around you and further out every few seconds, and
  traffic on your route shows on the blue line in yellow and red where trucks are bunched up, as you choose
  a route and as you drive.
- Maps at night in Apple Maps' own dark colours: slate-blue ground, lighter buildings, deep blue water, teal
  parks, and roads as light lines further out and dark bands closer in.
- Maps by day in Apple Maps' own light colours: cream ground, white streets, grey motorways, sky-blue water;
  the 3D buildings in the colour of the flat ones, their walls softly shaded rather than near black.
- Maps shows the buildings in 3D as you drive, in their own shapes and heights from the game's models (a
  tower's pod, a roof over the pumps) and in the colour of the flat ones, as Apple Maps does. A filling
  station's or a border crossing's roof is left out while you're under it. Every map is prepared again once.
- Filling stations, garages, services, hotels, recruitment agencies and company depots stand in 3D too, their
  own buildings from the game's models, rather than lying flat.
- Warehouses and malls the game builds from walls stand as whole buildings, and the details on their roofs no
  longer stand in rows on the ground.
- Filling stations on Maps: no more white blobs where a station stands beside the road, and the roads through
  stations on the road join on at their own width instead of stopping short.
- One-way service roads in the Balkans join their forks and stations smoothly on Maps, without a step at each join.
- Tunnels on Maps: roads through tunnels are drawn as a faint band, as Apple Maps draws them.
- Text Size in Settings › Appearance, as on iPhone: seven steps from smaller to larger, for the text in every
  app and the names on the map, the icons and artwork as they are.
- An equalizer in Settings › Sound, as on iPhone: Recommended or Custom, Low, Mid and High dragged up or down
  (up to 6 dB each way) for every player and every truck, with the song playing and its waveform moving under
  the curve as you set it.
- The Volvo FH's own speakers: music plays from the woofers low in its doors, with the bass from the panels on
  its back wall.
- With head tracking, the truck's speakers no longer crackle as the tracker's small wobbles turn the sound:
  it follows your head only as it really moves.
- A truck mod is no longer taken for a map mod, so it doesn't get a map of its own prepared for nothing.
- The Companion's Map page shows one progress number in its bar and its sidebar, never running ahead of the
  map being prepared.
- WestPlay removes the maps no profile plays any more (a profile deleted, its map mods changed), freeing their
  space.
- Handing a route to the game's GPS: WestPlay's hidden waypoints go only on real road pieces, never on a
  junction or a border crossing's lanes, and at border crossings and toll plazas the game picks the lane trucks
  use. Before, the screen could flash several times and the game end up on its own way.
- Maps offers routes again where it found none, such as on a toll plaza's approach.
- Routes never go along roads no vehicle may drive.
- With the game's Time zones option on (Only time or Full info), the clock shows the time where you are, as
  the game's clock does: it was an hour early in Finland, the Baltics, Romania, Bulgaria, Greece and Turkey,
  and an hour late in the UK and Portugal. With it off, the clock stays the game's time. Every map is prepared
  again once.
- Pausing the game (its menu, its map) gives the mouse back to the game, also with "Press once instead of
  holding" on: the menu couldn't be used. Back in the game, press WestPlay's key again to use the screen.
- A stop you add goes where it fits along the way, as the game's own map puts one: from A to F, adding D and
  then B gives A, B, D, F. Without a job, a stop no longer becomes the end of the route.
- With stops on the route, the arrival pill shows the time to the next stop beside the time to the end
  ("30 min | 3 h 5 min"); once you reach it, the time to the one after.
- Closing the game's menu, the music comes back as the game's picture does, not 1.5 seconds later when the
  truck moves on.
- "Press once instead of holding" works: once on, pressing WestPlay's key again didn't turn it off.
- Apple Music's lyrics no longer pile up: each song's words stayed on the screen under the next song's. Spotify's
  home no longer risks showing a shelf twice or leaving one out when several share a title.
- Apple Music's synced lyrics follow every song: on songs whose times Apple writes in seconds, the last line had
  always shown as the one sung.
- Back in the game, the music fades in as it starts playing again, instead of staying silent for two seconds
  first (Spotify, Apple Music and YouTube Music).
- Apple Music's lyrics follow the song again, and a song from your Library no longer shows "couldn't load" over
  its own lyrics part way through.
- In Maps, pressing Go no longer makes the search panel jump from side to side while the game takes the route.
- Desktop icons can be clicked again while WestPlay runs: an invisible window of its truck screen covered the top
  left of the main screen and took the clicks there.
- WestPlay in the Volvo FH (2021 and 2024, their DLCs): the real FH has CarPlay with its INFOHIGH package.
- On the Scania S and R's 7" screen, WestPlay shows whole and sharp: its bottom was cut off, everything was
  drawn too tall, and the game drew the screen at a quarter of its resolution. Its sidebar shows two recent
  apps; the Dashboard's arrival time goes to the top of its map, clear of the speed and zoom buttons, and its
  next turn fits its column; Spotify's shortcuts show two across, with their names whole.
- A search box's hint too long for it shows its start, not its end. In Spotify, nothing shows under the player
  bar at the foot.
- The Dashboard's map has zoom buttons, as Maps does. They fade away after 15 seconds without using the map,
  and come back as you point at it.
- Keybinds: the music's volume up and down (5% a press) and play/pause, from the game. By default, hold
  WestPlay's key and press 1 (volume down), 2 (play/pause) or 3 (volume up); any of them can be any key, alone or with WestPlay's key, in the
  Companion's Controls. The volume shows at the top of the screen as it changes, as CarPlay shows it. A key
  bound to WestPlay no longer does anything in the game while it's WestPlay's.
- WestPlay's key can be any key now, not only the four offered, and it can be pressed once to use the screen
  and again to stop, instead of held (Controls, "Press once instead of holding").
- Leaving the game (its pause menu, the map, another window), the music fades out over half a second instead
  of cutting off, and fades back in as you return. Pausing it yourself still stops it at once.
- Spotify starts at the volume you last set, instead of its own every time (YouTube, YouTube Music and Apple
  Music already did).
- After switching from a truck WestPlay supports to one it doesn't, holding WestPlay's key no longer takes
  the mouse from the game.
- Maps shows the rest areas made without a rest area's own building block, where the game offers sleep by the
  road: over a thousand more on the base map, about 1,800 more with ProMods, as the game's own map shows them.
  Every map is prepared again once.
- WestPlay finds your game's folder when the game is started with `-homedir` in its Steam launch options, so
  it reads your own profiles and their mods (ProMods and others) instead of an old folder in Documents.
- In Light mode, the other routes Go offers are drawn pale, as Apple's are, instead of staying dark.
- Maps has a compass right over its zoom buttons, as CarPlay's Maps does: its red mark and N turn with the
  map, always pointing north. Tap it and the map turns north up, seen from above, still following your
  truck; the arrow then brings the view from behind the truck back.
- At toll plazas, the route on the map goes through a booth trucks may use, as the game's GPS sends you (often
  the right-hand ones), instead of straight through a booth for cars only.
- One player at a time, as on a phone: starting music or a video in Apple Music, Spotify, YouTube Music or
  YouTube pauses whichever of them was playing, instead of both playing over each other.
- When WestPlay offers an update, each change in its notes shows whole, instead of being cut off after its
  first line.
- A wallpaper of your own that's a single picture works in Light and Dark mode alike. It had kept the screen
  (and its icons) in one look, dark or light by the picture's brightness, with no way to switch.
- A map mod WestPlay can't read no longer stops a profile's map: the map is made without it, and the Map page
  names it on the profile. Mods whose archives give wrong sizes for their files (a trick of protected mods,
  which the game reads anyway) are read in full.
- On a route, Maps' search and Find nearby offer only places along the rest of the route, nearest along it
  first, with how far along the route each is and what stopping there adds ("+5 min"): no more stops
  behind you. Adding one says what it added, in the game's own distance and time.
- Go offers the routes to a place first, as Apple Maps does: the fastest, the shortest, one on small roads or
  another way, each with its time and distance, drawn on the map. The one you pick is handed to the game's
  GPS, which follows it, held to it by as few waypoints as it needs (up to nine, in the middle of roads); if
  it won't follow, it takes its own way, with none of them left behind. Every map is prepared again once, for
  its routes. The routes show whole, beside the card; a route can be picked on the map too, by tapping it; Go
  sits in the picked route's row. After Go, the map is back on the truck at the zoom it had before. Another
  way no longer leaves a motorway at an interchange only to come straight back onto it.
- WestPlay's truck screens no longer need turning on in Mod Manager, for each profile: WestPlay's plugin
  brings them into the game itself, in every profile and in Convoy, and they're not in your mod list at all.
  The old WestPlay mod is taken out of the game's mod folder and out of your profiles when WestPlay updates
  (with the game closed); uninstalling WestPlay still takes everything out.
- On the Scania Smart Dash Advanced (12.9"), WestPlay is laid out for its own screen: everything is smaller
  than on the 10.1", so it no longer looks too large, with text a little larger than the 10.1"'s so Maps'
  small print stays easy to read. WestPlay's
  screens mod now carries its own copies of those interiors' definitions to tell the two apart. Its taller
  sidebar shows five recent apps.
- Apple Music, Spotify and YouTube Music open smoothly the first time after the screen comes on: their window
  grows out of the icon showing a saved copy of how the app first looks (its own loading screens, signed
  in), and the app takes its place once open, its content loading as usual.
- Closing the game (or the game crashing) stops the music: Apple Music, Spotify, YouTube Music and YouTube
  are closed with it, instead of playing on, unseen, through the truck's speakers with no game. The screen
  starts afresh with the next game.
- When WestPlay's app and its game plugin are of different versions (one updated, the other not yet), they
  no longer try to work together: they had misread each other, and typing could take the truck's driving
  keys.

## 1.2.0 (2026-10-19)
- With map mods (ProMods, Türkiye maps and others), the route follows the mod's own junctions and the
  Maps app gives its turns there, instead of only where the mod left the game's roads as they were.
- WestPlay's screen is drawn on the same graphics card as the game, not on whichever card Windows lists
  first (the slow built-in one on many laptops). If it picks the wrong one, choose another under Truck
  Screen › Graphics Card. About shows WestPlay's card and the game's.
- ProMods maps show all their junctions: about 16,000 were missing, leaving roads cut short (most visible
  with ProMods Maghreb). ProMods players' maps are prepared again once, after the update.
- Maps with ProMods' Middle East add-on can be prepared: one of its roads was taken for a road 116 km away,
  and preparing the map ran out of memory.
- Preparing a map takes about half the memory (ProMods: 4 GB down to 2.2 GB) and runs faster on PCs with
  more cores. A map that would need more memory than the PC can spare is stopped, and the Map page says why.
- A filling station two fuel companies stand by is always named after the nearer one.
- Map mods are layered on the map as the game layers them: the one higher in the Mod Manager wins where two
  change the same thing (WestPlay had them the other way round). Every map is prepared again once.
- The Maps app shows the map of the profile you've loaded, as soon as you load it. It had followed the profile
  with the newest save, so a profile not saved for a while showed another profile's map (and garages).
- After Prepare Maps Again, the Map page's progress bar is all the maps being prepared, each profile an equal
  share (ten profiles: 10% each), instead of saying it's done once yours is. Each profile's row shows its own.

## 1.1.3 (2026-10-18)
- In a convoy, WestPlay's clock, day and night, weather times and arrival times follow the convoy's time,
  as the cab's own clock does, instead of your own game's.
- Preparing a map shows how far it is all the way through, not only at a few points.

## 1.1.2 (2026-10-18)
- ProMods 2.84's map can now be prepared: its older parts, which 1.1.1 still couldn't read, are read too
  (checked against ProMods' own map, all 1,247 of its parts).
- If the screen mod can't be installed, the message says which step failed and where.

## 1.1.1 (2026-10-18)
- Maps from map mods made with an older version of the game's editor, ProMods 2.84 among them, can be
  prepared. Water painted by those mods may be missing for now.
- WestPlay finds the game's folder when it's in OneDrive but Windows' Documents points elsewhere (or the
  other way round), so the screen mod installs and your profiles and maps are found.

## 1.1.0 (2026-10-18)
- WestPlay now appears only in the trucks it's made for: the DAF XF and XG 2021, the Scania S and R, the
  Iveco S-Way and the Renault T 2024. Other trucks (the Mercedes-Benz Actros MP4, say) keep their own screen,
  and holding the key no longer takes their mouse. More trucks come with the tablet.
- WestPlay prepares a map for every profile, one after another, starting with the one you play. A profile
  whose map can't be prepared no longer leaves your other profiles without one, and the Map page shows each
  profile's map: ready, being prepared, or why it couldn't be.
- The Map page has a Prepare Maps Again button: every profile's map is made anew, one by one, failed ones
  included. The cab keeps showing your map until the new one is ready.
- Maps by HVT are recognised whatever they're called, so WestPlay says they aren't allowed instead of failing
  to prepare the map.

## 1.0.4 (2026-10-18)
- Setup no longer counts the Feldbinder and Krone trailer packs as map DLCs.
- The tutorial at the end of setup reads better: rewritten in Turkish, and clearer in English and every
  other language.

## 1.0.3 (2026-10-18)
- Spotify no longer goes silent after a pause, or by itself between songs, when it plays through the truck's
  speakers.
- Uninstalling removes everything you asked it to, your maps and sign-ins included, and no window flashes up.
- Signing out of a service finishes properly, without the button spinning on.
- A truck from a mod (Jasper's DAF 2021, say) counts as installed even when no profile uses the mod yet.

## 1.0.2 (2026-10-17)
- You can join a friend's convoy, or have them join yours, when only one of you has WestPlay: its mod is
  marked as optional in convoys.

## 1.0.1 (2026-10-17)
- A new version of WestPlay is offered as soon as you open it, whichever page it opens on.
- If WestPlay can't check for updates (no internet, say), it tries again in half an hour instead of six hours.

## 1.0.0 (2026-10-17)
- First release.
