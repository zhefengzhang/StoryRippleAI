/** 样式件的机械对平（`ci:arch` 的一节）：`var(--x)` 用的自定义属性要么在某份样式件的 `:root` 里声明过，
 *  要么在界面代码里由 JS 现设（`style.setProperty('--x', …)`这类排版／几何量）。
 *  为什么要有这道：写错一个变量名不会报错、也不会 visibly 崩——边框／描边／颜色会静默消失，
 *  只有肉眼看屏才发现（实测：`--line-strong`、`--accent-soft` 根本不存在，样式照写、界面无感）。
 *  逐字节移植件（`legacy-*.css`＝旧 `layer.css` 原样搬进来·改一个字节就破坏像素一致）里的未声明变量记 warn：
 *  它不是写错的变量名，而是对应行为还没迁过来（那一屏对照时补 JS 设值·靠像素比对追，不靠这里拦）。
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
const setPropRe = /setProperty\(\s*['"](--[a-z0-9-]+)['"]/g;

/** 逐字节移植件的名字前缀（旧样式原样搬·不在这里追自家写错的变量名）：
 *  `legacy-*`＝旧 `layer.css` 拆三件、`shell-legacy-*`＝旧外壳基础 CSS（`tools/platform_page.py` 的 CSS 串）拆两件。 */
function isPortedPiece(rel: string): boolean {
    return rel.includes('/styles/legacy-') || rel.includes('/styles/shell-legacy-');
}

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

/** 界面代码里由 JS 现设的自定义属性（排版档位、几何尺寸这类运行期量）＝也算声明。 */
function runtimeTokens(): Set<string> {
    const tokens = new Set<string>();
    const dir = path.join(ROOT, 'packages/ui/src');
    const walk = (at: string): void => {
        for (const entry of readdirSync(at, { withFileTypes: true })) {
            const abs = path.join(at, entry.name);
            if (entry.isDirectory()) {
                walk(abs);
            } else if (entry.name.endsWith('.ts')) {
                for (const match of readFileSync(abs, 'utf8').matchAll(setPropRe)) {
                    const name = match[1] ?? '';
                    if (name !== '') {
                        tokens.add(name);
                    }
                }
            }
        }
    };
    walk(dir);
    return tokens;
}

/** 扫每份样式件里用到的 `var(--x)`：没声明过＝错（静默失效的样式只能靠对平拦）。 */
export function checkStyleTokens(findings: StyleFinding[]): void {
    const files = styleFiles();
    const declared = declaredTokens(files);
    for (const name of runtimeTokens()) {
        declared.add(name);
    }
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
                        message: isPortedPiece(rel)
                            ? `逐字节移植件里用了还没声明的自定义属性「${name}」——对应行为还没迁过来（迁那一屏时在 TS 里用 setProperty 补上）`
                            : `样式用了没声明过的自定义属性「${name}」——这条样式会静默失效（在 :root 里补令牌或改用已有令牌）`,
                        level: isPortedPiece(rel) ? 'warn' : 'error',
                    });
                }
            }
        }
    }
}
