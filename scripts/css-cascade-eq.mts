/** 级联等价对照：比较两份 `ui.css` 的「（层, 媒体条件, 选择器, 属性) → 最终生效值」键表。
 *
 *  ## 什么时候用它（适用边界·实测摸清）
 *  适用于**选择器不变**的改动：删重复副本、把规则从一处写法改成另一处写法、层改名。
 *  这类改动的正确判据不是像素对照而是「整张规则表里没有任何一条属性的最终生效值变化」——
 *  它比全批自比便宜，也更强（像素对照只证明采到的那几屏没变，这里判的是全部规则）。
 *  **换符号时不适用**：键里含选择器，类名换成哈希后必然错位（实测 M6-2 那一刀：67 个键消失、85 个新增、
 *  同键不同值 0）。那种改动要用 `scripts/computed-diff.mts` 按渲染出来的元素比。
 *
 *  ## 为什么不复用 `css-cascade.mts` 的 `parseRules`
 *  它只给 `sel`/`decl` 两块文本、会跳过 `@layer` 头，拿不到层归属；而层正是胜负的一半
 *  （未分层的规则永远压过任何具名层·见 `scripts/buildCss.mts`）。
 *
 *  跑法：`node scripts/css-cascade-eq.mts <改前 ui.css> <改后 ui.css>`
 *  读数：只在改前出现的键／只在改后出现的键／同键不同值。三者为 0 ＝级联等价（退出码 0）。
 *  口径：同键按产物里最后一次出现算（层与特异性相同时后写覆盖前写）；`@media` 里的规则当成不同的键。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

interface Entry {
    value: string;
    times: number;
}

/** 按行扫一份产物：跟踪 `@layer` 与 `@media` 的嵌套，把每条声明收成 `层|媒体|选择器|属性` → 值。 */
function effective(abs: string): Map<string, Entry> {
    const out = new Map<string, Entry>();
    const stack: string[] = [];
    let sel = '';
    for (const raw of readFileSync(abs, 'utf8').split('\n')) {
        const line = raw.trim();
        if (line === '' || line.startsWith('/*') || line.startsWith('#')) {
            continue;
        }
        if (line.startsWith('@layer') && !line.endsWith('{')) {
            continue; // 层序声明行（`@layer a;`）
        }
        if (line.startsWith('@') && line.endsWith('{')) {
            const head = line.slice(0, -1).trim();
            stack.push(head.startsWith('@layer') ? head.slice('@layer'.length).trim() : head);
            sel = '';
            continue;
        }
        if (line === '}' || line === '};') {
            if (stack.length > 0 && !line.endsWith(';')) {
                stack.pop();
            }
            sel = '';
            continue;
        }
        if (line.endsWith('{')) {
            sel = line.slice(0, -1).replace(/\s+/g, ' ').trim();
            continue;
        }
        const closes = line.endsWith('}'); // 块尾与声明同一行（`padding: 0; }`）
        const stmt = closes ? line.slice(0, -1).trim() : line;
        const colon = stmt.indexOf(':');
        if (colon > 0 && sel !== '') {
            const prop = stmt.slice(0, colon).trim().toLowerCase();
            const value = stmt
                .slice(colon + 1)
                .replace(/;$/, '')
                .replace(/\s+/g, ' ')
                .trim();
            if (prop !== '' && !prop.startsWith('--')) {
                const key = `${stack.filter((s) => s.startsWith('@layer')).join(',')}|${stack
                    .filter((s) => s.startsWith('@media'))
                    .join(',')}|${sel}|${prop}`;
                const prev = out.get(key);
                out.set(key, { value, times: (prev?.times ?? 0) + 1 });
            }
        }
        if (closes) {
            sel = '';
        }
    }
    return out;
}

function main(): void {
    const [before = '', after = ''] = process.argv.slice(2);
    if (before === '' || after === '') {
        console.log('用法：node scripts/css-cascade-eq.mts <改前 ui.css> <改后 ui.css>');
        process.exitCode = 2;
        return;
    }
    const a = effective(path.resolve(before));
    const b = effective(path.resolve(after));
    const onlyA: string[] = [];
    const onlyB: string[] = [];
    const diff: string[] = [];
    for (const [key, ra] of a) {
        const rb = b.get(key);
        if (rb === undefined) {
            onlyA.push(`${key}=${ra.value}`);
            continue;
        }
        if (ra.value !== rb.value) {
            diff.push(`${key}：${ra.value} → ${rb.value}`);
        }
    }
    for (const [key, rb] of b) {
        if (!a.has(key)) {
            onlyB.push(`${key}=${rb.value}`);
        }
    }
    console.log(`改前 ${a.size} 个键 · 改后 ${b.size} 个键`);
    console.log(`只在改前出现：${onlyA.length}${onlyA.length === 0 ? '' : ` → ${onlyA.slice(0, 8).join(' ｜ ')}`}`);
    console.log(`只在改后出现：${onlyB.length}${onlyB.length === 0 ? '' : ` → ${onlyB.slice(0, 8).join(' ｜ ')}`}`);
    console.log(`同键不同值：${diff.length}${diff.length === 0 ? '' : ` → ${diff.slice(0, 8).join(' ｜ ')}`}`);
    if (onlyA.length === 0 && onlyB.length === 0 && diff.length === 0) {
        console.log('级联等价：没有任何一条属性的最终生效值变化。');
    } else {
        console.log('注意：换符号的改动会让键错位·那种改动要用 scripts/computed-diff.mts 按元素比。');
        process.exitCode = 1;
    }
}

main();
