/** 孤立类名闸门（`ci:arch` 的一节）：产出者挂上的类名，在装配产物里没有任何规则以它为选择器。
 *  与 `ci-arch-dead-ref.mts` 互为反向：那一道看「旧层里的选择器有没有人挂」，这一道看
 *  「挂上去的类名有没有人给样式」。登记项与分组理由见 `./orphan-allowlist.mts`。
 *  两个方向都查：① 挂得上、产物里无样式、且不在账上 → **warn**（多半是半符号化遗留：样式件换成符号、
 *  产出者还写字面量·2026-12-06 的文档抽屉缺陷就是这么来的）；② 账上条目在挂法里已找不到 → **warn**
 *  （那一族已收干净·条目该摘）。
 *  为什么是 warn 不是 error：孤立类名不一定错（多数是语义标记／定位钩子），要人看一眼定性；
 *  但它必须被说出来，不能像上一版那样静默存在。
 *  使用时机：`ci-arch.mts` 调 `checkOrphanClasses(files, findings)`；需要 `dist/app/ui.css` 是新鲜的
 *  （出码器刚跑过）·产物缺失或比源码旧时这一节跳过并报一条 warn 说明原因。 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';
import { orphanAllowlist, orphanNames } from './orphan-allowlist.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 挂法（与失效引用闸门同一套形状·一律不跳行·见那里的注释）。 */
const mountRes: readonly RegExp[] = [
    /class\s*=\s*(?:"([^"\n]*)"|'([^'\n]*)')/g,
    /className\s*=\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`)/g,
    /classList\.(?:add|toggle|remove|contains)\(\s*(?:"([^"\n]*)"|'([^'\n]*)')/g,
    /class\s*:\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`)/g,
    /setAttribute\(\s*['"]class['"]\s*,\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`)/g,
    /[a-zA-Z][\w$]*[cC]lass\w*\s*:\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`)/g,
    /\brailIcon\(\s*(?:["']([^"'\n]+)["'`])/g,
];

function stripComments(text: string): string {
    return text
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:'"`\\])\/\/(?!\/)[^\n]*/g, '$1');
}

/** 去插值：未闭合的 `${`（嵌套反引号把捕获截断时会出现）丢掉后半段·否则变量名会被当类名。 */
function norm(s: string): string {
    const open = s.lastIndexOf('${');
    const close = s.lastIndexOf('}');
    const head = open >= 0 && open > close ? s.slice(0, open) : s;
    return head.replace(/\$\{[^}]*\}/g, ' ').replace(/['"`]/g, ' ');
}

/** 从一处挂法串里拆出合法类名（拼接片段与未闭合插值都剔掉）。 */
function piecesOfMount(group: string): string[] {
    return norm(group)
        .split(/\s+/)
        .filter((piece) => /^[a-zA-Z_][\w-]*$/.test(piece) && !piece.endsWith('-'));
}

function collectMounted(files: readonly string[]): Map<string, string> {
    const out = new Map<string, string>();
    const put = (name: string, at: string): void => {
        if (!out.has(name)) {
            out.set(name, at);
        }
    };
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        // 样式件自己不算挂法（那里写的是选择器·不是挂法）。
        if (rel.includes('/styles/') || rel.endsWith('.css.ts')) {
            continue;
        }
        if (!rel.startsWith('packages/ui/') && !rel.startsWith('apps/')) {
            continue;
        }
        collectFromFile(readFileSync(file, 'utf8'), rel, put);
    }
    return out;
}

function collectFromFile(text0: string, rel: string, put: (n: string, at: string) => void): void {
    const text = stripComments(text0);
    for (const re of mountRes) {
        re.lastIndex = 0;
        for (const match of text.matchAll(re)) {
            for (const group of [match[1], match[2], match[3]]) {
                if (typeof group !== 'string') {
                    continue;
                }
                const line = text.slice(0, match.index ?? 0).split('\n').length;
                for (const piece of piecesOfMount(group)) {
                    put(piece, `${rel}:${line}`);
                }
            }
        }
    }
    // 条件赋值按行接（`b.className = cond ? A : 'scroll'` 里每个字串都算）。
    text.split('\n').forEach((line, i) => {
        if (!/\b(?:className|classList)\s*=/.test(line)) {
            return;
        }
        for (const m of line.matchAll(/['"`]([^'"`]*)['"`]/g)) {
            for (const piece of piecesOfMount(m[1] ?? '')) {
                put(piece, `${rel}:${i + 1}`);
            }
        }
    });
}

export function checkOrphanClasses(files: readonly string[], findings: StyleFinding[]): void {
    const cssPath = path.join(ROOT, 'dist/app/ui.css');
    if (!existsSync(cssPath)) {
        findings.push({
            file: cssPath,
            line: 1,
            message: '孤立类名判据跳过：没有装配产物（先 `npm run build` 再跑闸门）',
            level: 'warn',
        });
        return;
    }
    // 产物比源码旧就别采信（跟 ci-arch-css 的新鲜度口径一致）。
    let newestSrc = 0;
    for (const file of files) {
        if (!file.endsWith('.ts') && !file.endsWith('.css.ts')) {
            continue;
        }
        try {
            newestSrc = Math.max(newestSrc, statSync(file).mtimeMs);
        } catch {
            // 读不到就跳过这个文件。
        }
    }
    if (statSync(cssPath).mtimeMs < newestSrc) {
        findings.push({
            file: cssPath,
            line: 1,
            message: '孤立类名判据跳过：装配产物比源码旧（先 `npm run build`）',
            level: 'warn',
        });
        return;
    }

    const css = readFileSync(cssPath, 'utf8');
    const styled = new Set<string>();
    for (const m of css.matchAll(/\.([a-zA-Z_][\w-]*)/g)) {
        styled.add(m[1] ?? '');
    }

    const mounted = collectMounted(files);
    const allowed = orphanNames();

    for (const [name, where] of mounted) {
        if (styled.has(name) || allowed.has(name)) {
            continue;
        }
        findings.push({
            file: where.split(':')[0] ?? where,
            line: Number((where.split(':')[1] ?? '1').replace(/\D.*$/, '')) || 1,
            message:
                `挂上去的类名「.${name}」在装配产物里没有任何规则以它为选择器（孤立类名）——` +
                '多半是半符号化遗留：样式件已换成符号、这里还在写字面量。要么改成屏件符号／补样式，' +
                '要么进 scripts/orphan-allowlist.mts 登记一条并写清属于哪类（只减不增）',
            level: 'warn',
        });
    }

    // 账上条目在挂法里已找不到＝过期（那一族已经收干净·条目该摘）。
    for (const row of orphanAllowlist) {
        if (mounted.has(row.name)) {
            continue;
        }
        findings.push({
            file: path.join(ROOT, 'scripts/orphan-allowlist.mts'),
            line: 1,
            message: `孤立类名账上的「${row.name}」（类：${row.kind}）在挂法里已经找不到·条目过期了：摘掉`,
            level: 'warn',
        });
    }
}
