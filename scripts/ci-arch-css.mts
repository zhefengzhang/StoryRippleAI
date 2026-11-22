/** 样式件的机械对平（`ci:arch` 的一节）：`var(--x)` 用的自定义属性必须在某份样式件的 `:root` 里声明过。
 *  为什么要有这道：写错一个变量名不会报错、也不会 visibly 崩——边框／描边／颜色会静默消失，
 *  只有肉眼看屏才发现（本轮实测：`--line-strong`、`--accent-soft` 根本不存在，样式照写、界面无感）。
 *  使用时机：`ci-arch.mts` 调 `checkStyleTokens(findings)`；只扫 `packages/ui/src/styles/*.css`。 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const styleDir = 'packages/ui/src/styles';

export interface StyleFinding {
    file: string;
    line: number;
    message: string;
    level: 'error' | 'warn';
}

const declaredRe = /(--[a-z0-9-]+)\s*:/g;
const usedRe = /var\(\s*(--[a-z0-9-]+)/g;

/** 样式件清单（与构建拼接的顺序一致·不在这里的 `.css` 不会被交付，也不该被扫）。 */
function styleFiles(): string[] {
    const dir = path.join(ROOT, styleDir);
    return readdirSync(dir)
        .filter((name) => name.endsWith('.css'))
        .sort()
        .map((name) => `${styleDir}/${name}`);
}

/** 收集 `:root` 块里声明的自定义属性（声明与使用可以跨件·令牌都在 `base.css`）。 */
function declaredTokens(files: readonly string[]): Set<string> {
    const tokens = new Set<string>();
    for (const rel of files) {
        const text = readFileSync(path.join(ROOT, rel), 'utf8');
        for (const match of text.matchAll(declaredRe)) {
            const name = match[1] ?? '';
            if (name !== '') {
                tokens.add(name);
            }
        }
    }
    return tokens;
}

/** 扫每份样式件里用到的 `var(--x)`：没声明过＝错（静默失效的样式只能靠对平拦）。 */
export function checkStyleTokens(findings: StyleFinding[]): void {
    const files = styleFiles();
    const declared = declaredTokens(files);
    for (const rel of files) {
        const text = readFileSync(path.join(ROOT, rel), 'utf8');
        const opened = (text.match(/\{/g) ?? []).length;
        const closed = (text.match(/\}/g) ?? []).length;
        if (opened !== closed) {
            findings.push({
                file: path.join(ROOT, rel),
                line: 1,
                message: `样式件括号不平衡：{ ${opened} 个、} ${closed} 个——后面所有规则会被浏览器丢到一边`,
                level: 'error',
            });
        }
    }
    for (const rel of files) {
        const lines = readFileSync(path.join(ROOT, rel), 'utf8').split('\n');
        for (let index = 0; index < lines.length; index += 1) {
            const line = lines[index] ?? '';
            for (const match of line.matchAll(usedRe)) {
                const name = match[1] ?? '';
                if (name !== '' && !declared.has(name)) {
                    findings.push({
                        file: path.join(ROOT, rel),
                        line: index + 1,
                        message: `样式用了没声明过的自定义属性「${name}」——这条样式会静默失效（在 :root 里补令牌或改用已有令牌）`,
                        level: 'error',
                    });
                }
            }
        }
    }
}
