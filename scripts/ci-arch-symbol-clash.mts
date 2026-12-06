/** 符号名冲突闸门（`ci:arch` 的一节）：从样式件（`*.css.ts`）导入的符号名，不得与同一份功能件里的
 *  某个局部声明（变量／函数／类／参数／catch 绑定）同名。
 *
 *  为什么要有这道（M5-4 换符号期间连犯两次，都不是看一眼能发现的）：
 *  - `shell/railSettings.ts` 里本来就有局部函数 `scanBtn(className, text, title, on)`，屏件又导入了
 *    同名符号 `scanBtn`，于是写成 `scanBtn(scanBtn, '刷新工作区会话', …)`——**参数把自己遮蔽了**，
 *    那枚钮的 class 根本没换过去（当时靠 lint 报「未使用」才发现，但只有恰好未使用才报）。
 *  - `shell/topBar.ts` 里本来就有局部函数 `dropGroup(label, panels, active)`，导入同名符号后
 *    模板串 `` `${tabGroup} ${dropGroup}` `` 插进去的是**函数本身**——类名变成一串函数文本，样式全断。
 *    这种写法 lint 不报，只有自比与实测才看得见（当时 desk 三屏差 0.046%～0.075%）。
 *  判据按「同文件里有同名声明」而不是「同名出现」：出现多半就是符号自己的用法（第一版这么写误报 197 条）。
 *  修法就是给导入起别名（`scanBtn as scanBtnCls`、`caret as caretCls`）——仓里已有写法。
 *
 *  使用时机：`ci-arch.mts` 调 `checkStyleSymbolClashes(files, findings)`。
 *  限制：正则级扫描（与 `ci-arch.mts` 取 import 说明符同一口径·不做 AST）：注释与字符串里的同名不算，
 *        模板串里的 `${…}` 要算（遮蔽就发生在插值里）；极端动态写法（`window['x']`）不在射程内。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';

/** 一条 import 语句：抓默认／具名／命名空间三种形态的本地绑定名。 */
const importRe = /import\s+([^'"]+?)\s+from\s+['"]([^'"]+)['"]/g;

/** 抹掉一行里的所有字符但保留换行（行号要对齐）。 */
function blankKeepLines(chunk: string): string {
    return chunk.replace(/[^\n]/g, ' ');
}

/** `import { a as b, c }` 里的本地名＝`as` 之后的那个，没有 `as` 就是本身。 */
function localNames(clause: string): string[] {
    const names: string[] = [];
    const braces = /\{([^}]*)\}/.exec(clause);
    if (braces !== null) {
        for (const part of (braces[1] ?? '').split(',')) {
            const bits = part
                .trim()
                .split(/\s+as\s+/)
                .map((s) => s.trim())
                .filter((s) => s !== '' && s !== 'type');
            const local = bits.length > 1 ? (bits[bits.length - 1] ?? '') : (bits[0] ?? '');
            if (local !== '') {
                names.push(local);
            }
        }
    }
    const head = clause.replace(/\{[^}]*\}/g, '').trim();
    const star = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(head);
    if (star !== null) {
        names.push(star[1]!);
    } else if (/^[A-Za-z_$][\w$]*$/.test(head)) {
        names.push(head);
    }
    return names;
}

/** 剔掉注释与字符串字面量（模板串里的 `${…}` 保留：那是真代码）。返回值按等量空白替换，行号不变。 */
function stripCommentsAndStrings(text: string): string {
    let out = '';
    let i = 0;
    while (i < text.length) {
        const two = text.slice(i, i + 2);
        if (two === '//') {
            const nl = text.indexOf('\n', i);
            i = nl < 0 ? text.length : nl;
            continue;
        }
        if (two === '/*') {
            const end = text.indexOf('*/', i + 2);
            const stop = end < 0 ? text.length : end + 2;
            out += blankKeepLines(text.slice(i, stop));
            i = stop;
            continue;
        }
        const quote = text[i];
        if (quote === '"' || quote === "'" || quote === '`') {
            let j = i + 1;
            while (j < text.length) {
                if (text[j] === '\\') {
                    j += 2;
                    continue;
                }
                if (text[j] === quote) {
                    break;
                }
                j += 1;
            }
            out += quote;
            for (const piece of text.slice(i + 1, j).split(/(\$\{[^}]*\})/)) {
                out += piece.startsWith('${') ? piece : blankKeepLines(piece);
            }
            out += quote;
            i = j + 1;
            continue;
        }
        out += quote;
        i += 1;
    }
    return out;
}

/** 一份文件里的局部声明名 → 首次出现的行号。 */
function declaredNames(text: string): Map<string, number> {
    const at = (offset: number): number => text.slice(0, offset).split('\n').length;
    const out = new Map<string, number>();
    const take = (re: RegExp, group: number): void => {
        for (const match of text.matchAll(re)) {
            const name = match[group] ?? '';
            if (name !== '' && !out.has(name)) {
                out.set(name, at(match.index ?? 0));
            }
        }
    };
    take(/\bfunction\s+([A-Za-z_$][\w$]*)/g, 1);
    take(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g, 1);
    take(/\bclass\s+([A-Za-z_$][\w$]*)/g, 1);
    take(/\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g, 1);
    // 参数表：`(a, b)`／`(a: T, b: U)`／`({ x, y })`／解构·只吃括号里没有嵌套括号的那一段。
    for (const match of text.matchAll(/\(([^(){}[\]]*)\)\s*(?::[^;{]{0,400}?)?\s*(?:=>|\{)/g)) {
        for (const piece of (match[1] ?? '').split(',')) {
            const name = /([A-Za-z_$][\w$]*)/.exec(piece)?.[1] ?? '';
            if (name !== '' && !out.has(name)) {
                out.set(name, at(match.index ?? 0));
            }
        }
    }
    // 箭头函数单参数：`x => {…}`／`x => expr`。
    take(/\(\s*([A-Za-z_$][\w$]*)\s*\)\s*=>/g, 1);
    take(/(^|[\s(,])([A-Za-z_$][\w$]*)\s*=>/g, 2);
    return out;
}

/** 样式件导出的符号名与同文件里的局部声明同名＝遮蔽风险。 */
export function checkStyleSymbolClashes(files: readonly string[], findings: StyleFinding[]): void {
    for (const file of files) {
        if (!file.endsWith('.ts') || file.endsWith('.css.ts') || file.endsWith('.d.ts')) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        const cssNames = new Set<string>();
        for (const match of text.matchAll(importRe)) {
            const specifier = match[2] ?? '';
            // 只认样式件：vanilla-extract 的导入写 `…\/xxx.css`（不带 `.ts`）。
            if (!/\.css$/.test(specifier)) {
                continue;
            }
            for (const name of localNames(match[1] ?? '')) {
                cssNames.add(name);
            }
        }
        if (cssNames.size === 0) {
            continue;
        }
        // 先把 import 整块抹掉：符号自己的声明不该算冲突。
        const noImports = text.replace(importRe, (chunk) => blankKeepLines(chunk));
        const declared = declaredNames(stripCommentsAndStrings(noImports));
        for (const name of cssNames) {
            const line = declared.get(name);
            if (line === undefined) {
                continue;
            }
            findings.push({
                file: path.resolve(file),
                line,
                message:
                    `从样式件导入的符号「${name}」与同文件里的一个局部声明（变量／函数／参数）同名·会被遮蔽·` +
                    '挂 class 或拼选择器时拿到的就不是类名（实测犯过两次：scanBtn、dropGroup）。' +
                    `给导入起别名（如 ${name} as ${name}Cls）`,
                level: 'error',
            });
        }
    }
}
