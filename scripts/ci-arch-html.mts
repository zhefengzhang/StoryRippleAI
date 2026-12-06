/** 「壳页必须是生成物」闸门（M6-1·`ci:arch` 的一节）：界面源码里不得再有手写的 `.html`，
 *  而产物 `dist/index.html` 必须存在、新鲜，且与骨架声明对平。
 *
 *  ## 为什么要有这一道
 *  M6-1 把壳骨架收进 `packages/ui/src/shell/scaffold.ts`、`index.html` 改成出码产物。
 *  如果只是「出码不再读手写文件」而那个文件还留在仓里，就会出现两份骨架：声明一份、死文件一份，
 *  而后者看着像真源（改它不生效、也不会有人报警）。这一道把「只有一份」变成机械判据。
 *
 *  ## 判据
 *  ① `packages/**` 与 `apps/**` 下出现任何 `.html` → **error**（壳页只能由声明生成）。
 *  ② 产物 `dist/index.html` 缺失 → **error**（出码没跑或没生成壳页）。
 *  ③ 产物比源码旧 → **warn**（下面的对平不采信）。
 *  ④ 声明导出的每个骨架 class／id 都要在产物里出现；产物 `<body>` 上的态属性要在声明里、
 *     且取值在声明的名单内（M6-3：取值真源在 TS，不再散在 HTML）→ **error**。
 *
 *  ## 为什么不 import 那份声明
 *  闸门跑在 node 直载下，而 `scaffold.ts` 属于界面侧（它会跟着进包）。这里按 `name: 'value'` 的
 *  形状扫它的源码文本——判的是「声明里写了什么名字」，不需要执行它。
 *
 *  使用时机：`ci-arch.mts` 调 `checkShellPageIsGenerated(files, findings)`。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';

const ROOT = path.resolve(import.meta.dirname, '..');
const scaffoldPath = path.join(ROOT, 'packages/ui/src/shell/scaffold.ts');
const distHtml = path.join(ROOT, 'dist/index.html');

/** 取声明里某个导出块的文本（从标记到 `} as const;`）。 */
function blockOf(text: string, mark: string): string {
    const at = text.indexOf(mark);
    if (at < 0) {
        return '';
    }
    const rest = text.slice(at);
    const end = rest.indexOf('} as const;');
    return end < 0 ? rest.slice(0, 4000) : rest.slice(0, end + 11);
}

interface Declared {
    classes: Set<string>;
    ids: Set<string>;
    /** body 上三个态属性 → 取值名单。 */
    states: Map<string, string[]>;
}

function readDeclaration(): Declared | null {
    if (!existsSync(scaffoldPath)) {
        return null;
    }
    const text = readFileSync(scaffoldPath, 'utf8');
    const classes = new Set<string>();
    const ids = new Set<string>();
    const states = new Map<string, string[]>();
    for (const m of blockOf(text, 'export const hostClass').matchAll(/:\s*'([\w-]*)'/g)) {
        const v = m[1] ?? '';
        if (v !== '') {
            classes.add(v);
        }
    }
    for (const m of blockOf(text, 'export const hostId').matchAll(/:\s*'([\w-]+)'/g)) {
        ids.add(m[1] ?? '');
    }
    for (const m of blockOf(text, 'export const bodyState').matchAll(/attr:\s*'([\w-]+)',\s*values:\s*\[([^\]]*)\]/g)) {
        const attr = m[1] ?? '';
        const values = (m[2] ?? '')
            .split(',')
            .map((s) => s.trim().replace(/^'|'$/g, ''))
            .filter((s) => s !== '');
        if (attr !== '' && values.length > 0) {
            states.set(attr, values);
        }
    }
    return { classes, ids, states };
}

/** 自己扫 packages／apps 下的 `.html`（`ci-arch` 的 collectFiles 只收 .ts/.mts/.css·靠它永远看不到 HTML）。 */
function findHtmlSources(dirAbs: string, into: string[]): void {
    if (!existsSync(dirAbs)) {
        return;
    }
    for (const name of readdirSync(dirAbs)) {
        if (name === 'node_modules' || name === 'dist' || name === 'schemas') {
            continue;
        }
        const abs = path.join(dirAbs, name);
        if (statSync(abs).isDirectory()) {
            findHtmlSources(abs, into);
        } else if (name.endsWith('.html')) {
            into.push(abs);
        }
    }
}

export function checkShellPageIsGenerated(files: readonly string[], findings: StyleFinding[]): void {
    // ① 界面源码里不得再有手写 HTML。
    const htmlSources: string[] = [];
    findHtmlSources(path.join(ROOT, 'packages'), htmlSources);
    findHtmlSources(path.join(ROOT, 'apps'), htmlSources);
    for (const file of htmlSources) {
        findings.push({
            file,
            line: 1,
            message:
                '界面源码里出现了手写 HTML·壳页只能由骨架声明生成（`packages/ui/src/shell/scaffold.ts`＋`scripts/buildHtml.mts`）·' +
                '要加区域就改声明·不要手写 HTML（否则两份骨架并存·死文件看着像真源）',
            level: 'error',
        });
    }

    const declared = readDeclaration();
    if (declared === null) {
        findings.push({
            file: scaffoldPath,
            line: 1,
            message: '找不到骨架声明件 `packages/ui/src/shell/scaffold.ts`（壳页的真源·M6-1 立的）',
            level: 'error',
        });
        return;
    }
    if (!existsSync(distHtml)) {
        findings.push({
            file: distHtml,
            line: 1,
            message: '没有产物壳页 `dist/index.html`（先 `npm run build`·这一节按产物判「骨架对平」）',
            level: 'error',
        });
        return;
    }
    // ③ 新鲜度。
    let newestSrc = 0;
    for (const file of files) {
        if (!file.endsWith('.ts') && !file.endsWith('.mts')) {
            continue;
        }
        try {
            newestSrc = Math.max(newestSrc, statSync(file).mtimeMs);
        } catch {
            // 读不到就跳过这个文件。
        }
    }
    if (statSync(distHtml).mtimeMs < newestSrc) {
        findings.push({
            file: distHtml,
            line: 1,
            message: '产物壳页比源码旧（先 `npm run build`·下面的骨架对平不采信）',
            level: 'warn',
        });
        return;
    }

    const html = readFileSync(distHtml, 'utf8');
    // ④ 声明里的每个骨架 class／id 都要在产物里出现。
    for (const name of declared.classes) {
        if (!new RegExp(`class="[^"]*\\b${name}\\b`).test(html)) {
            findings.push({
                file: distHtml,
                line: 1,
                message: `骨架声明里的类名「.${name}」在产物壳页里找不到（生成器与声明对不平·或这一项已不该挂在骨架上）`,
                level: 'error',
            });
        }
    }
    for (const name of declared.ids) {
        if (!html.includes(`id="${name}"`)) {
            findings.push({
                file: distHtml,
                line: 1,
                message: `骨架声明里的 id「#${name}」在产物壳页里找不到（生成器与声明对不平·或这一项已不该挂在骨架上）`,
                level: 'error',
            });
        }
    }
    // ④ 另一半：产物 `<body>` 上的态属性必须在声明里，且取值在名单内。
    const bodyTag = /<body([^>]*)>/.exec(html)?.[1] ?? '';
    for (const m of bodyTag.matchAll(/([\w-]+)="([^"]*)"/g)) {
        const attr = m[1] ?? '';
        const value = m[2] ?? '';
        if (!/^data-/.test(attr)) {
            continue;
        }
        const values = declared.states.get(attr);
        if (values === undefined) {
            findings.push({
                file: distHtml,
                line: 1,
                message: `产物壳页 body 上的态属性「${attr}」不在骨架声明里（态契约的真源是 bodyState·要加就在声明里加）`,
                level: 'error',
            });
            continue;
        }
        if (!values.includes(value)) {
            findings.push({
                file: distHtml,
                line: 1,
                message:
                    `产物壳页 body 上的「${attr}="${value}"」不在声明的取值名单里（${values.join('／')}）` +
                    '·取值真源在 scaffold.ts 的 bodyState',
                level: 'error',
            });
        }
    }
}
