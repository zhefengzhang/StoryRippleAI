/** 提交流程的分级校验（解决「每刀全批自比太慢」·负责人 2026-12-06 提出）。
 *
 *  实测各段耗时（本机·2026-12-06）：
 *    42 屏全批自比 165 秒／单屏 55 秒 ← 绝对瓶颈
 *    eslint 全量 23.5 秒／4 个文件 9.6 秒（固定启动开销约 7 秒·局部扫描只省 14 秒）。
 *    〔2026-12-07 实测改口〕加了 `--cache` 后同一命令从 21.1 秒降到 **2.8 秒**（命中缓存时），
 *    缓存文件 `.eslintcache` 已在 `.gitignore` 里。下面那一行也走缓存——包括局部扫（多文件时收益最大）。
 *    prettier 全量 8.6 秒／tsc 7.7 秒／ci:arch 3.0 秒／ci:schemas 1.4 秒／build 2.8 秒
 *    〔2026-12-07 实测改口〕加了增量缓存后：eslint 21.1→2.8 秒（命中）／改 1 文件 6.1 秒；
 *    tsc 8.2→2.8 秒（二次）。两者缓存目录（`.eslintcache`／`.tsc-cache/`）都在 `.gitignore` 里。
 *  结论：提速的关键不是砍校验，而是**按改动类型选范围**——工具／闸门／脚本的改动不产生像素变化，
 *  跑自比纯属浪费；改界面也只比相关屏。
 *
 *  跑法：
 *    node scripts/verify-staged.mts          # 快路：按 git 改动自动选（默认·提交前用这一条）
 *    node scripts/verify-staged.mts --full   # 全路：全量 lint＋42 屏全批自比（收口／阶段末用这一条）
 *
 *  分级口径（也写进 AGENTS.md·两处同一份事实以这里为准）：
 *    ① 只改 scripts/ 或 *.mts（闸门、工具、基线本身）＝prettier＋eslint＋tsc＋ci:arch＋build。
 *       不跑自比：这些改动不进界面·像素不可能变（真要证明·抽查一屏即可）。
 *    ② 改了 packages/ui 的样式件或界面件＝上面全部＋**只比相关屏**（按功能域名映射到基线屏名）。
 *    ③ 收口／阶段末＝--full：全量 lint＋42 屏全批自比＋ci:schemas。
 *  闸门必须在**最后一次改动之后**跑（AGENTS.md 那条纪律·上一笔 b483287 就是先跑绿后又改文件）。
 *
 *  限制：这一条不替代 `npm run ci`——它是提交前的快路·`npm run ci`（含 ci:schemas）仍是全绿判据；
 *        屏名映射按目录名猜（`desk/`→desk 屏等），映射不上就退回全批自比（宁可慢、不可漏）。 */
import { execSync } from 'node:child_process';
import path from 'node:path';
import { classifyStyleChange, isStyleOnlyChange, saveBaselineSnapshot, snapshotPath } from './style-change-kind.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

const full = process.argv.includes('--full');

/** 对照集（基线目录）：换过一轮基线就要指到新集·别写死在命令里。
 *  踩过的坑：默认指到旧的 `act-c`（33＋三条动作屏＝42 张），而新加的 `desk-atpanel`／`desk-skillpanel`
 *  不在里面·快路直接报红退出·看上去像像素回归其实是对照集陈了。现默认 `act-t`（48 屏·2026-12-07 重存：把「切片信号化」那一刀之后的状态钉成新基线，
 *  因为它之前 act-m 已陈、每次全批自比都报同样的 9 屏差异、要靠 stash 对照才能辨真假）。
 *  〔换基线的时机〕每次重存基线（`ui-baseline --save`）就把这里的默认值一起改，否则快路会拿旧集比、
 *  报出一堆「像素差 0.0x%」的假回归（实测：拿 act-f 比 act-m 多出 532 个差异像素·desk 三屏全红；
 *  act-m 陈了之后也报 9 屏 0.03～0.04% 的假差异）。 */
const baselineAt = process.argv.indexOf('--baseline');
const baseline = baselineAt >= 0 ? (process.argv[baselineAt + 1] ?? 'tmp/m5/act-t') : 'tmp/m5/act-t';

/** 功能域目录 → 基线屏名（映射不上回空＝退回全批自比）。 */
const screenByDir: readonly { dir: string; screens: readonly string[] }[] = [
    { dir: 'desk', screens: ['desk-', 'desk-railoff', 'desk-notesheet', 'desk-notebox'] },
    { dir: 'read', screens: ['read-'] },
    { dir: 'notes', screens: ['notes-', 'desk-notebox'] },
    { dir: 'body', screens: ['prose-'] },
    { dir: 'plot', screens: ['beats-'] },
    { dir: 'world', screens: ['world-'] },
    { dir: 'assets', screens: ['assets-'] },
    { dir: 'graph', screens: ['graph-'] },
    { dir: 'foreshadow', screens: ['foresh-'] },
    { dir: 'prefs', screens: ['prefs-'] },
    { dir: 'sessions', screens: ['sess-'] },
    { dir: 'shell', screens: ['desk-', 'desk-railoff'] },
    { dir: 'common', screens: ['desk-notebox', 'notes-', 'desk-notesheet'] },
];

function run(label: string, cmd: string, env?: Record<string, string>): void {
    const start = Date.now();
    process.stdout.write(`  ${label.padEnd(26, ' ')} ${cmd}\n`);
    // 只有 ci:schemas 需要把临时目录指进仓（受限沙箱写不进 %TEMP%）；
    // 自比不能跟着继承 TMPDIR——它要在临时目录下建 Chrome profile（见 cdpShots.mts）。
    execSync(cmd, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...(env ?? {}) } });
    console.log(`     ↳ ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

function changedFiles(): string[] {
    const out = execSync('git status --porcelain', { cwd: ROOT, encoding: 'utf8' });
    return out
        .split('\n')
        .map((line) => line.slice(3).trim())
        .filter((one) => one !== '' && !one.startsWith('tmp/'));
}

const files = changedFiles();
// 功能域取法：`packages/ui/src/<域>/…` 的第 4 段·其余按顶层目录名。
// （早先写成 split('/')[2]·对 `packages/ui/src/desk/x.ts` 取到的是 `src`·映射不上就误判成
//  『没改界面』而跳过自比·那是会漏像素回归的 bug·已修。）
const domainOf = (one: string): string => {
    const parts = one.split('/');
    if (parts[0] === 'packages' && parts[1] === 'ui' && parts[2] === 'src') {
        return parts[3] ?? '';
    }
    return parts[0] ?? '';
};
const touched = new Set(files.map(domainOf));
const uiTouched = [...touched].filter((one) => screenByDir.some((row) => row.dir === one));
const onlyScreens = new Set<string>();
for (const one of uiTouched) {
    for (const s of screenByDir.find((row) => row.dir === one)?.screens ?? []) {
        onlyScreens.add(s);
    }
}
const styleOrUiChanged = uiTouched.length > 0;
// 〔样式改动的分级判据〕只改 `*.css.ts` 且选择器集合没变的，是「等价重写」：
// 用级联等价判（便宜、且比像素比更强——它判全部规则），不必跑 48 屏像素比。
// 快照要在 build **之前**存（build 会覆写 dist/app/ui.css）。
const styleOnly = !full && isStyleOnlyChange(files);
const hasSnapshot = styleOnly ? saveBaselineSnapshot() : false;

console.log(
    `校验范围：改动 ${files.length} 个文件·涉及 ${[...touched].join('、') || '无'}${full ? '（--full 全量）' : ''}`
);

const changed = [...new Set(files)];
// prettier 能排版 .json／.md，eslint 只能看 TS——两份目标分开列，否则 `package.json` 会被
// 当成 TS 文件送进 eslint（报一堆 quotes／naming-convention，实测踩到）。
const prettyTargets = full ? '.' : changed.filter((one) => /\.(ts|mts|json|md)$/.test(one)).join(' ') || '.';
const lintTargets = full
    ? 'packages apps scripts'
    : changed.filter((one) => one.endsWith('.ts') || one.endsWith('.mts')).join(' ');

run('prettier', `npx prettier --write ${prettyTargets}`);
run(
    'eslint',
    // `--cache`：未改动的文件直接跳过（实测 21.1 秒 → 2.8 秒）。缓存文件在 `.gitignore` 里。
    // 没有 TS 改动时回全量（`tsc` 与 `ci:arch` 都全量跑，eslint 跟着全量才能与 `ci` 对平）。
    `npx eslint --ext .ts,.mts --cache --cache-location .eslintcache ${lintTargets === '' ? 'packages apps scripts' : lintTargets}`
);
run('tsc', 'npx tsc -p tsconfig.json --noEmit --incremental --tsBuildInfoFile .tsc-cache/tsconfig.tsbuildinfo');
run('build', 'npm run build');
run('ci:arch', 'node scripts/ci-arch.mts');

if (full || styleOrUiChanged) {
    // 先判这次改动是「等价重写」还是「结构改动」。
    const verdict = styleOnly && hasSnapshot ? classifyStyleChange() : null;
    if (verdict !== null) {
        console.log(`  样式改动性质              ${verdict.kind}·${verdict.reason}`);
    }
    if (verdict !== null && verdict.kind === 'equivalent') {
        run('级联等价', `node scripts/css-cascade-eq.mts ${path.relative(ROOT, snapshotPath)} dist/app/ui.css`);
        console.log('  屏自比                     跳过（等价重写·规则表已判完，不必再抽 48 屏看像素）');
    } else {
        const only = full || onlyScreens.size === 0 ? '' : ` --only ${[...onlyScreens].join(',')}`;
        run('屏自比', `node scripts/ui-baseline.mts --check ${baseline} --port 8767${only}`);
    }
} else {
    console.log('  自比                        跳过（本轮没改 packages/ui·像素不可能变）');
}

if (full) {
    run('ci:schemas', 'node scripts/ci-schemas.mts', {
        TMP: './tmp/citmp',
        TMPDIR: './tmp/citmp',
        TEMP: './tmp/citmp',
    });
}
