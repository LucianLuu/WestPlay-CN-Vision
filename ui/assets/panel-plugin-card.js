/**
 * 主窗口「地图」页上的插件卡片。
 *
 * 官方面板是 3.0 的产物，我们不重写它，只把这张卡片挂到「地图」页里（页面文字
 * 「用你自己的游戏数据为每个档案分别制作」是它的锚点）。卡片自己发现插件：
 *
 *   /plugins/plugins.json          → 插件 id 列表（loader 的同一份约定）
 *   /plugins/<id>/plugin.json      → 有 `mapCard` 段的才在这个页面出一张卡
 *
 * `mapCard` 段（卡片自己的版本号，与车机 API 1 分开走）：
 *
 *   "mapCard": {
 *     "title": "百步地图",          // 卡片标题
 *     "version": "2.1.2",           // 卡片/插件在页面上的版本号
 *     "state": "card.json",         // 可选：插件写的实时状态（相对插件目录）
 *     "actions": ["rescan", "cancel", "report"],
 *     "status": "已安装",            // 静态兜底（没有 state 文件时）
 *     "hint": "……",
 *     "maps": ["ProMods Europe"],
 *     "selfCheck": "自检通过"
 *   }
 *
 * `card.json`（插件自己写，WestPlay 只读）：
 *
 *   { "status": "已安装 · 识别完成", "statusKind": "ok|busy|warn|idle",
 *     "hint": "……", "progress": 0.42, "ready": true,
 *     "maps": ["ProMods Middle-East Add-on", "ProMods Europe"], "selfCheck": "自检通过" }
 *
 * 没有 `mapCard` 的老插件（百步 2.1.2）自己会在 WestPlay 的 `westplay-maps://` 底下留一份状态：
 *   http://westplay-maps.localhost/<id>-status/status.json   —— 装没装、在识别/已完成/失败、地图名
 *                                       progress.json  —— 第几步/共几步、这一步在干什么、开始的时刻
 *                                       report.json    —— 报错包打到哪儿了
 * 有这份报文，就由我们这张卡来画它（内容和它自己那张卡一致），按钮走插件的深链
 * `<id>://recognize|cancel|report/<installId>`——它自己那张卡的按钮也是这么走的。
 *
 * 按钮只递话，活由插件干（3.0.7 那套的意思）：点「重新识别第三方地图」时，
 *   1. 把一条命令写进 localStorage（`westplay.plugins.<<id>>.command`，`{ action, at }`）
 *      并派发 `westplay-plugin-command`；
 *   2. 再调宿主 `plugin_command`，把它写进插件目录的 `command.json`——车机页读得到这份，
 *      读到时派发同一个事件，并把插件自己的窗口打开（百步的静默地图渲染跑在那里），
 *      进度由插件写回 `card.json`，卡片每 1.5 秒显示一次。
 * 「一键打包报错」走同一条路，报错打包也由插件做。WestPlay 自己不识别、不打包。
 */
;(() => {
  const LIST = '/plugins/plugins.json';
  const COMMAND = (id) => `westplay.plugins.${id}.command`
  const STATE_KEY = (id) => `westplay.plugins.${id}.mapCardState`
  const ANCHOR = '用你自己的游戏数据为每个档案分别制作'
  const STYLE_ID = 'wp-plugin-card-style'
  const CARD_ID = 'wp-plugin-card'
  const ACTIONS = {
    rescan: '重新识别第三方地图',
    cancel: '取消识别',
    report: '一键打包报错',
  }

  const css = `
#${CARD_ID}{box-sizing:border-box;width:100%;max-width:560px;margin:0 0 16px;padding:16px 18px 14px;
 border-radius:14px;border:1px solid rgba(255,255,255,.14);
 background:rgba(118,118,128,.18);
 -webkit-backdrop-filter:blur(18px) saturate(1.7);
 backdrop-filter:blur(18px) saturate(1.7);
 color:#eaf5f0;font:13px/1.55 system-ui,-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;
 box-shadow:0 14px 34px rgba(0,0,0,.30), 0 0 2px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.10)}
#${CARD_ID} .wpc-head{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
#${CARD_ID} .wpc-title{font-size:15px;font-weight:650;letter-spacing:.2px}
#${CARD_ID} .wpc-ver{font-size:12px;color:rgba(234,245,240,.55)}
#${CARD_ID} .wpc-status{margin:2px 0 8px;font-size:12.5px;font-weight:600}
#${CARD_ID} .wpc-status.ok{color:#7fe0ad}
#${CARD_ID} .wpc-status.busy{color:#f0cf7d}
#${CARD_ID} .wpc-status.warn{color:#f39a8c}
#${CARD_ID} .wpc-status.idle{color:rgba(234,245,240,.75)}
#${CARD_ID} .wpc-hint{color:rgba(234,245,240,.74);white-space:pre-wrap}
#${CARD_ID} .wpc-bar{height:5px;margin:10px 0 2px;border-radius:3px;background:rgba(255,255,255,.11);overflow:hidden}
#${CARD_ID} .wpc-bar i{display:block;height:100%;border-radius:3px;background:#4fd1a5;transition:width .25s ease}
#${CARD_ID} .wpc-foot{margin:10px 0 0;font-size:12px;color:rgba(234,245,240,.62)}
#${CARD_ID} .wpc-step{margin:8px 0 0;font-size:12.5px;font-weight:500;line-height:1.4}
#${CARD_ID} .wpc-elapsed{margin-left:8px;font-weight:400;color:rgba(234,245,240,.6)}
#${CARD_ID} .wpc-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#${CARD_ID} .wpc-act{flex:0 0 auto;white-space:nowrap;padding:7px 16px;border-radius:20px;border:1px solid transparent;
 cursor:pointer;font-family:inherit;font-size:12.5px;line-height:1.2;color:#10231f;background:#f4f7f5;
 text-decoration:none;display:inline-block;box-sizing:border-box}
#${CARD_ID} .wpc-act:hover{background:#fff}
#${CARD_ID} .wpc-act.quiet{color:#eaf5f0;background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.18)}
#${CARD_ID} .wpc-act.quiet:hover{background:rgba(255,255,255,.2)}
#${CARD_ID} .wpc-act[disabled]{opacity:.5;cursor:default}
#${CARD_ID} .wpc-note{margin-top:8px;font-size:11.5px;color:rgba(234,245,240,.5)}
#${CARD_ID} .wpc-report{margin-top:8px;font-size:11.5px;color:rgba(234,245,240,.62);overflow-wrap:anywhere}
`
  const style = () => {
    if (document.getElementById(STYLE_ID)) return
    const element = document.createElement('style')
    element.id = STYLE_ID
    element.textContent = css
    document.head.appendChild(element)
  }

  const getJSON = async (url) => {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) throw Error(`${url}: ${response.status}`)
    return response.json()
  }

  // host 读完盘交过来（Tauri 的 asset 服务不认识玩家装进来的 ui/plugins）；浏览器里跑的时候没有 host，
  // 就退回静态服务那一份，方便单独看卡片。
  const hostCards = async () => {
    const internals = window.__TAURI_INTERNALS__
    if (!internals || typeof internals.invoke !== 'function') return null
    try {
      const cards = await internals.invoke('plugin_cards')
      return Array.isArray(cards) ? cards : null
    } catch { return null }
  }

  // 插件自己留给页面看的状态（老的百步 2.1.2）：插件的口令、第几步、报错包。走宿主那条 `westplay-maps://`。
  // 每次带个时间戳：WebView 会把同一地址的响应留在自己的缓存里，识别中的 2 秒心跳就看不见了
  // （宿主的 maps 服务只看路径，查询串不影响取文件）。
  const FEED = (id, name) => `http://westplay-maps.localhost/${id}-status/${name}?t=${Date.now()}`
  const FEED_BEAT = 20000

  // 百步写的时间戳是 7 位小数秒（`2026-12-03T11:44:50.2478174Z`），Date.parse 不认这种；
  // 先截到 3 位再解析，心跳和「已用 N 秒」才判得出来。
  const parseTime = (time) => {
    if (typeof time !== 'string') return NaN
    const ms = Date.parse(time.replace(/(\.\d{3})\d+/, '$1'))
    return Number.isFinite(ms) ? ms : NaN
  }

  // 每张卡的状态：plugin.json 的 mapCard 打底，插件写的 card.json 盖上去。
  const state = new Map()
  // 每张卡按钮下面那行提示：卡片每 1.5 秒重绘一次，提示得留在这份状态里，重绘时再贴回去。
  const notes = new Map()
  // 刚把 rescan 递出去的这段时间（插件还没写 card.json）：也算「在识别」，先把取消按钮亮出来。
  const pending = new Map()
  const found = []

  const discover = async () => {
    const fromHost = await hostCards()
    if (fromHost) {
      for (const item of fromHost) {
        const manifest = item && item.manifest
        if (!item || !manifest || typeof manifest !== 'object') continue
        const card = manifest.mapCard && typeof manifest.mapCard === 'object' ? manifest.mapCard : null
        // 没有 mapCard 的插件也记下来：它可能自己在面板页画了卡（老的百步 2.1.2），要能把那张收进来。
        found.push({ id: item.id, manifest, card })
        state.set(item.id, { live: item.state && typeof item.state === 'object' ? item.state : null })
      }
      await probe()
      return
    }
    let list
    try { list = await getJSON(LIST) } catch { return }
    if (!Array.isArray(list)) return
    for (const id of list) {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)) continue
      let manifest
      try { manifest = await getJSON(`/plugins/${id}/plugin.json`) } catch { continue }
      const card = manifest && manifest.mapCard && typeof manifest.mapCard === 'object' ? manifest.mapCard : null
      found.push({ id, manifest, card })
      const live = card && card.state
        ? await getJSON(`/plugins/${id}/${card.state}`).catch(() => null)
        : null
      state.set(id, { live, error: null })
    }
    await probe()
  }

  // 谁在 `<id>-status/` 底下留了 status.json，这张卡就由我们画（内容照它那份）。
  // 与 `mapCard` 自带的 card.json 同时存在时，以 status.json 为准：card.json 是插件上一次动手时
  // 写下的快照，插件不在前台跑就没人更新它（2026-12-06 实测：status.json 已 ready，卡片还停在
  // 两小时前的「等待识别」）；status.json 才是插件每次识别都重写的那份。
  const probe = async () => {
    for (const entry of found) {
      const feed = await call('plugin_feed', { id: entry.id }).catch(() => null)
      if (feed) {
        entry.feed = true
        await readFeed(entry)
        continue
      }
      // 没有 host（直接开 html 看卡片）时才走 HTTP；宿主的 maps 服务只看路径，查询串用来破缓存。
      if (entry.card) continue
      try {
        const response = await fetch(FEED(entry.id, 'status.json'), { cache: 'no-store' })
        if (!response.ok) continue
        entry.feed = true
        await readFeed(entry)
      } catch {}
    }
  }

  // 把插件那份 status/progress/report 拼成我们这张卡要的 live（字段含义照它自己那张卡）。
  // 有宿主就直接读盘：WebView 会缓存同一个 HTTP 地址的响应，识别中的 2 秒心跳会被它盖住。
  const readFeed = async (entry) => {
    let status = null, progress = null, report = null
    const feed = await call('plugin_feed', { id: entry.id }).catch(() => null)
    if (feed) ({ status, progress, report } = feed)
    else {
      [status, progress, report] = await Promise.all([
        getJSON(FEED(entry.id, 'status.json')).catch(() => null),
        getJSON(FEED(entry.id, 'progress.json')).catch(() => null),
        getJSON(FEED(entry.id, 'report.json')).catch(() => null),
      ])
    }
    const live = liveOf(status, progress)
    live.report = report
    const before = JSON.stringify(state.get(entry.id)?.live ?? null)
    if (JSON.stringify(live) !== before) state.set(entry.id, { live })
  }

  const liveOf = (status, progress) => {
    const at = parseTime
    const same = (file) => file && file.installId && (!status || !status.installId || file.installId === status.installId)
    const version = status && status.installed ? (status.version || '') : ''
    const run = same(progress) && progress.running === true && Date.now() - at(progress.beatAt) < FEED_BEAT ? progress : null
    // 说在识别、心跳却断了：被强关或电脑断电了（百步 2.1.2 只把「在跑」写在 progress.json 里）。
    const stale = same(progress) && progress.running === true && !run
    const lost = stale || (!run && status && status.state === 'scanning' && Date.now() - at(status.updatedAt) > FEED_BEAT)
    const scanning = !!run || (status && status.state === 'scanning' && !lost)
    const hostState = !status ? 'unavailable' : status.installed !== true ? 'missing' : scanning ? 'scanning' : lost ? 'lost' : status.state
    const labels = {
      ready: '已安装 · 识别完成', scanning: '已安装 · 正在识别', waiting: '已安装 · 等待识别',
      failed: '已安装 · 识别失败', lost: '已安装 · 识别中断', missing: '尚未安装地图数据', unavailable: '状态暂不可用',
    }
    const names = status && Array.isArray(status.mapNames) ? status.mapNames.filter((name) => typeof name === 'string') : []
    const primary = names.filter((name) => !/(?:Assets|Models|Media|Definition) Package/i.test(name))
    const maps = [...new Set((primary.length ? primary : names).map((name) => name === 'ProMods Map Package' ? 'ProMods Europe' : name.replace(/\s*\(Def & Map Package\)/i, '')))].slice(0, 4)
    const issues = status && status.health && Array.isArray(status.health.issues)
      ? status.health.issues.filter((issue) => issue && typeof issue.code === 'string' && issue.count > 0) : []
    const hint = scanning
      ? (run && run.origin === 'auto' ? '检测到地图有变化，正在后台自动识别。这段时间请先不要启动游戏。'
        : '请保持游戏关闭，通常 3–10 分钟，可以先做别的事。完成前继续使用原有车道数据。')
      : lost ? '上次识别没有完成就中断了，原来的车道数据还在。请重新识别。'
      : hostState === 'missing' ? '读取本机当前存档启用的第三方地图，为车道导航准备数据。'
      : status && typeof status.message === 'string' ? status.message.slice(0, 400)
      : hostState === 'unavailable' ? '暂时无法读取识别状态。可重新识别后再查看。' : ''
    const steps = run && run.steps > 0 ? run.steps : 0
    const step = steps ? Math.min(Math.max(run.step, 1), steps) : 0
    // 按步数算的步进条（半步一格），和它自己那张卡一样：第 3/5 步 → 50%。
    const percent = steps ? (step * 2 - 1) / (steps * 2) : null
    return {
      title: '百步地图',
      version,
      statusKind: hostState === 'ready' ? 'ok' : scanning ? 'busy' : hostState === 'missing' || hostState === 'unavailable' ? 'idle' : 'warn',
      status: labels[hostState] || (status && status.installed ? '已安装 · 等待识别' : '状态暂不可用'),
      hint,
      maps,
      selfCheck: !scanning && status && status.installed && status.health && status.health.schema === 1
        ? (issues.length ? '' : '自检通过') : '',
      progress: percent,
      running: scanning,
      step: run && steps ? `第 ${step}/${steps} 步：${String(run.title || '').slice(0, 80)}` : scanning ? '正在启动识别…' : '',
      startedAt: run ? run.startedAt : null,
      actions: scanning ? ['cancel', 'report'] : ['rescan', 'report'],
      installId: (status && status.installId) || (progress && progress.installId) || '',
    }
  }

  const refresh = async () => {
    for (const entry of found) {
      if (!entry.feed) continue
      try { await readFeed(entry) } catch {}
    }
    const fromHost = await hostCards()
    if (fromHost) {
      for (const item of fromHost) {
        const entry = found.find((found) => found.id === item.id)
        if (!entry || entry.feed) continue
        const live = item.state && typeof item.state === 'object' ? item.state : null
        const before = JSON.stringify(state.get(item.id)?.live ?? null)
        if (JSON.stringify(live) !== before) state.set(item.id, { live })
      }
      return
    }
    for (const entry of found) {
      const card = entry.card
      if (!card || !card.state) continue
      const live = await getJSON(`/plugins/${entry.id}/${card.state}`).catch(() => null)
      if (!live) continue
      const before = JSON.stringify(state.get(entry.id)?.live ?? null)
      if (JSON.stringify(live) !== before) state.set(entry.id, { live, error: null })
    }
  }

  const values = (entry) => {
    // 没有 `mapCard` 的老插件（百步 2.1.2）card 是 null：这里给个空壳，别让下面任何一次
    // `card.xxx` 抛出去——抛一次，tick 的 catch 就把重绘整个吞掉，卡片会停在上一个状态不动。
    const card = entry.card || {}
    const live = state.get(entry.id)?.live || {}
    const progress = typeof live.progress === 'number' ? live.progress : null
    const handedAt = pending.get(entry.id) || 0
    // 「取消识别」只在插件真在跑的时候出来：它从读地图一路显示到识别结束，平时不给这个按钮。
    const running = live.statusKind === 'busy' || (progress !== null && progress < 1) || Date.now() - handedAt < 20000
    return {
      title: live.title || card.title || entry.manifest.name || entry.id,
      version: live.version || card.version || entry.manifest.version || '',
      kind: live.statusKind || card.statusKind || (live.ready === false ? 'warn' : 'ok'),
      status: live.status || card.status || '',
      hint: live.hint || card.hint || '',
      maps: live.maps || card.maps || [],
      selfCheck: live.selfCheck || card.selfCheck || '',
      progress,
      running,
      // 3.0.7 那套进度文案：插件可以写 step（「第 3/5 步：生成车道」）与 elapsed（秒）。
      step: typeof live.step === 'string' ? live.step : '',
      // 插件只给了开始时刻的（百步 2.1.2）：秒数每秒自己数，卡片跟着走。
      elapsed: typeof live.elapsed === 'number' ? live.elapsed
        : running && live.startedAt ? Math.max(0, Math.floor((Date.now() - parseTime(live.startedAt)) / 1000))
        : null,
      // 按钮按原顺序排；「取消识别」只在跑的时候出现，并顶掉「重新识别第三方地图」的位置（同一个槽位）。
      actions: (live.actions || card.actions || ['rescan', 'report'])
        .filter((action) => ACTIONS[action] && (action !== 'cancel' || running))
        .map((action) => (action === 'rescan' && running && (live.actions || card.actions || []).includes('cancel') ? 'cancel' : action))
        .filter((action, index, list) => list.indexOf(action) === index),
      // 插件自己那份状态里带着的口令：按钮走它的深链（和它自己那张卡一样）。
      installId: typeof live.installId === 'string' ? live.installId : '',
      // 刚打完的报错包（百步写 report.json）：三分钟内说一声打到哪儿了，不然点了像没反应。
      report: reportOf(live),
    }
  }

  const reportOf = (live) => {
    const file = live && live.report
    if (!file || typeof file !== 'object') return null
    if (file.installId && live.installId && file.installId !== live.installId) return null
    const at = parseTime(file.at)
    return Number.isFinite(at) && Date.now() - at < 180000 ? file : null
  }

  const command = (id, action) => {
    const now = Date.now()
    localStorage.setItem(COMMAND(id), JSON.stringify({ action, at: now }))
    window.dispatchEvent(new CustomEvent('westplay-plugin-command', { detail: { id, action, at: now } }))
  }

  // 调宿主命令（3.0.7 的那条路）：没有 host 的场合（直接开 html 看卡片）当它成功，不报错。
  const call = (name, args) => {
    const internals = window.__TAURI_INTERNALS__
    if (!internals || typeof internals.invoke !== 'function') return Promise.resolve(null)
    return internals.invoke(name, args)
  }

  // 按钮下面那行提示。卡片每次重绘都会清空，所以文本存在 notes 里，贴回去由 render() 负责。
  const toast = (card, entry, text) => {
    const held = notes.get(entry.id)
    if (held?.timer) clearTimeout(held.timer)
    const note = { text, timer: setTimeout(() => { notes.delete(entry.id) }, 6000) }
    notes.set(entry.id, note)
    paintNote(card, entry)
  }

  const paintNote = (card, entry) => {
    const note = notes.get(entry.id)
    let element = card.querySelector('.wpc-note')
    if (!note) {
      if (element) element.remove()
      return
    }
    if (!element) {
      element = document.createElement('div')
      element.className = 'wpc-note'
      card.appendChild(element)
    }
    element.textContent = note.text
  }

  // 面板原生的一行：左上是标题，标题下面一行小字说状态，右边是值。
  const render = (card, entry) => {
    const value = values(entry)
    card.replaceChildren()
    const head = document.createElement('div')
    head.className = 'wpc-head'
    const title = document.createElement('span')
    title.className = 'wpc-title'
    title.textContent = value.title
    head.appendChild(title)
    if (value.version) {
      const version = document.createElement('span')
      version.className = 'wpc-ver'
      version.textContent = `V${String(value.version).replace(/^v/i, '')}`
      head.appendChild(version)
    }
    card.appendChild(head)

    if (value.status) {
      const line = document.createElement('div')
      line.className = `wpc-status ${value.kind}`
      line.textContent = value.status
      card.appendChild(line)
    }
    if (value.hint) {
      const hint = document.createElement('div')
      hint.className = 'wpc-hint'
      hint.textContent = value.hint
      card.appendChild(hint)
    }
    if (value.maps && value.maps.length) {
      const maps = document.createElement('div')
      maps.className = 'wpc-hint wpc-maps'
      maps.textContent = `地图：${value.maps.join('、')}`
      card.appendChild(maps)
    }
    if (value.progress !== null) {
      const bar = document.createElement('div')
      bar.className = 'wpc-bar'
      const fill = document.createElement('i')
      fill.style.width = `${Math.max(0, Math.min(1, value.progress)) * 100}%`
      bar.appendChild(fill)
      card.appendChild(bar)
    }
    // 进度下面那一行：插件给了 step 就照它写（「第 3/5 步：生成车道」），没给就按百分比说在识别。
    if (value.step || value.elapsed !== null || (value.progress !== null && value.running) || (value.running && value.progress === null)) {
      const step = document.createElement('div')
      step.className = 'wpc-step'
      const what = document.createElement('span')
      what.textContent = value.step || (value.progress !== null
        ? `识别中 · ${Math.round(value.progress * 100)}%`
        : '识别中…')
      step.appendChild(what)
      if (value.elapsed !== null) {
        const spent = document.createElement('span')
        spent.className = 'wpc-elapsed'
        spent.textContent = `已用 ${value.elapsed} 秒`
        step.appendChild(spent)
      }
      card.appendChild(step)
    }
    if (value.selfCheck) {
      const foot = document.createElement('div')
      foot.className = 'wpc-foot'
      foot.textContent = value.selfCheck
      card.appendChild(foot)
    }

    const acts = document.createElement('div')
    acts.className = 'wpc-acts'
    for (const action of value.actions) {
      // 老插件（百步 2.1.2）：它只认自己注册的深链（`baibu-map://recognize/<installId>`）。面板的 WebView
      // 不把自定义 scheme 交给系统（Tauri 的导航过滤把它挡在窗口里），所以请宿主用系统的关联打开（`plugin_link`）。
      if (entry.feed && value.installId) {
        const named = action === 'rescan' ? 'recognize' : action
        const button = document.createElement('button')
        button.type = 'button'
        button.className = `wpc-act${action === 'rescan' || action === 'cancel' ? '' : ' quiet'}`
        button.textContent = ACTIONS[action]
        button.addEventListener('click', async () => {
          if (action === 'rescan') {
            pending.set(entry.id, Date.now())
            button.disabled = true
            toast(card, entry, '已经交给插件重新识别，识别进度会显示在这里。')
            setTimeout(() => { button.disabled = false }, 4000)
          } else if (action === 'cancel') {
            toast(card, entry, '已经请插件停下，原来的车道数据还在。')
          } else {
            toast(card, entry, '已经请插件打包报错，完成后桌面上的压缩包发给作者就行。')
          }
          try {
            await call('plugin_link', { id: entry.id, action: named, install: value.installId })
          } catch (error) {
            toast(card, entry, `没能交给插件：${String((error && error.message) || error).slice(0, 120)}`)
          }
        })
        acts.appendChild(button)
        continue
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.className = `wpc-act${action === 'rescan' || action === 'cancel' ? '' : ' quiet'}`
      button.textContent = ACTIONS[action]
      button.addEventListener('click', async () => {
        command(entry.id, action)
        // 交给插件：插件目录里的 command.json（车机页读得到，面板页的 localStorage 它读不到）。
        await call('plugin_command', { id: entry.id, action }).catch(() => null)
        if (action === 'rescan') {
          pending.set(entry.id, Date.now())
          button.disabled = true
          toast(card, entry, '已经交给插件重新识别，识别进度会显示在这里。')
          setTimeout(() => { button.disabled = false }, 4000)
        } else if (action === 'cancel') {
          pending.delete(entry.id)
          toast(card, entry, '已取消识别，继续使用原来的数据。')
        } else {
          toast(card, entry, '已交给插件打包报错，完成后它会把压缩包放在插件目录里。')
        }
      })
      acts.appendChild(button)
    }
    if (value.actions.length) card.appendChild(acts)
    // 刚打完的报错包：说一声它落在哪儿，不然点完按钮像是没反应。
    if (value.report) {
      const line = document.createElement('div')
      line.className = 'wpc-report'
      line.textContent = value.report.state === 'done'
        ? `报错包已存到${String(value.report.folder || '桌面').slice(0, 40)}：${String(value.report.file || '').slice(0, 80)}`
        : `报错包没能生成${value.report.message ? `：${String(value.report.message).slice(0, 120)}` : '，可以再点一次'}`
      card.appendChild(line)
    }
    // 提示贴在按钮下面；它存在 notes 里，每次重绘都贴回来，不会再被 1.5 秒那一次刷掉。
    paintNote(card, entry)
  }

  const anchorOf = () => {
    // 先按段落找：文案被拆成几个文本节点时，逐节点比对会漏。
    let paragraph = null
    for (const element of document.querySelectorAll('p')) {
      if ((element.textContent || '').includes(ANCHOR)) { paragraph = element; break }
    }
    if (!paragraph) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode
        if (node.nodeValue && node.nodeValue.includes(ANCHOR)) {
          paragraph = node.parentElement
          break
        }
      }
    }
    if (!paragraph) return null
    // 页面是官方那套 `ob-words` 外壳：h1 标题、`p.ob-sub` 说明、`div.ob-content` 里装真正的内容。
    // 说明文字是页头的一部分（它跟标题一起定位、不跟内容滚），卡片挂在这里就会盖住下面第一张
    // 地图卡——要挂进 `.ob-content`，跟「在驾驶室里」「原版地图」那些卡一起排在内容流里。
    const shell = paragraph.closest('.ob-words') || paragraph.parentElement
    const content = shell && shell.querySelector(':scope > .ob-content')
    const column = content || paragraph.parentElement
    return { content: column, shell }
  }

  // 插件自己画的卡（百步 `#baibu-map-page-210`）：内容、按钮、进度还是它自己出，我们只把它
  // 套成「地图页」这套毛玻璃——半透明灰底、18px 模糊、14px 圆角、悬浮阴影，和我们别的卡一致。
  const dress = (entry) => {
    const selector = `[id^="${entry.id}-map-page"]`
    if (!document.querySelector(selector)) return
    const styleId = `wp-plugin-card-dress-${entry.id}`
    if (document.getElementById(styleId)) return
    const element = document.createElement('style')
    element.id = styleId
    element.textContent = `${selector}{` +
      'background:rgba(118,118,128,.18)!important;' +
      'border:1px solid rgba(255,255,255,.14)!important;' +
      'border-radius:14px!important;' +
      'box-shadow:0 14px 34px rgba(0,0,0,.30),0 0 2px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.10)!important;' +
      '-webkit-backdrop-filter:blur(18px) saturate(1.7);backdrop-filter:blur(18px) saturate(1.7);' +
      'color:#eaf5f0!important}'
    document.head.appendChild(element)
  }

  // 插件自己那张卡出现时我们整张让位，只给它套一层毛玻璃。
  const ownPanel = (entry) => {
    if (!entry) return false
    if (entry.card && entry.card.own === true) return true
    const id = entry.id
    return !!document.querySelector(`[id^="${id}-map-page"], [data-plugin-card="${id}"]`)
  }

  // 我们负责渲染的那一张：先取有 `mapCard` 的（插件把状态写进 card.json），再取把自己那份
  // status/progress 留在 `westplay-maps://` 底下的老插件（百步 2.1.2）。两样都没有就只能让它自己画。
  const cards = () => found.filter((entry) => entry.card).concat(found.filter((entry) => !entry.card && entry.feed))

  const mount = () => {
    const anchor = anchorOf()
    if (!anchor || !anchor.content) return
    // 插件自己已经在这页画了卡（百步 2.1.2 的 `#baibu-map-page-210`）：那就让它自己画，我们这张不出。
    // 只把它的卡套成「地图页」这套毛玻璃，免得两种样式并排。我们的卡是兜底：插件没画卡（或画卡的那
    // 部分被 WestPlay 更新冲掉）时才出现，内容和进度照样读它留下的 status/progress。
    const adopt = found.find((entry) => ownPanel(entry))
    if (adopt) {
      dress(adopt)
      const ours = document.getElementById(CARD_ID)
      if (ours) ours.remove()
      return
    }
    const entry = cards()[0]
    if (!entry) {
      const ours = document.getElementById(CARD_ID)
      if (ours) ours.remove()
      return
    }
    let card = document.getElementById(CARD_ID)
    if (card && card.isConnected && card.parentElement === anchor.content) return
    style()
    card = document.createElement('section')
    card.id = CARD_ID
    card.setAttribute('aria-label', '插件卡片')
    card.dataset.plugin = entry.id
    render(card, entry)
    // 内容列的最后一块：排在「原版地图」「TruckersMP」这些卡下面、「重新准备地图」之上。
    anchor.content.appendChild(card)
  }

  let lastSignature = ''
  // 时间不进签名：卡不用每秒整张重画（按钮刚按下的禁用、提示都会被打断），只换「已用 N 秒」那一小段。
  const stampOf = (entry) => {
    const value = values(entry)
    const stamp = { ...value }
    delete stamp.elapsed
    return JSON.stringify(stamp)
  }
  const tick = async () => {
    // 状态文件还没写（live 是空）时也要往下走：先画卡，画不出来下次再试，不能因为一次异常就停。
    try {
      const entry = cards()[0]
      if (entry) {
        const signature = stampOf(entry)
        const card = document.getElementById(CARD_ID)
        if (signature !== lastSignature) {
          lastSignature = signature
          if (card) render(card, entry)
        } else if (card) {
          const value = values(entry)
          if (value.elapsed !== null) {
            const node = card.querySelector('.wpc-elapsed')
            if (node) node.textContent = `已用 ${value.elapsed} 秒`
            else { lastSignature = ''; render(card, entry) }
          }
        }
      }
    } catch {}
    try { mount() } catch {}
  }

  const start = async () => {
    try { await discover() } catch {}
    if (!found.length) return
    mount()
    setInterval(tick, 700)
    setInterval(() => { refresh().catch(() => {}) }, 1500)
    window.addEventListener('westplay-plugin-card-refresh', () => { refresh().then(tick).catch(() => {}) })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { start().catch(() => {}) })
  else start().catch(() => {})
})()
