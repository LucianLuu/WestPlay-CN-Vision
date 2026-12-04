// 主窗口面板：把官方 3.0 的前端产物（ui/vendor-300）盖进 dist，再把我们这一版的改动
// （账号页、社交按钮、网页远程 / 优先显示在平板、爱发电链接）按 vendor-300/panel-patches.json
// 注回去。补丁按 vendor 文件的 sha256 + 字符偏移定位，先校验再落盘，任何一处不对就整体失败。
//
// 用法：node scripts/patch-companion.mjs          （改 ui/dist）
//       node scripts/patch-companion.mjs --check  （只校验，不写文件）
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ui = resolve(here, '..');
const vendor = join(ui, 'vendor-300');
const dist = join(ui, 'dist');
const checkOnly = process.argv.includes('--check');

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

function fail(message) {
  console.error(`[panel] ${message}`);
  process.exit(1);
}

if (!existsSync(dist)) fail('ui/dist 不存在，先跑 npm run build');
if (!existsSync(vendor)) fail('ui/vendor-300 不存在');

// 1. 官方产物盖回去：只有主窗口这几个文件，车机（cabin.html / cabin-*.js）保持我们自己的构建。
const copies = ['index.html', 'assets/companion-BB_QWF30.js', 'assets/companion-BtxdEn94.css',
  'assets/liquidGlass-BV0aK3K-.js', 'assets/liquidGlass-BJ5o1Imv.css'];
for (const name of copies) {
  const from = join(vendor, name);
  const to = join(dist, name);
  if (!existsSync(from)) fail(`vendor-300 缺文件：${name}`);
  if (!checkOnly) {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
}

// 1b. 「地图」页的插件卡片：我们自己的一个脚本，不改官方产物，只把页面上的卡片挂出来
//     （assets/panel-plugin-card.js，接口写在文件头：plugin.json 的 mapCard 段 + 插件写的 card.json）。
const CARD = 'panel-plugin-card.js';
const cardFrom = join(ui, 'assets', CARD);
if (!existsSync(cardFrom)) fail(`ui/assets 缺 ${CARD}`);
// 按内容命名（跟 vite 一样）：同名文件被 WebView2 缓存住之后，改内容还是旧的那份，
// 换名字就绕开；旧标签在下面一并清掉。
const cardHash = createHash('sha256').update(readFileSync(cardFrom)).digest('hex').slice(0, 8);
const cardName = `panel-plugin-card.${cardHash}.js`;
const cardTo = join(dist, 'assets', cardName);
if (!checkOnly) {
  mkdirSync(dirname(cardTo), { recursive: true });
  copyFileSync(cardFrom, cardTo);
}
const indexPath = join(dist, 'index.html');
let indexText = readFileSync(indexPath, 'utf8');
const cardTag = `<script defer src="/assets/${cardName}"></script>`;
indexText = indexText.replace(/<script defer src="\/assets\/panel-plugin-card(?:\.\w+)?\.js(?:[^"]*)?"><\/script>\n?\s*/g, '');
if (!indexText.includes(cardTag)) {
  if (!indexText.includes('</body>')) fail('index.html 里没有 </body>');
  indexText = indexText.replace('</body>', `  ${cardTag}\n  </body>`);
  if (!checkOnly) writeFileSync(indexPath, indexText, 'utf8');
}

const spec = JSON.parse(readFileSync(join(vendor, 'panel-patches.json'), 'utf8'));
for (const entry of spec.files) {
  const target = join(dist, entry.file);
  if (!existsSync(target)) fail(`dist 里没有 ${entry.file}`);
  const text = readFileSync(target, 'utf8');
  const at = sha256(text);
  if (at !== entry.sha256_vendor) fail(`${entry.file} 不是 vendor-300 那一份（sha256 ${at.slice(0, 12)}），别在别的构建上套补丁`);

  // 偏移是 vendor 文件里的字符位置（按码点计数），从后往前替换，前面的偏移不受影响。
  const cps = Array.from(text);
  const patches = [...entry.patches].sort((a, b) => b.at - a.at);
  for (const patch of patches) {
    const oldCp = Array.from(patch.old);
    const got = cps.slice(patch.at, patch.at + oldCp.length).join('');
    if (got !== patch.old) {
      fail(`${entry.file} 偏移 ${patch.at} 处的内容对不上，vendor 文件被改过了`);
    }
    cps.splice(patch.at, oldCp.length, ...Array.from(patch.new));
  }

  const patched = cps.join('');
  const after = sha256(patched);
  if (after !== entry.sha256_patched) {
    fail(`${entry.file} 打完补丁 sha256 是 ${after.slice(0, 12)}，应为 ${entry.sha256_patched.slice(0, 12)}`);
  }
  if (!checkOnly) writeFileSync(target, patched, 'utf8');
  console.log(`[panel] ${entry.file}：${patches.length} 处补丁，sha256 ${after.slice(0, 12)}`);
}

// 2. 面板该有的都还在，缺一个就中止（不再让「网页远程」这类开关悄悄丢掉）。
const panelJs = readFileSync(join(dist, 'assets/companion-BB_QWF30.js'), 'utf8');
for (const needle of ['选项', '优先显示在平板', '网页远程', 'mobileWebUi', 'tabletFirst']) {
  if (!panelJs.includes(needle)) fail(`面板产物里没有「${needle}」`);
}
const panelCss = readFileSync(join(dist, 'assets/companion-BtxdEn94.css'), 'utf8');
for (const needle of ['bilibili', 'github']) {
  if (!panelCss.includes(needle)) fail(`面板样式里没有 ${needle}`);
}
const index = readFileSync(join(dist, 'index.html'), 'utf8');
if (!index.includes('companion-BB_QWF30.js')) fail('index.html 没指向 companion-BB_QWF30.js');

console.log('[panel] 主窗口 = 官方 3.0 产物 + 我们的注入；车机仍用本次构建');
