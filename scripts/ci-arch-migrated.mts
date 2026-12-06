/** 迁移体检（`ci:arch` 的一节）：类名迁进 `*.css.ts` 之后，**别处还按旧字面量引用它们吗**。
 *
 *  ## 这条闸门防的是什么
 *  逐屏迁移会把类名从「手写字符串」换成「编译期哈希」（`.prose-row` → `prose_row__1fg8lhj0`）。
 *  换完之后，任何**仍按旧字面量匹配**的地方就静默失效了——不报错、不警告，只是那条规则不再生效。
 *  实测踩到过两类：
 *
 *  1. **样式件里的外部引用**：`tokens.css` 的「正文走墨笔衬线」那条通用规则按 `.prose-text` 匹配，
 *     类名一换它哑了，正文从衬线掉回无衬线（prose 屏 1.665%～2.329% 像素差）。
 *     `fontScale.css` 的覆盖表同理——但那三条**在 100% 档下看不出来**（覆盖值与写死值恰好相等），
 *     只有切到 150% 档才发现字号不跟档。
 *  2. **TS 里的运行时查询**：`querySelector('.prose-text')`／`classList.contains('prose-row')`
 *     这类按类名找节点的代码，类名一换就找不到节点（`prosePanel.ts` 里有 4 处）。
 *
 *  两类都查：样式件按「选择器位置」查，TS 按「字符串字面量」查，注释行一律跳过。
 *
 *  ## 两条严重度
 *  - **TS 里的字面量引用 = error**：那是活的代码，类名一换它就找不到节点（运行时行为直接错）。
 *  - **样式件里的旧选择器**：逐字节移植件（`legacy-*`／`shell-legacy-*`）= **warn**，其余 = **error**。
 *    移植件里的旧选择器在类名换掉后就是**死代码**（不报错也没有害处，只是永远不会命中），
 *    按批注⑧它们会随 M5 清 `legacy-unmigrated` 整个层一起退出——那时这些规则一并消失。
 *    现在报 error 会逼人当下就去删逐字节件（违反「旧件一个字节不改到 M5」那条），报 warn 则提醒到 M5 一并处理。
 *
 *  ## 怎么维护
 *  `migrated` 表每迁一屏加一行（旧类名前缀 → 迁到哪份 `*.css.ts`）。这是**唯一要手写的地方**，
 *  加一行就能让整仓替这一屏盯着。表里列过的前缀，在样式件与源码里出现即为 error（除非那是注释）。
 *
 *  ## 限制
 *  前缀是「类名前缀」不是完整类名（`.nsel` 要能盖住 `.nsel-row`／`.nsel-pop`／`.nsel-o`），
 *  所以查的时候按「`${prefix}` 后面跟边界」匹配——`sess-` 不会误伤 `session`，`prose-` 不会误伤 `prosePanel`。
 *  只扫 `.css` 与 `.ts`，不扫构建产物（`dist/` 是哈希后的结果，本来就没有旧名）。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** 与 `ci-arch.mts` 的 `Finding` 结构化兼容。 */
export interface MigratedFinding {
    file: string;
    line: number;
    level: 'error' | 'warn';
    message: string;
}

/**
 * 已迁屏的旧类名前缀 → 迁到哪一份 `*.css.ts`。
 *
 * 每迁一屏加一行。前缀按「类名开头」匹配（`nsel` 盖 `.nsel`／`.nsel-pop`／`.nsel-o`）。
 */
const migrated: readonly { prefix: string; screen: string; target: string }[] = [
    // M1 试点屏
    { prefix: 'lrow', screen: '伏笔', target: 'packages/ui/src/foreshadow/foreshadow.css.ts' },
    // M4 逐屏
    { prefix: 'sess-', screen: '会话', target: 'packages/ui/src/sessions/sessions.css.ts' },
    { prefix: 'panel-sessions', screen: '会话', target: 'packages/ui/src/sessions/sessions.css.ts' },
    { prefix: 'nsel', screen: '批注', target: 'packages/ui/src/notes/notes.css.ts' },
    { prefix: 'note-fold', screen: '批注', target: 'packages/ui/src/notes/notes.css.ts' },
    { prefix: 'panel-notes', screen: '批注', target: 'packages/ui/src/notes/notes.css.ts' },
    { prefix: 'prose-', screen: '正文', target: 'packages/ui/src/body/prose.css.ts' },
    { prefix: 'panel-prose', screen: '正文', target: 'packages/ui/src/body/prose.css.ts' },
    // M4 剧情屏
    { prefix: 'beat-detail', screen: '剧情', target: 'packages/ui/src/plot/plot.css.ts' },
    { prefix: 'bd-', screen: '剧情', target: 'packages/ui/src/plot/plot.css.ts' },
    { prefix: 'panel-beats', screen: '剧情', target: 'packages/ui/src/plot/plot.css.ts' },
    // M5-4 换符号：阅读屏（`.rd-*` 一族与屏容器 `.panel-read`）
    { prefix: 'rd-', screen: '阅读', target: 'packages/ui/src/read/read.css.ts' },
    { prefix: 'panel-read', screen: '阅读', target: 'packages/ui/src/read/read.css.ts' },
    // M5-4 换符号：资产窗（卡面与虚拟列表）
    { prefix: 'acard', screen: '资产', target: 'packages/ui/src/assets/assetsView.css.ts' },
    { prefix: 'vgrid', screen: '资产', target: 'packages/ui/src/assets/assetsView.css.ts' },
    { prefix: 'vrow', screen: '资产', target: 'packages/ui/src/assets/assetsView.css.ts' },
    { prefix: 'vwrap', screen: '资产', target: 'packages/ui/src/assets/assetsView.css.ts' },
    // M5-4 换符号：偏好屏的卡片墙（`pch` 不登记：它还是「待形成面」的容器类·那边未迁）
    { prefix: 'pcard', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    { prefix: 'pcb', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    { prefix: 'pfnum', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    { prefix: 'pfrow', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    { prefix: 'pfmore', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    { prefix: 'pcf', screen: '偏好', target: 'packages/ui/src/prefs/prefsView.css.ts' },
    // M5-4 换符号：共用件（与产出者同名同目录）
    { prefix: 'fetch-fail', screen: '共用', target: 'packages/ui/src/common/fetchFailure.css.ts' },
    { prefix: 'vlist-pad', screen: '共用', target: 'packages/ui/src/common/virtualList.css.ts' },
    // M5-4 换符号：工作台骨架评审台（结构族第一批）。`sbk2` 本级暂不登记：登记表的匹配是「前缀＋边界」，
    // `-` 算边界，登记 `sbk2` 会把还没迁的 `sbk2-badge`／`sbk2-t`／`sbk2-beats` 全误报成欠账；整族迁完再登记。
    { prefix: 'sbk2-h', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-switch', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-body', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-main', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-angle', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-facts', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-terms', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-tens', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    // `.sbk2-f`（一行事实）已换符号但不登记：登记表的 `-` 算边界，`sbk2-f` 会误伤 `sbk2-fb`／`sbk2-facts`。
    { prefix: 'sbk2-tabs', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-none', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-nw', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-two', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-card', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-paste', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-pacts', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-prev', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-fb', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'sbk2-cmp', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    { prefix: 'tq', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkel.css.ts' },
    // `.sbk2-t`（候选页签）已换符号但不登记：`sbk2-t` 会误伤 `sbk2-tabs`／`sbk2-tens`／`sbk2-two`。
    { prefix: 'sbk2-d', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-dh', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-beats', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-nobeat', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-acts', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-done', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-confirm', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'oid', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'spark', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-badge', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    { prefix: 'sbk2-ro', screen: '工作台·骨架', target: 'packages/ui/src/desk/deskSkelRows.css.ts' },
    // M5-4 换符号：书库菜单一族（行、圆点、标记、删钮、新建作品入口）——胶囊本体 `.bkbtn` 不在列：
    // 它的类名写在 HTML 骨架里，属外壳那一刀（见 `styles/legacy-book-btn.css.ts`）。
    { prefix: 'bkrow', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    { prefix: 'bkdot', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    { prefix: 'bkflag', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    { prefix: 'bkdel', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    { prefix: 'bknew', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    { prefix: 'bkpop', screen: '共用', target: 'packages/ui/src/shell/bookPop.css.ts' },
    // M5-4 换符号：面板栏的公共子结构（只换有声明的两个：`panel-body`／`panel-empty`／`panel-label` 无声明·不换）
    { prefix: 'panel-bar', screen: '共用', target: 'packages/ui/src/common/panelParts.css.ts' },
    { prefix: 'panel-summary', screen: '共用', target: 'packages/ui/src/common/panelParts.css.ts' },
    // M5-4 换符号：世界观屏（工具条、结构化档面、新建弹窗）
    { prefix: 'lf-', screen: '世界观', target: 'packages/ui/src/library/libraryView.css.ts' },
    { prefix: 'ne-', screen: '世界观', target: 'packages/ui/src/library/libraryView.css.ts' },
    { prefix: 'panel-fact', screen: '世界观', target: 'packages/ui/src/library/libraryView.css.ts' },
    // M5-4 换符号：故事图谱屏（含画布里的 SVG 元素）
    { prefix: 'gv-', screen: '图谱', target: 'packages/ui/src/graph/graphView.css.ts' },
];

/** 走一遍目录收 `.ts`（不进 `dist`／`node_modules`，那些不在源码树里本来也走不到）。 */
function walkTs(dir: string, into: string[] = []): string[] {
    let names: string[];
    try {
        names = readdirSync(dir);
    } catch {
        return into;
    }
    for (const name of names) {
        const abs = path.join(dir, name);
        if (statSync(abs).isDirectory()) {
            walkTs(abs, into);
        } else if (name.endsWith('.ts')) {
            into.push(abs);
        }
    }
    return into;
}

/** 这一行是不是纯注释（块注释的续行号行、行注释）。 */
function isCommentLine(trimmed: string): boolean {
    return trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//');
}

/** 这一行是在写／取 **id** 而不是类名（`x.id = 'rd-toc'`／`getElementById('rd-toc')`／`querySelector('#rd-toc')`）。
 *  换符号只换类名，id 照旧（旧平台靠 id 找节点的那一套不动）→ 不算旧类名引用。
 *  限制：只看整行，同一行里既写 id 又写类名的看不出来（实测没有这种写法）。 */
function isIdRef(text: string): boolean {
    return /\bid\s*=|getElementById\(|querySelector\(\s*['"]#/.test(text);
}

/** 类名前缀后面的「边界」。
 *
 *  前缀以连字符结尾（`prose-`／`sess-`）时**不加边界**——它本身就是半个类名，后面接什么都算同一族。
 *  否则加「后面不是字母数字」的边界（`nsel` 要盖住 `.nsel-pop`，但不能盖到 `.nselx` 这种别家的名）。
 *  实测：旧写法统一用 `(?![a-zA-Z0-9_-])`，连字符也在禁列→`.prose-` 永远匹配不上 `.prose-row`，
 *  闸门对 `prose-`／`sess-` 两组前缀完全失效。
 */
function boundaryOf(prefix: string): string {
    return prefix.endsWith('-') ? '' : '(?![a-zA-Z0-9])';
}

/** 类名在「选择器位置」出现的正则：行首、逗号后、空白后、组合符后。 */
function selectorRe(prefix: string): RegExp {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[,\\s>+~()])\\.${escaped}${boundaryOf(prefix)}`);
}

/** 类名在 TS 字符串字面量里出现的正则（单引号、双引号、模板字面量三种写法）。 */
function literalRe(prefix: string): RegExp {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // 模板字面量那个反引号用 `String.fromCharCode(96)` 拼，不直接写进正则源（免得多一层转义）。
    const tick = String.fromCharCode(96);
    return new RegExp(`['"${tick}]\\.?${escaped}${boundaryOf(prefix)}`);
}

/** 过渡件＝`src/styles/` 里那些还没按屏拆散的件（由 `styles/legacy.ts` barrel 按交付顺序导入·M5-4 逐屏搬走）。
 *  它们里面的旧选择器在对应屏换符号后就是死规则（不报错也没有害处）→ warn，随 M5-5 清 `legacy-unmigrated` 一起退出。
 *  屏自己的件（`ui/<屏>/*.css.ts`）里再出现旧字面量＝error：那条规则已经静默失效。 */
function isPortedPiece(rel: string): boolean {
    return rel.includes('/src/styles/');
}

/** 查样式件：还有谁按旧字面量选这些类名。
 *
 *  逐字节移植件里的命中**汇总成一条 warn**（不逐行报）：那些规则随 M5 清整个 `legacy-unmigrated` 层一起退，
 *  现在逐行报会把 14 条同类噪声倒进 warn 栏，真正的 warn（行数上限之类）反而被淹没。
 *  逐行位置写在汇总那条的消息里（前 5 条 + 总数），要查时按文件搜就行。
 */
function checkStyles(findings: MigratedFinding[]): void {
    const stylesDir = path.join(repoRoot, 'packages/ui/src/styles');
    let names: string[];
    try {
        names = readdirSync(stylesDir).filter((one) => one.endsWith('.css.ts'));
    } catch {
        return;
    }
    /** 逐字节件里的命中：`prefix` → 文件行位置。 */
    const portedHits = new Map<string, string[]>();
    for (const name of names) {
        const rel = `packages/ui/src/styles/${name}`;
        const lines = readFileSync(path.join(stylesDir, name), 'utf8').split('\n');
        for (let index = 0; index < lines.length; index += 1) {
            const text = lines[index] ?? '';
            const trimmed = text.trim();
            if (isCommentLine(trimmed)) {
                continue;
            }
            for (const row of migrated) {
                if (!selectorRe(row.prefix).test(text)) {
                    continue;
                }
                if (isPortedPiece(rel)) {
                    const list = portedHits.get(row.prefix) ?? [];
                    list.push(`${name}:${index + 1}`);
                    portedHits.set(row.prefix, list);
                    continue;
                }
                findings.push({
                    file: path.join(repoRoot, rel),
                    line: index + 1,
                    level: 'error',
                    message:
                        `「${row.screen}」屏的类名已迁进 ${row.target}（编译期哈希），` +
                        `这里还在按旧字面量选 \`.${row.prefix}…\`——这条规则已静默失效。` +
                        '要么把样式搬进那份 `.css.ts`，要么改用那边导出的符号。',
                });
            }
        }
    }
    for (const [prefix, hits] of portedHits) {
        const row = migrated.find((one) => one.prefix === prefix);
        const screen = row === undefined ? '' : row.screen;
        const shown = hits.slice(0, 5).join('、');
        const more = hits.length > 5 ? ` 等 ${hits.length} 处` : '';
        findings.push({
            file: path.join(repoRoot, 'packages/ui/src/styles'),
            line: 1,
            level: 'warn',
            message:
                `「${screen}」屏迁走之后，逐字节移植件里还有 ${hits.length} 条 \`.${prefix}…\` 选择器是死规则` +
                `（${shown}${more}）——不报错也没有害处，只是永远不会命中；M5 清 \`legacy-unmigrated\` 整层时一并退出。`,
        });
    }
}

/** 查 TS：还有谁按字面量查询／产出这些旧类名。 */
/** 扫一份 TS：里面有谁按字面量引用已迁类名。 */
function literalsInFile(file: string, findings: MigratedFinding[]): void {
    const lines = readFileSync(file, 'utf8').split('\n');
    for (let index = 0; index < lines.length; index += 1) {
        const text = lines[index] ?? '';
        if (isCommentLine(text.trim()) || isIdRef(text)) {
            continue;
        }
        const row = migrated.find((one) => literalRe(one.prefix).test(text));
        if (row === undefined) {
            continue;
        }
        findings.push({
            file,
            line: index + 1,
            level: 'error',
            message:
                `「${row.screen}」屏的类名已迁进 ${row.target}，` +
                `这里还在按字面量引用 \`${row.prefix}…\`——运行时查到的会是 null／false（也是裸类名欠账）。` +
                '改用那份 `.css.ts` 导出的符号。',
        });
    }
}

function checkLiterals(findings: MigratedFinding[]): void {
    const roots = [path.join(repoRoot, 'packages/ui/src'), path.join(repoRoot, 'apps/plugin/src')];
    for (const root of roots) {
        for (const file of walkTs(root)) {
            // `*.css.ts` 是迁移的目的地本身，不查它。
            if (!file.endsWith('.css.ts')) {
                literalsInFile(file, findings);
            }
        }
    }
}

/** 跑两条检查。 */
export function checkMigratedClassNames(findings: MigratedFinding[]): void {
    checkStyles(findings);
    checkLiterals(findings);
}
