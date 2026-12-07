/** 字面量白名单账的机械执行（`ci:arch` 的一节·M5-5 收尾判据）。
 *  为什么要有这一道：旧层（`packages/ui/src/styles/`）里保持字面量的选择器，要么本来就该保持
 *  （静态骨架／跨屏共用／状态短名），要么是没迁完。没有一张账，就分不清「刻意保留」与「漏迁」，
 *  也拦不住以后新引入的耦合。登记项与分组理由见 `./literal-allowlist.mts`。
 *  两个方向都查：① 旧层出现账上没有的字面量＝error（只减不增·要改或要登记）；
 *  ② 账上的条目在旧层已经找不到＝warn（那一族已迁走或删净·条目该摘掉·账本身也不能堆过期豁免）。
 *  使用时机：`ci-arch.mts` 调 `checkLiteralAllowlist(files, findings)`。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';
import { allowlistSets, groupOf } from './literal-allowlist.mts';

const ROOT = path.resolve(import.meta.dirname, '..');
const legacyDir = 'packages/ui/src/styles';

/** 骨架名的真值：从声明件源码扫 `export const hostClass/hostId` 两块（键 → 值）。
 *  不 import 那份 TS：闸门跑在 node 直载下，而它属于界面侧。扫描器只看文本。 */
function readHostNames(): { hostClassName: Record<string, string>; hostIdName: Record<string, string> } {
    const out: { hostClassName: Record<string, string>; hostIdName: Record<string, string> } = {
        hostClassName: {},
        hostIdName: {},
    };
    try {
        const text = readFileSync(path.join(ROOT, 'packages/ui/src/shell/scaffold.ts'), 'utf8');
        for (const [mark, target] of [
            ['export const hostClass', out.hostClassName],
            ['export const hostId', out.hostIdName],
        ] as const) {
            const at = text.indexOf(mark);
            if (at < 0) {
                continue;
            }
            const seg = text.slice(at, text.indexOf('} as const;', at));
            for (const m of seg.matchAll(/(\w+):\s*'([\w-]*)'/g)) {
                const key = m[1] ?? '';
                const value = m[2] ?? '';
                if (key !== '' && value !== '') {
                    target[key] = value;
                }
            }
        }
    } catch {
        // 读不到就回空表（下面会把 `${…}` 原样留着，闸门报未知 token）。
    }
    return out;
}

const { hostClassName, hostIdName } = readHostNames();

/** `atLegacy()` 的选择器：三种引号都要接——M6-1c 之后骨架选择器改写成了
 *  `` atLegacy(`.${hostClass.top},#${hostId.rail}`, …) `` 这种模板串，只匹引号串会让它们
 *  整个扫不到、账上对应条目反而全变成「过期」。 */
const callRe = /atLegacy\(\s*(['"`])((?:\\.|(?!\1)[\s\S])*)\1/g;
const classRe = /\.([a-zA-Z_][\w-]*)/g;
const idRe = /#([a-zA-Z_][\w-]*)/g;
const attrRe = /\[\s*([a-zA-Z-]+)/g;

/** 模板串里的插值 → 真名：`${hostClass.top}` 囥 `top`、`${hostId.rail}` 囥 `airail`。
 *  骨架名的真值在 `shell/scaffold.ts`，这里按名字映射而不是手写第二份。
 *  没声明过的键（写错了）原样留，让闸门把它当未知 token 报出。 */
function resolveInterpolation(name: string): string {
    const m = /^(?:hostClass|hostId)\.([A-Za-z0-9_$]+)$/.exec(name.trim());
    if (m === null) {
        return name;
    }
    const key = m[1] ?? '';
    const table: Record<string, string> = { ...hostClassName, ...hostIdName };
    return table[key] ?? name;
}

interface Seen {
    line: number;
    selector: string;
}

/** 扫旧层全部 `atLegacy()` 选择器，按 kinds 收字面量 token（类／id／属性）。 */
function scanLegacy(files: readonly string[]): {
    byKind: Map<string, Map<string, Seen>>;
    scanned: number;
} {
    const byKind = new Map<string, Map<string, Seen>>([
        ['类', new Map()],
        ['id', new Map()],
        ['属性', new Map()],
    ]);
    let scanned = 0;
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (!rel.startsWith(`${legacyDir}/`) || !rel.endsWith('.css.ts')) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        for (const match of text.matchAll(callRe)) {
            scanned += 1;
            // 先把 `${…}` 换成真名再扫类／id／属性——否则模板串里的选择器一条都扫不到。
            const selector = (match[2] ?? '')
                .replace(/\\\s*\n\s*/g, ' ')
                .replace(/\$\{([^}]*)\}/g, (_one: string, expr: string) => resolveInterpolation(expr));
            const line = text.slice(0, match.index).split('\n').length;
            const put = (kind: string, re: RegExp) => {
                const bucket = byKind.get(kind)!;
                for (const m of selector.matchAll(re)) {
                    const name = m[1] ?? '';
                    if (name !== '' && !bucket.has(name)) {
                        bucket.set(name, { line, selector });
                    }
                }
            };
            put('类', classRe);
            put('id', idRe);
            put('属性', attrRe);
        }
    }
    return { byKind, scanned };
}

export function checkLiteralAllowlist(files: readonly string[], findings: StyleFinding[]): void {
    const allowed = allowlistSets();
    const { byKind } = scanLegacy(files);

    // ① 旧层有、账上没有＝未登记的保留字面量（或新引入的耦合）。
    for (const [kind, bucket] of byKind) {
        const allowedSet = kind === '类' ? allowed.names : kind === 'id' ? allowed.ids : allowed.attrs;
        for (const [name, seen] of bucket) {
            if (allowedSet.has(name)) {
                continue;
            }
            findings.push({
                file: path.join(ROOT, `${legacyDir}/…`),
                line: seen.line,
                message:
                    `旧层选择器「${seen.selector.slice(0, 56)}」里的${kind}「${kind === '属性' ? '[' : kind === 'id' ? '#' : '.'}${name}」` +
                    '不在字面量账里——按口径它要么该换成屏件符号／并入设计系统，要么确实是刻意保留·' +
                    '那就进 scripts/literal-allowlist.mts 登记一条并写明为什么（只减不增）',
                level: 'error',
            });
        }
    }

    // ② 账上有、旧层已找不到＝过期条目（账本身也要只减不增）。
    const present = new Set<string>();
    for (const bucket of byKind.values()) {
        for (const name of bucket.keys()) {
            present.add(name);
        }
    }
    const listed = new Set<string>([...allowed.names, ...allowed.ids, ...allowed.attrs]);
    for (const name of listed) {
        if (present.has(name)) {
            continue;
        }
        findings.push({
            file: path.join(ROOT, 'scripts/literal-allowlist.mts'),
            line: 1,
            message:
                `账上的「${name}」（组：${groupOf(name) || '?'}）在旧层已经找不到对应选择器·` +
                '条目过期了：那一族要么已迁走（从账上摘掉），要么整条已删（同样摘掉）',
            level: 'warn',
        });
    }
}
