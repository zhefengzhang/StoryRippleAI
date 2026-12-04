/** 样式件的机械对平（`ci:arch` 的一节）：`var(--x)` 用的自定义属性要么在某份样式件的 `:root` 里声明过，
 *  要么在界面代码里由 JS 现设（`style.setProperty('--x', …)` 与内联 `style="--x:…"` 这两类排版／几何量）。
 *  为什么要有这道：写错一个变量名不会报错、也不会 visibly 崩——边框／描边／颜色会静默消失，
 *  只有肉眼看屏才发现（实测：`--line-strong`、`--accent-soft` 根本不存在，样式照写、界面无感）。
 *  字号那一半（内容文字必须引用标尺、自家件不许写死）在 `./ci-arch-font.mts`。
 *  M5 起两件都改读装配产物 `dist/app/ui.css`（`./css-cascade.mts`）：样式同时来自 `.css`（还没迁的）与
 *  `*.css.ts`（已迁的），只有产物这一份能说清「哪些变量真的被声明了」——已迁件里的令牌在源文件里扫不到，
 *  继续只扫 `styleOrder` 清单就会把 `--fs-syn` 这类真存在的声明报成缺失。
 *  逐字节移植件（`legacy-*`＝旧 `layer.css` 原样搬进来·改一个字节就破坏像素一致）里的未声明变量记 warn：
 *  它不是写错的变量名，而是对应行为还没迁过来（那一屏对照时补 JS 设值·靠像素比对追，不靠这里拦）。
 *  使用时机：`ci-arch.mts` 调 `checkStyleTokens(findings)`（＋ `ci-arch-font.mts` 的 `checkFontScale`）。 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isPortedPiece, styleOrder } from './styleOrder.mts';
import { locate, readCascade, uiCssRel } from './css-cascade.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

export interface StyleFinding {
    file: string;
    line: number;
    message: string;
    level: 'error' | 'warn';
}

const declaredRe = /(--[a-z0-9-]+)\s*:/g;
const usedRe = /var\(\s*(--[a-z0-9-]+)/g;
const setPropRe = /setProperty\(\s*['"](--[a-z0-9-]+)['"]/g;
/** 内联写法：`<i style="--h:57%">` 这类模板串里直接拼进 markup 的自定义属性（不经过 `setProperty`·
 *  `desk/deskSkelView.ts` 的张力条与火花条就是这么拼的）——同一个口径，也算「界面代码里现设」。
 *  值里允许 `${{…}}` 这类占位（模板串里算出来的数），只要不含引号与尖括号就能一口吃掉。 */
const inlineStyleRe = /style\s*=\s*(?:"([^"<>]*)"|'([^'<>]*)')/g;
const inlineDeclRe = /(--[a-z0-9-]+)\s*:/g;

/** 逐字节移植件里用了、但新形态下没有对应行为可迁的属性（豁免表）：一条一句为什么没得迁。
 *  豁免不许变成垃圾桶：某个属性一旦在界面代码里真被设上（`setProperty` 或内联 `style="--x:…"`），
 *  下面 `checkStyleTokens()` 里那条自检就报 error 让人把这条豁免删掉。 */
const deadInNewForm: readonly { token: string; why: string }[] = [
    {
        token: '--cw',
        why: '旧横排卡带的卡宽（旧 `10-plot.js:58 plotGeom()` 按视口算 220—320px 写根元素·`--cw`／`pitch`／`vis` 三项一体）。新剧情面是竖列全宽卡的 `.bitem`，没有「一屏看几张」这件事，按视口算卡宽无从落地；`.card` 在新界面里也没有产出者（旧 `#track .card[data-bid]` 那一套已被 `.bitem` 取代）。',
    },
    {
        token: '--spk',
        why: '旧正文面台词标记的说话人配色（`.mk.dlg`／`.mk.inner` 的下划线色·旧 `20-prose.js:190` 按 `cast[].color` 上色）。负责人 2026-11-28 定：正文面不画台词／心理下划线，正文件也不再存 `dlg` 标记——那两条规则在新界面里没有产出者，配色也就无数据可撑。',
    },
];

/** 样式件清单＝交付顺序（单一事实 `./styleOrder.mts`·不在这里的 `.css` 不会被交付，也不该被扫）。
 *  注意这里不能按文件名排序：字号闸门要解算级联（同一选择器最后一条才算生效），顺序拿错判据就是假的。 */
function styleFiles(): readonly string[] {
    return styleOrder;
}

/** 级联真源里声明过的自定义属性（声明与使用可以跨件·令牌也可以在还没迁的 `base.css` 里）。 */
function declaredTokens(text: string): Set<string> {
    const tokens = new Set<string>();
    for (const match of text.matchAll(declaredRe)) {
        const name = match[1] ?? '';
        if (name !== '') {
            tokens.add(name);
        }
    }
    return tokens;
}

/** 一份界面代码里内联 `style="--x:…"` 拼进去的自定义属性。 */
function collectInlineProps(text: string, tokens: Set<string>): void {
    for (const style of text.matchAll(inlineStyleRe)) {
        const value = style[1] ?? style[2] ?? '';
        for (const decl of value.matchAll(inlineDeclRe)) {
            const name = decl[1] ?? '';
            if (name !== '') {
                tokens.add(name);
            }
        }
    }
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
                const text = readFileSync(abs, 'utf8');
                for (const match of text.matchAll(setPropRe)) {
                    const name = match[1] ?? '';
                    if (name !== '') {
                        tokens.add(name);
                    }
                }
                collectInlineProps(text, tokens);
            }
        }
    };
    walk(dir);
    return tokens;
}

/** 扫每份样式件里用到的 `var(--x)`：没声明过＝错（静默失效的样式只能靠对平拦）。 */
export function checkStyleTokens(findings: StyleFinding[]): void {
    const files = styleFiles();
    const cascade = readCascade();
    if (cascade.text === null) {
        findings.push({ file: path.join(ROOT, uiCssRel), line: 1, message: cascade.problem, level: 'error' });
        return;
    }
    const declared = declaredTokens(cascade.text);
    const runtime = runtimeTokens();
    for (const name of runtime) {
        declared.add(name);
    }
    for (const dead of deadInNewForm) {
        if (runtime.has(dead.token)) {
            findings.push({
                file: path.join(ROOT, 'scripts/ci-arch-css.mts'),
                line: 1,
                message: `豁免表里的「${dead.token}」已经在界面代码里真被设上了（行为迁完了）——把这条从 deadInNewForm 删掉，豁免不许留着吃后来的 warn`,
                level: 'error',
            });
        }
        declared.add(dead.token);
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
    // 使用扫描：按产物逐行找 `var(--x)`，行号经源标记映射回源文件（映射不到＝出自已迁进 TS 的件）。
    const lines = cascade.text.split('\n');
    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? '';
        for (const match of line.matchAll(usedRe)) {
            const name = match[1] ?? '';
            if (name !== '' && !declared.has(name)) {
                const at = locate(cascade.marks, index + 1);
                findings.push({
                    file: path.join(ROOT, at.file),
                    line: at.line,
                    message: isPortedPiece(at.file)
                        ? `逐字节移植件里用了还没声明的自定义属性「${name}」——对应行为还没迁过来（迁那一屏时在 TS 里用 setProperty 补上）`
                        : `样式用了没声明过的自定义属性「${name}」——这条样式会静默失效（补令牌或改用已有令牌）`,
                    level: isPortedPiece(at.file) ? 'warn' : 'error',
                });
            }
        }
    }
}
