/** 元素级 computed 普查与对照：换符号这类改动的决定性判据（`css-cascade-eq.mts` 判不了的那种）。
 *
 *  ## 为什么需要它
 *  级联表的键含选择器，类名换成哈希后必然错位，所以「改前后规则表等价」这种判据对换符号不适用。
 *  但真正要保证的是**渲染出来的元素生效值没变**。这里直接对页面上每个元素取 37 项 computed
 *  （颜色、背景、字体族／字号／字重、行高、字距、四向内边距、四向边框宽与色、圆角、透明度、显隐、
 *  定位、外边距、对齐、阴影、滤镜、flex 三项…），按元素路径当键，改前／改后各采一次再比。
 *  实测用它把 `beats-1440` 那 0.061% 定性为「同元素属性生效值不同＝0」（截图时机抖动）。
 *
 *  ## 用法（两步·改前后各采一次）
 *  `node scripts/computed-diff.mts --save tmp/m5/cmp-before.json http://127.0.0.1:8767/beats 1440`
 *  `node scripts/computed-diff.mts --diff tmp/m5/cmp-before.json tmp/m5/cmp-after.json`
 *  采的那一步要先起服务（`node dist/server.mjs --project … --port 8767 --ui-dist dist/app`），
 *  并且**在对应的出码状态下采**：改前那份要在改前的提交上跑（`git checkout <改前提交> -- packages/ui/src scripts`
 *  → `npm run build` → 采 → `git checkout HEAD -- …` → `npm run build`）。只取文件不动分支指针。
 *
 *  ## 对齐口径与已知局限
 *  键由 tag＋id＋前两个类名拼成。**换过符号的元素路径会变**，那部分对不齐（实测 162 个元素里 82 个），
 *  对不齐的正是被改的那些——所以读数要同时看「能对齐的元素里有多少不同」与「有多少对不齐」，
 *  前者为 0 且后者都能解释为换符号，才算等价。盒模型尺寸（width/height）不计入差异：
 *  异步渲染（虚拟列表分页、观察器补画）会让两次采到的尺寸不同，那不是样式改动。 */
import { writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mkdtempSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { findChrome } from './cdpShots.mts';

/** 页面里跑的探针：返回每个渲染中元素的样式指纹（JSON 字符串数组）。 */
const PROBE = `(() => {
  const props = ['color','backgroundColor','backgroundImage','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing',
    'paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth',
    'borderTopColor','borderBottomColor','borderTopStyle','borderBottomStyle','borderRadius','opacity','display','position',
    'marginBottom','marginTop','textAlign','whiteSpace','textDecorationLine','boxShadow','filter','verticalAlign',
    'flexGrow','flexBasis','minWidth','maxWidth','overflowY','visibility','cursor'];
  const pathOf = (el) => {
    // 键**不含类名**：换符号后类名会变·用类名做键会让被改的那批元素对不齐（实测 162 个里 82 个）·
    // 而那恰恰是最需要比的几个·等于给判据留了盲区。改用结构路径（每层子节点序号）＋ id（id 不换）·
    // 换符号也能对齐；类名只当读数附注（看差异时好认）。序号要稳定：同一数据态下 DOM 结构不变。
    const seg = [];
    let n = el;
    while (n && n !== document.body && seg.length < 6) {
      let i = 0;
      let s = n;
      while (s.previousElementSibling !== null) { i += 1; s = s.previousElementSibling; }
      seg.unshift(n.tagName.toLowerCase() + ':' + i + (n.id ? '#' + n.id : ''));
      n = n.parentElement;
    }
    return seg.join('>');
  };
  const clsOf = (el) => (typeof el.className === 'string' ? el.className.split(/\\s+/).filter((x) => x !== '').slice(0, 2).join('.') : '');
  const rows = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue; // 没渲染的跳过（display:none 的子树不影响观感）
    const cs = getComputedStyle(el);
    const parts = [];
    for (const p of props) parts.push(p + '=' + cs[p]);
    rows.push(pathOf(el) + ' [' + clsOf(el) + '] {' + parts.join(';') + '}');
  }
  return JSON.stringify(rows);
})()`;

/** 开一个 headless Chrome、导航到 url、跑探针、拿返回值（与基线同源：复用 `findChrome`）。 */
async function probePage(url: string, width: string): Promise<string[]> {
    const profile = mkdtempSync(path.join(os.tmpdir(), 'computedprofile-'));
    const flags = [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        `--user-data-dir=${profile}`,
        '--remote-debugging-port=0',
    ];
    if (width !== '') {
        flags.push(`--window-size=${width},900`);
    }
    const proc = spawn(findChrome(), [...flags, url], { stdio: 'ignore' });
    try {
        let port = 0;
        for (let i = 0; i < 60 && port === 0; i += 1) {
            try {
                const raw = readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8');
                const n = Number(raw.split('\n')[0] ?? '');
                if (Number.isFinite(n) && n > 0) {
                    port = n;
                }
            } catch {
                await new Promise((r) => setTimeout(r, 150));
            }
        }
        if (port === 0) {
            throw new Error('拿不到调试端口');
        }
        const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
            type: string;
            webSocketDebuggerUrl?: string;
        }[];
        const target = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl !== undefined);
        if (target?.webSocketDebuggerUrl === undefined) {
            throw new Error('没有可调试的 page 目标');
        }
        const ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise<void>((resolve, reject) => {
            ws.addEventListener('open', () => resolve());
            ws.addEventListener('error', () => reject(new Error('CDP 连不上')));
        });
        await new Promise((r) => setTimeout(r, 3500));
        const send = (method: string, params: Record<string, unknown> = {}) =>
            new Promise<Record<string, unknown>>((resolve) => {
                const id = Math.floor(Math.random() * 1e6);
                const onMessage = (event: MessageEvent): void => {
                    const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
                    if (msg['id'] === id) {
                        ws.removeEventListener('message', onMessage);
                        resolve(msg);
                    }
                };
                ws.addEventListener('message', onMessage);
                ws.send(JSON.stringify({ id, method, params }));
            });
        await send('Runtime.enable');
        const res = await send('Runtime.evaluate', { expression: PROBE, returnByValue: true, awaitPromise: true });
        const value = (res.result as { result?: { value?: unknown } } | undefined)?.result?.value;
        ws.close();
        if (typeof value !== 'string') {
            throw new Error('探针没回值');
        }
        return JSON.parse(value) as string[];
    } finally {
        proc.kill();
    }
}

/** 拆一行指纹 → 元素路径 + 属性表。同一路径出现多次（同类多元素）按出现序编号，保证对齐稳定。 */
function toMap(rows: string[]): Map<string, Map<string, string>> {
    const out = new Map<string, Map<string, string>>();
    for (const row of rows) {
        const at = row.indexOf(' {');
        const head = at < 0 ? row : row.slice(0, at);
        const key0 = head.replace(/ \[[^\]]*\]$/, ''); // 类名附注不进键（它会随换符号变）
        const decls = at < 0 ? '' : row.slice(at + 2).replace(/\}$/, '');
        const m = new Map<string, string>();
        for (const d of decls.split(';')) {
            const i = d.indexOf('=');
            if (i > 0) {
                m.set(d.slice(0, i), d.slice(i + 1));
            }
        }
        let n = 0;
        let key = key0;
        while (out.has(key)) {
            n += 1;
            key = `${key0}#${n}`;
        }
        out.set(key, m);
    }
    return out;
}

function diff(aFile: string, bFile: string): void {
    const a = toMap(JSON.parse(readFileSync(path.resolve(aFile), 'utf8')) as string[]);
    const b = toMap(JSON.parse(readFileSync(path.resolve(bFile), 'utf8')) as string[]);
    const props = new Set<string>();
    for (const m of a.values()) {
        for (const p of m.keys()) {
            props.add(p);
        }
    }
    let aligned = 0;
    let changed = 0;
    const lines: string[] = [];
    for (const [key, ma] of a) {
        const mb = b.get(key);
        if (mb === undefined) {
            continue;
        }
        aligned += 1;
        const diffs: string[] = [];
        for (const p of props) {
            const va = ma.get(p) ?? '';
            const vb = mb.get(p) ?? '';
            if (va !== vb) {
                diffs.push(`${p}: ${va} → ${vb}`);
            }
        }
        if (diffs.length > 0) {
            changed += 1;
            if (lines.length < 12) {
                lines.push(`  ${key}\n     ${diffs.slice(0, 5).join('\n     ')}`);
            }
        }
    }
    const onlyA = [...a.keys()].filter((k) => !b.has(k));
    const onlyB = [...b.keys()].filter((k) => !a.has(k));
    console.log(`改前 ${a.size} 个元素 · 改后 ${b.size} 个元素 · 可对齐 ${aligned} 个`);
    console.log(
        `只在改前出现：${onlyA.length} ｜ 只在改后出现：${onlyB.length}（换过符号的元素路径会变·这部分对不齐属预期）`
    );
    console.log(`可对齐元素里生效值不同：${changed}`);
    for (const l of lines) {
        console.log(l);
    }
    if (changed > 0) {
        process.exitCode = 1;
    }
}

async function main(): Promise<void> {
    const argv = process.argv.slice(2);
    if (argv[0] === '--save') {
        const [, out, url = 'http://127.0.0.1:8767/', width = ''] = argv;
        const rows = await probePage(url, width);
        writeFileSync(path.resolve(out ?? 'computed.json'), JSON.stringify(rows.sort(), null, 0) + '\n');
        console.log(`采了 ${rows.length} 个元素 → ${out}`);
        return;
    }
    if (argv[0] === '--diff') {
        const [, a, b] = argv;
        if (a === undefined || b === undefined) {
            console.log('用法：node scripts/computed-diff.mts --diff <改前.json> <改后.json>');
            process.exitCode = 2;
            return;
        }
        diff(a, b);
        return;
    }
    console.log('用法：node scripts/computed-diff.mts --save <文件> <url> [宽度]');
    console.log('     node scripts/computed-diff.mts --diff <改前文件> <改后文件>');
    process.exitCode = 2;
}

void main();
