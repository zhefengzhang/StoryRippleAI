/** 样式族归属普查（M6-2 的判据·可重复跑）：每个共用类族「旧层几条、散在几份过渡件、挂点落在几个域」。
 *
 *  ## 为什么要做成正式工具
 *  M6-2 的刀序完全取决于一个判断：这个族是「真跨屏共用」还是「其实只有一个归属、可以并进那一域」。
 *  凭印象判错过一次（`grid`／`prefs` 当初被登记成跨屏共用，实盘只有一份过渡件＋一个域）。
 *  判据必须是可重跑的脚本，而不是某次会话里的叙述。
 *
 *  ## 两把尺（两条都成立才算单一归属·可以直接搬）
 *  ① 该族的条目只落在**一份**过渡件里——散在多份就意味着同层互压，搬走要连带搬压它的那些；
 *  ② 挂点只出现在**一个**功能域——多域就没有单一归属。
 *  注意 `tab`／`chap`／`stat` 这类：域只有一个，但条目散在 2～5 份过渡件，①不成立，仍归「真共用」。
 *
 *  ## 挂点怎么数（口径要写清）
 *  扫所有产出者（`packages/ui/src` 下非 `styles/`、非 `*.css.ts`，外加 `apps/`）里**行上出现 class 字样**的行，
 *  取该行所有引号串当挂法候选——这样接得住三元分支（`class: ok ? 'act-btn' : 'act-btn act-clear'`）、
 *  `setAttribute('class', …)`、`draggingClass: 'ar-resizing'` 这类配置字段。
 *  这是**故意放宽**的：宁可多判「有挂点」（只会少迁、不会误把多域族当成单一归属）。
 *  产物 `dist/index.html` 里的类也算挂点（域记 `scaffold`）。
 *
 *  跑法：`node scripts/style-ownership.mts`（族名单从 `scripts/literal-allowlist.mts` 的 `sharedWidget`／`shellHost` 读）
 *  限制：只读源码与产物，不改任何文件。 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { sharedWidget, shellHost } from './literal-allowlist.mts';

const ROOT = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(ROOT, 'packages/ui/src');
const stylesDir = path.join(srcDir, 'styles');

function walk(dir: string, skip: readonly string[]): string[] {
    const out: string[] = [];
    for (const name of readdirSync(dir)) {
        if (skip.includes(name)) {
            continue;
        }
        const abs = path.join(dir, name);
        if (statSync(abs).isDirectory()) {
            out.push(...walk(abs, skip));
        } else if (name.endsWith('.ts')) {
            out.push(abs);
        }
    }
    return out;
}

/** 产出者：界面源码（去掉过渡件与屏件样式）＋插件／平台侧。 */
function producers(): string[] {
    const ui = walk(srcDir, ['styles', 'node_modules']).filter((f) => !f.endsWith('.css.ts'));
    const apps = ['platform', 'plugin'].flatMap((one) => {
        const dir = path.join(ROOT, 'apps', one, 'src');
        return statSync(dir, { throwIfNoEntry: false })?.isDirectory() ? walk(dir, ['node_modules']) : [];
    });
    return [...ui, ...apps];
}

interface Mount {
    files: Set<string>;
    doms: Set<string>;
}

/** 一份源码里的挂法候选：按行放宽（见文件头「挂点怎么数」）。 */
function mountsOf(rel: string, text: string, into: Map<string, Mount>): void {
    // 域＝功能目录名：`packages/ui/src/<域>/…` 取第 4 段；`apps/…` 归到 `apps`。
    const dom = rel.startsWith('apps/') ? 'apps' : (rel.split('/')[3] ?? '');
    for (const line of text.split('\n')) {
        if (!/class/i.test(line)) {
            continue;
        }
        for (const g of line.matchAll(/['"`]([^'"`\n]*)['"`]/g)) {
            for (const piece of (g[1] ?? '').replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) {
                if (!/^[a-zA-Z_][\w-]*$/.test(piece)) {
                    continue;
                }
                const rec = into.get(piece) ?? { files: new Set<string>(), doms: new Set<string>() };
                rec.files.add(rel);
                rec.doms.add(dom);
                into.set(piece, rec);
            }
        }
    }
}

/** 旧层里每个类名落在哪几份过渡件、共几条。 */
function legacySpread(): Map<string, { files: Set<string>; entries: number }> {
    const out = new Map<string, { files: Set<string>; entries: number }>();
    for (const name of readdirSync(stylesDir)) {
        if (!name.endsWith('.css.ts')) {
            continue;
        }
        const text = readFileSync(path.join(stylesDir, name), 'utf8');
        for (const m of text.matchAll(/atLegacy\(\s*'([^']+)'/g)) {
            for (const c of [...(m[1] ?? '').matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((x) => x[1] ?? '')) {
                const rec = out.get(c) ?? { files: new Set<string>(), entries: 0 };
                rec.files.add(name);
                rec.entries += 1;
                out.set(c, rec);
            }
        }
    }
    return out;
}

function main(): void {
    const mounted = new Map<string, Mount>();
    for (const file of producers()) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        mountsOf(rel, readFileSync(file, 'utf8'), mounted);
    }
    const htmlPath = path.join(ROOT, 'dist/index.html');
    if (statSync(htmlPath, { throwIfNoEntry: false })?.isFile()) {
        for (const m of readFileSync(htmlPath, 'utf8').matchAll(/class="([^"]*)"/g)) {
            for (const piece of (m[1] ?? '').split(/\s+/)) {
                if (!/^[a-zA-Z_][\w-]*$/.test(piece)) {
                    continue;
                }
                const rec = mounted.get(piece) ?? { files: new Set<string>(), doms: new Set<string>() };
                rec.files.add('dist/index.html');
                rec.doms.add('scaffold');
                mounted.set(piece, rec);
            }
        }
    }

    const spread = legacySpread();
    const rows: { fam: string; entries: number; files: number; doms: string[]; mounts: number }[] = [];
    for (const fam of [...sharedWidget, ...shellHost]) {
        const sp = spread.get(fam);
        if (sp === undefined) {
            continue; // 旧层已找不到＝这一族已迁走或删净（账上应在下一次 ci:arch 里被报成过期）
        }
        const rec = mounted.get(fam);
        rows.push({
            fam,
            entries: sp.entries,
            files: sp.files.size,
            doms: [...(rec?.doms ?? [])].sort(),
            mounts: rec?.files.size ?? 0,
        });
    }
    console.log('族｜旧层条数｜落在几份过渡件｜挂点在几个域｜几个挂点文件');
    for (const r of rows.sort((a, c) => a.files - c.files || a.doms.length - c.doms.length || c.entries - a.entries)) {
        const single = r.files === 1 && r.doms.length === 1;
        console.log(
            `${r.fam.padEnd(13)} ${String(r.entries).padStart(2)} 条 · ${r.files} 件 · 域[${r.doms.join(',')}] · ${r.mounts} 挂点${
                single ? '  ← 单一归属（可搬）' : ''
            }`
        );
    }
    const movable = rows.filter((r) => r.files === 1 && r.doms.length === 1);
    console.log(
        `\n单一归属：${movable.length} 族／${movable.reduce((n, r) => n + r.entries, 0)} 条可搬；其余按跨屏共用留在旧层。`
    );
}

main();
