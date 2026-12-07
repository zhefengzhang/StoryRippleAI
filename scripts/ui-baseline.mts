/** M0 基线抓取与对照：把 11 屏 × 3 视口各截一张，连几何一起落盘；改完之后再抓一遍逐像素比。
 *
 *  跑法：
 *    node scripts/ui-baseline.mts --save  tmp/m0-before/shots --port 8767
 *    node scripts/ui-baseline.mts --check tmp/m0-before/shots --port 8767
 *
 *  为什么单开一件：`ui-pixel-diff.mts` 是「两个 URL 现场各截一张」的尺子，一次只比一屏；
 *  基线要的是「改造前整批存下来、改造后整批比」。两者共用 `cdpShots.mts` 的截图与稳图逻辑。
 *  限制：只截图与比图，不改数据、不写仓内（图落 `tmp/`·不进版本库）；最终验收仍归负责人真机。
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decodePng, type Image } from './png-codec.mts';
import { shootPlans } from './cdpShots.mts';

const root = path.resolve(import.meta.dirname, '..');

/** 11 个已登记的主屏（`navHidden` 的三面不走导航，但仍可直链进来）。 */
const screens: readonly string[] = [
    'desk',
    'read',
    'notes',
    'prose',
    'beats',
    'world',
    'assets',
    'graph',
    'foresh',
    'prefs',
    'sess',
];

/** 带动作的屏＝交互态（负责人 2026-12-06 认可补这一条）：这三类光按 URL 截屏盖不到·
 *  之前只能靠一次性脚本采 computed 对照。动作脚本按不换的 id／`data-*` 定位·不依赖类名。
 *  不得写数据（基线要可重复）：起完批注框只截不提交·采完不收也没关系（不写盘）。 */
const actionScreens: readonly { name: string; url: string; action: string }[] = [
    {
        name: 'desk-railoff',
        url: '/desk',
        // 右栏收起态：点 `#ai-btn` 收右栏（这一态出过「收起残留竖条」的缺陷）。
        // 必须是幂等的（按当前态决定要不要点）：右栏开合存本机 localStorage·跑过探针（开过栏）之后
        // 初始态会变·无脑点一下就把这一屏截成「开栏」（实测差 10%、几何 5 处）。
        action: "(() => { const b = document.getElementById('ai-btn'); if (b && document.body.dataset.rail === 'on') b.click(); return document.body.dataset.rail; })()",
    },
    {
        name: 'desk-notesheet',
        url: '/desk?face=prose',
        // 批注窗：点正文面那枚 `#d-note` 开窗（弹窗态按 URL 截屏盖不到）。
        // 不用 `[id*=note]`：那会先匹到剧情面的钮·把屏切走（实测截出来的是剧情面）。
        // 同样要幂等：窗已开着时再点一下会把窗收掉。
        action: "(() => { const b = document.getElementById('d-note'); if (b && !document.querySelector('[class*=pnSheet], [class*=sheet_box]')) b.click(); return 1; })()",
    },
    {
        name: 'desk-notebox',
        url: '/desk?face=prose',
        // 划词批注框：选中正文面的一段再发 mouseup 起框（不提交·不写数据）。
        // 用 desk 的正文面而不是 `/prose` 屏：起框靠 `desk/deskSelNote.ts` 认 `paraRow[data-pid]`·
        // 而 `/prose` 屏那一套 `selHit` 认的是它自己的行结构·随机选的元素对不上就不起框（实测 0）。
        action: `(async () => {
            const row = document.querySelector('[data-pid]');
            const host = row ? row.querySelector('[class*=pv-tx], [class*=text]') || row : null;
            const t = host && host.firstChild ? host : null;
            if (t === null) return 0;
            const r = document.createRange();
            r.setStart(t.firstChild, 0);
            r.setEnd(t.firstChild, Math.min(20, (t.textContent || '').length));
            const s = window.getSelection();
            s?.removeAllRanges();
            s?.addRange(r);
            t.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
            await new Promise((x) => setTimeout(x, 700));
            return 1;
        })()`,
    },
    {
        name: 'desk-atpanel',
        url: '/desk',
        // `@` 引用面板：开右栏、在输入框打 `@` 起面板（不写数据·采完不走提交路径）。
        // 这一屏本来不在基线里·导致 `.ar-sk-i.at-i` 失效（@ 侧变体全丢）没人发现·见提交 e60559b。
        action: `(async () => {
            const rb = document.getElementById('ai-btn');
            if (rb && document.body.dataset.rail !== 'on') { rb.click(); await new Promise((x) => setTimeout(x, 900)); }
            const ta = document.querySelector('#airail textarea');
            if (!ta) return 0;
            ta.focus();
            ta.value = '@';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise((x) => setTimeout(x, 1600));
            return document.querySelectorAll('.at-i').length;
        })()`,
    },
    {
        name: 'desk-skillpanel',
        url: '/desk',
        // `/` 引 skill 的面板：同一批外壳的另一边·与 `@` 侧共用符号类·两边都要有像素覆盖。
        action: `(async () => {
            const rb = document.getElementById('ai-btn');
            if (rb && document.body.dataset.rail !== 'on') { rb.click(); await new Promise((x) => setTimeout(x, 900)); }
            const ta = document.querySelector('#airail textarea');
            if (!ta) return 0;
            ta.focus();
            ta.value = '/';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            await new Promise((x) => setTimeout(x, 1600));
            const box = document.querySelector('[id=ar-sk]');
            return box && !box.classList.contains('off') ? 1 : 0;
        })()`,
    },
];

/** 三档视口：主流桌面宽、窄窗、最小可用宽。 */
const viewports: readonly { w: number; h: number }[] = [
    { w: 1440, h: 900 },
    { w: 1180, h: 820 },
    { w: 1024, h: 768 },
];

/** 几何对照的选择器（与 `ui-pixel-diff.mts` 的默认表同源，去掉只在一屏出现的）。 */
const geoSelectors: readonly string[] = [
    '.top',
    '#tabs',
    '#tools',
    '.brand',
    '.bkbtn',
    '.wrap',
    '#nav',
    '#stage',
    '#airail',
    '#status',
    '.winhead',
    '.chapstrip',
    '#body',
    '#det',
];

interface Args {
    mode: 'save' | 'check';
    dir: string;
    port: number;
    wait: number;
    tol: number;
    /** 噪声底：差异百分比低于这个值按「一致」算（避免异步渲染的零星像素把闸门晃红）。
     *  定 **0.02%**（1440×900 上是 259 个像素）——与 AGENTS.md「自比的通过线」同一口径
     *  （负责人 2026-12-07 定：把闸门默认对齐到 0.02%·原先的 0.01% 比通过线严一个量级·
     *  会把 0.012%～0.015% 这类**早于本轮就已存在**的读数卡红·快路因此反复失败）。
     *  比 0.02% 小的变动肉眼不可见；要卡更细时用 `--noise <百分比>` 临时收紧。 */
    noiseFloor: number;
    /** 只跑名字含这些串的屏（逗号分隔）：改哪一屏就只比那一屏·不必每刀全批 42 屏。
     *  实测：全批自比 165 秒·是提交流程的绝对瓶颈（其余各段都是秒级：eslint 26／prettier 9／tsc 8／arch 3）。
     *  口径见 AGENTS.md 的「校验分级」：改界面只比相关屏·收口时再整批比。 */
    only: readonly string[];
}

function parseArgs(argv: readonly string[]): Args {
    const get = (name: string, fallback: string): string => {
        const at = argv.indexOf(`--${name}`);
        return at >= 0 ? (argv[at + 1] ?? fallback) : fallback;
    };
    const save = argv.includes('--save');
    const check = argv.includes('--check');
    if (save === check) {
        throw new Error('要么 --save <目录> 要么 --check <目录>（二选一）');
    }
    return {
        mode: save ? 'save' : 'check',
        dir: path.resolve(root, get(save ? 'save' : 'check', 'tmp/baseline')),
        port: Number(get('port', '8767')),
        wait: Number(get('wait', '2600')),
        tol: Number(get('tol', '24')),
        noiseFloor: Number(get('noise', '0.02')),
        only: get('only', '')
            .split(',')
            .map((one) => one.trim())
            .filter((one) => one !== ''),
    };
}

/** 逐像素比（通道最大差 > 容差算不同），回差异百分比。 */
function diffPercent(a: Image, b: Image, tol: number): number {
    if (a.width !== b.width || a.height !== b.height) {
        return 100;
    }
    let diff = 0;
    for (let i = 0; i < a.width * a.height; i += 1) {
        const at = i * 4;
        const d = Math.max(
            Math.abs((a.data[at] ?? 0) - (b.data[at] ?? 0)),
            Math.abs((a.data[at + 1] ?? 0) - (b.data[at + 1] ?? 0)),
            Math.abs((a.data[at + 2] ?? 0) - (b.data[at + 2] ?? 0))
        );
        if (d > tol) {
            diff += 1;
        }
    }
    return (diff / (a.width * a.height)) * 100;
}

interface GeoRow {
    sel: string;
    found: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
}

function geoDiff(leftText: string, rightText: string): number {
    const parse = (text: string): GeoRow[] => {
        try {
            return JSON.parse(text) as GeoRow[];
        } catch {
            return [];
        }
    };
    const right = parse(rightText);
    let bad = 0;
    for (const one of parse(leftText)) {
        const other = right.find((row) => row.sel === one.sel);
        if (other === undefined || one.found !== other.found) {
            bad += 1;
            continue;
        }
        if (!one.found || !other.found) {
            continue;
        }
        if (Math.abs(one.x - other.x) > 1 || Math.abs(one.y - other.y) > 1) {
            bad += 1;
        } else if (Math.abs(one.w - other.w) > 2 || Math.abs(one.h - other.h) > 2) {
            bad += 1;
        }
    }
    return bad;
}

const args = parseArgs(process.argv.slice(2));
mkdirSync(args.dir, { recursive: true });

const shots = await shootPlans(
    [
        ...screens.flatMap((screen) =>
            viewports.map((vp) => ({
                name: `${screen}-${vp.w}`,
                url: `http://127.0.0.1:${args.port}/${screen}`,
                w: vp.w,
                h: vp.h,
            }))
        ),
        ...actionScreens.flatMap((one) =>
            viewports.map((vp) => ({
                name: `${one.name}-${vp.w}`,
                url: `http://127.0.0.1:${args.port}${one.url}`,
                w: vp.w,
                h: vp.h,
                action: one.action,
            }))
        ),
    ].filter((one) => args.only.length === 0 || args.only.some((frag) => one.name.includes(frag))),
    { wait: args.wait, geo: geoSelectors }
);

if (args.mode === 'save') {
    for (const shot of shots) {
        writeFileSync(path.join(args.dir, `${shot.name}.png`), shot.png);
        writeFileSync(path.join(args.dir, `${shot.name}.geo.json`), shot.geo, 'utf8');
    }
    const bad = shots.filter((one) => one.errors.length > 0);
    console.log(`基线已存：${shots.length} 张 → ${path.relative(root, args.dir)}`);
    if (bad.length > 0) {
        console.log(`注意：${bad.length} 屏有页面报错（基线不干净）：`);
        for (const one of bad.slice(0, 5)) {
            console.log(`  ${one.name}：${one.errors[0] ?? ''}`);
        }
    }
} else {
    let failed = 0;
    let worst = 0;
    let worstName = '';
    for (const shot of shots) {
        const pngPath = path.join(args.dir, `${shot.name}.png`);
        const geoPath = path.join(args.dir, `${shot.name}.geo.json`);
        if (!existsSync(pngPath)) {
            console.log(`✗ ${shot.name}：基线里没有这一张`);
            failed += 1;
            continue;
        }
        const nowPath = path.join(os.tmpdir(), `uibase-now-${shot.name}.png`);
        writeFileSync(nowPath, shot.png);
        const pct = diffPercent(decodePng(pngPath), decodePng(nowPath), args.tol);
        try {
            rmSync(nowPath, { force: true });
        } catch {
            // 临时件删不掉不影响这一轮。
        }
        const geoBad = geoDiff(readFileSync(geoPath, 'utf8'), shot.geo);
        if (pct > worst) {
            worst = pct;
            worstName = shot.name;
        }
        if (pct > args.noiseFloor || geoBad > 0 || shot.errors.length > 0) {
            failed += 1;
            console.log(
                `✗ ${shot.name}：像素差 ${pct.toFixed(3)}%·几何不符 ${geoBad} 处·页面报错 ${shot.errors.length} 条`
            );
        } else {
            console.log(`✓ ${shot.name}：${pct.toFixed(3)}%`);
        }
    }
    console.log(
        `\n合计 ${shots.length} 屏：${shots.length - failed} 屏一致，${failed} 屏有差异（最大 ${worst.toFixed(3)}% @ ${worstName || '无'}）`
    );
    if (failed > 0) {
        process.exitCode = 1;
    }
}
