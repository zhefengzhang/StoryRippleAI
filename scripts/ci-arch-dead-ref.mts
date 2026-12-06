/** 「失效引用」闸门（`ci:arch` 的一节·M5-4 换符号期间新增）：过渡件（`packages/ui/src/styles/`）里
 *  按字面类名写的选择器，如果全仓已经没有任何地方挂这个类名，就是**命不中的死规则**。
 *
 *  ## 为什么要有这一道
 *  换符号是把旧类名换成 vanilla-extract 的哈希类名。一族换完之后，**别的过渡件里引用这一族的选择器**
 *  还写着字面量——它们当场失效，而且不会在任何「扫 DOM 旧类名」的检查里报出来（DOM 上确实没有旧类名了，
 *  坏的只是规则里的引用）。实测漏过一整批：`.bitem`／`.bitem.fill` 换符号后，`desk.css.ts` 与
 *  `legacy-mini-dialogs.css.ts` 里还有 5 条按字面量 `.bitem` 写的规则（卡底验收钮的墨绿、待创建拍行的
 *  引用钮与图标、填满行的卡头那排与标题色），页面上旧 `.bitem`=0·这 5 条完全命不中（`e47c31d` 清掉）。
 *  靠人眼发现是运气，这一道把它变成机械判据。
 *
 *  ## 判据（宁可漏报、不可误报）
 *  一个类名算「有挂法」，只要它在全仓源码里以任何字面形式出现过：`class="…T…"`、`className = 'T'`、
 *  `classList.add/toggle/remove/contains('T')`、`el(…, { class: 'T' })`、模板串里的 `class="x ${…} T"`，
 *  以及**独立字符串字面量** `'T'`／`"T"`（状态短名这类由变量拼接挂上的走这一条）。
 *  完全找不到＝这条规则的宿主已经不在页面上＝失效引用。
 *
 *  ## 白名单（只减不增）
 *  写在 `keepLiteral` 里：按口径本来就该保持字面量的类（`index.html` 静态骨架、跨屏共用微件、
 *  状态短名宿主）。每一条带一句为什么。新加一条要有理由，迁走一族就把对应条目删掉。
 *
 *  ## 两个方向都查：类名与 id
 *  上一版只查类名段·id 段不查。于是 `#proto-badge` 那两条（在 `legacy-fine-print.css.ts` 与
 *  `legacy-read-page.css.ts`）在全仓已经没有任何地方造这个元素、也没人按它取东西·闸门一声不吐
 *  （M6-2 前置普查量出来的：11 屏浏览器侧命中 0、产出者侧零挂点）。
 *  id 的「有用法」＝产出者里 `id="X"`／`.id = 'X'`／`el(…, { id: 'X' })`／`getElementById('X')`／
 *  `querySelector('#X')` 任一出现；样式侧（过渡件与屏件里的 `#X`）不算用法·否则一条样式会自己作证。
 *
 *  使用时机：`ci-arch.mts` 调 `checkDeadClassRefs(files, findings)`。级别＝warn（换符号还在进行中，
 *  命中要先人工判「是死规则还是漏改」，不直接判红）。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StyleFinding } from './ci-arch-css.mts';

const ROOT = path.resolve(import.meta.dirname, '..');

/** 过渡件目录（只有这一层里的字面选择器要查——屏件里的选择器由符号拼出来，不存在这个问题）。 */
const legacyDir = 'packages/ui/src/styles';

/** 按字面类名写的选择器：`atLegacy('.foo .bar', …)`／`atLegacy(".a[data-x='y']", …)`。
 *  跨行的长选择器（`\n` 转义）也吃：先取到闭合引号为止。 */
const callRe = /atLegacy\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
/** 选择器里的类名段（`.foo`／`.foo-bar`·不吃伪类与元素段）。 */
const classRe = /\.([a-zA-Z_][\w-]*)/g;
/** 选择器里的 id 段（`#foo`）。上一版不查这一类·见文件头。 */
const idRe = /#([a-zA-Z_][\w-]*)/g;

/** 产出者侧「用到这个 id」的写法（与类名同一口径：宁可漏报、不可误报）。 */
const idUseRes: readonly RegExp[] = [
    /\bid\s*=\s*(?:"([^"`\n]*)"|'([^'`\n]*)'|`([^`\n]*)`)/g, // markup 里 id="x"／DOM 赋值 id = 'x'
    /\bid\s*:\s*(?:"([^"`\n]*)"|'([^'`\n]*)'|`([^`\n]*)`)/g, // el(…, { id: 'x' }) 与属性表
    /getElementById\(\s*["']([^"'\n]+)["']\s*\)/g, // 按 id 取
    /querySelector(?:All)?\(\s*[`'"]#([\w-]+)/g, // 按 id 查
];

/** 从 id 用法串里拆出合法 id（模板插值与带空格的串都不算）。 */
function piecesOfId(group: string, into: Set<string>): void {
    const stripped = group.replace(/\$\{[^}]*\}/g, ' ').trim();
    if (/^[a-zA-Z_][\w-]*$/.test(stripped)) {
        into.add(stripped);
    }
}

/** 全仓「挂上这个类名」的写法（宽松·见文件头判据）。 */
const mountRes: readonly RegExp[] = [
    /class\s*=\s*(?:"([^"]*)"|'([^']*)')/g, // markup／模板串里的 class 属性
    /className\s*=\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g, // DOM 赋值
    /classList\.(?:add|toggle|remove|contains)\(\s*(?:"([^"]*)"|'([^']*)')/g, // 状态类
    /class\s*:\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g, // el(…, { class: … })
    /classList\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
    // 配置字段式挂法：`headClass: 'desk-head'`／`draggingClass: 'ar-resizing'` 这种——面板／工具把类名
    // 当选项递给对方，对方自己 `className = opts.headClass`（实测漏报过 `.desk-head`／`.ar-resizing`）。
    /[a-zA-Z][\w$]*[cC]lass\w*\s*:\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g,
    // 图标钮工厂：`railIcon(className, id, title, paths)`——第一个实参就是类名·对方内部
    // `button.className = className`（实测漏报过 `.ar-clr` 五条·而它页面上有 1 个）。
    // 只认这一具名工厂·不泛化到所有函数实参（那会把 id／title 实参当成挂法·就是上一版的漏洞）。
    /\brailIcon\(\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g,
    /setAttribute\(\s*['"]class['"]\s*,\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g, // SVG 与模板里常用这一种
    // 类名存在变量里再挂上的写法（拼接挂法靠这一条＋下面的 className 赋值接住）。
    /(?:const|let|var)\s+\w*(?:class|cls|Class)\w*\s*=\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g,
    // 注意：这里**不收**「任意位置的独立字符串」。上一版收过，代价是把 `railIcon(cssFold, 'ar-fold', …)`
    // 这种 id／title 实参当成挂法·于是 `.ar-fold` 那三条早已命不中的死规则一直没报出来（实测：
    // 钮上的类是符号 `cssFold`·`'ar-fold'` 只是 `button.id`）。宁缺勿滥：宁可少报几条，
    // 也不能把非挂法的字符串算成挂法。
];

/** 按口径本来就该保持字面量的类（只减不增·每条带一句为什么）。 */
const keepLiteral: ReadonlyMap<string, string> = new Map([
    ['det', '抽屉外壳·写在 `index.html:45` 的静态骨架里（§M5 计划 C1 判据明确列为不换）'],
    ['act', '跨屏共用微件钮·几十处挂'],
    ['tab', '跨屏共用页签'],
    ['chip', '跨屏共用胶囊'],
    ['stbtn', '跨屏共用状态下拉'],
    ['kv', '跨屏共用弱键值行（会话管理／偏好／面板／档面各一套值）'],
    ['brand', '顶栏品牌·写在 `index.html` 静态骨架里'],
    ['wrap', '屏布局外壳·写在 `index.html` 静态骨架里'],
    ['nav', '章轨外壳·写在 `index.html` 静态骨架里'],
    ['top', '顶栏·写在 `index.html` 静态骨架里'],
    ['status', '底栏状态条·写在 `index.html` 静态骨架里'],
    ['stage', '屏挂载点·写在 `index.html` 静态骨架里'],
    ['win', '屏容器·壳在 `ui.ts` 里挂'],
    ['winhead', '屏头·壳在 `ui.ts` 里挂'],
    ['on', '状态短名·由 classList.toggle 这类挂上'],
    ['off', '状态短名'],
    ['open', '状态短名'],
    ['cur', '状态短名（选中那一行）'],
    ['sel', '状态短名（选中）'],
    ['pri', '状态短名（主按钮）'],
    ['dan', '状态短名（危险）'],
    ['ok', '状态短名（已验收／验收态受控词）'],
    ['todo', '状态短名（受控词）'],
    ['partial', '状态短名（受控词）'],
    ['unknown', '状态短名（受控词）'],
    ['na', '状态短名（受控词）'],
    ['rejected', '状态短名（受控词）'],
    ['legacy', '状态短名（受控词·归档来的已验收）'],
    ['done', '状态短名（受控词）'],
    ['proc', '状态短名（受控词·处理中）'],
    ['rej', '状态短名（受控词·已驳回）'],
    ['in', '就地编辑框那一格（`.inl` 的宿主短名）'],
]);

/** 从一处挂法里提到的类名串中拆出合法类名（先去模板插值·再按空白拆）。 */
function piecesOf(group: string, into: Set<string>): void {
    // 先去插值再拆：否则「chap${row.chapter」这种半截片段会被丢掉（实测漏掉 `.chap`）。
    const stripped = group.replace(/\$\{[^}]*\}/g, ' ').replace(/['"`]/g, ' ');
    for (const piece of stripped.split(/\s+/)) {
        if (/^[a-zA-Z_][\w-]*$/.test(piece)) {
            into.add(piece);
        }
    }
}

/** 一份代码里出现过的类名（挂法与独立字符串字面量都算）。 */
function collectFromText(text: string, into: Set<string>): void {
    // 条件赋值那一类要按行接：`b.className = cond ? A : 'scroll'` 里每个字串都算挂法
    // （正则只匹紧跟 `=` 那一个会漏掉分支·实测误报过 `.scroll`）。
    for (const line of text.split('\n')) {
        if (!/\b(?:className|classList)\s*=/.test(line)) {
            continue;
        }
        for (const m of line.matchAll(/['"`]([^'"`]*)['"`]/g)) {
            piecesOf(m[1] ?? '', into);
        }
    }
    for (const re of mountRes) {
        re.lastIndex = 0;
        for (const match of text.matchAll(re)) {
            for (const group of [match[1], match[2], match[3]]) {
                if (typeof group === 'string') {
                    piecesOf(group, into);
                }
            }
        }
    }
}

/** 扫全仓界面／工具代码（跳过过渡件本身——那里的选择器正是被查的一侧）。 */
function collectMounted(files: readonly string[], into: Set<string>): void {
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (rel.startsWith(`${legacyDir}/`)) {
            continue;
        }
        collectFromText(readFileSync(file, 'utf8'), into);
    }
}

/** 一份代码里出现过的 id 用法（按四种写法接）。 */
function addIdsFromText(text: string, into: Set<string>): void {
    for (const re of idUseRes) {
        re.lastIndex = 0;
        for (const match of text.matchAll(re)) {
            for (const group of [match[1], match[2], match[3]]) {
                if (typeof group === 'string') {
                    piecesOfId(group, into);
                }
            }
        }
    }
}

/** 同上·但收的是 id 用法。样式件（过渡件与屏件 `*.css.ts`）里的 `#x` 是样式定义不是用法·跳过。 */
function collectIdUse(files: readonly string[], into: Set<string>): void {
    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (rel.startsWith(`${legacyDir}/`) || rel.endsWith('.css.ts')) {
            continue;
        }
        if (!rel.startsWith('packages/') && !rel.startsWith('apps/')) {
            continue;
        }
        addIdsFromText(readFileSync(file, 'utf8'), into);
    }
}

export function checkDeadClassRefs(files: readonly string[], findings: StyleFinding[]): void {
    const mounted = new Set<string>();
    collectMounted(files, mounted);
    const idUsed = new Set<string>();
    collectIdUse(files, idUsed);
    // 骨架的类名与 id 也算挂法。M6-1 之后手写源已退出·这里读的是**出码产物**（由骨架声明生成）：
    // 拿产物作证就同时做到了「HTML 是生成物」·不会再出现「改了声明、闸门还在按旧手写文件判」。
    try {
        const html = readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
        for (const match of html.matchAll(/class\s*=\s*"([^"]*)"/g)) {
            for (const piece of (match[1] ?? '').split(/\s+/)) {
                if (/^[a-zA-Z_][\w-]*$/.test(piece)) {
                    mounted.add(piece);
                }
            }
        }
        for (const match of html.matchAll(/id\s*=\s*"([^"]*)"/g)) {
            piecesOfId(match[1] ?? '', idUsed);
        }
    } catch {
        // 读不到骨架就少一批挂法·宁可少报（下面命中会多·人工会看出来）。
    }
    // 骨架声明件（M6-1）：id 由 `hostId` 那组常量给出·写法是 `stage: 'stage'` 这类键值对。
    try {
        const scaffoldText = readFileSync(path.join(ROOT, 'packages/ui/src/shell/scaffold.ts'), 'utf8');
        for (const match of scaffoldText.matchAll(/:\s*'([\w-]+)'/g)) {
            piecesOfId(match[1] ?? '', idUsed);
        }
    } catch {
        // 没有这一份就少一批 id·同样宁可少报。
    }

    for (const file of files) {
        const rel = path.relative(ROOT, file).split(path.sep).join('/');
        if (!rel.startsWith(`${legacyDir}/`) || !rel.endsWith('.css.ts')) {
            continue;
        }
        const text = readFileSync(file, 'utf8');
        for (const match of text.matchAll(callRe)) {
            const selector = (match[2] ?? '').replace(/\\\s*\n\s*/g, ' ');
            const line = text.slice(0, match.index).split('\n').length;
            for (const cls of selector.matchAll(classRe)) {
                const name = cls[1] ?? '';
                if (name === '' || mounted.has(name) || keepLiteral.has(name)) {
                    continue;
                }
                findings.push({
                    file,
                    line,
                    message:
                        `选择器「${selector.split('\n')[0]?.slice(0, 60) ?? selector}」里的类名「.${name}」全仓已经没有任何挂法` +
                        '（换符号后这条命不中·要么按符号搬进屏件、要么当死规则删掉·确认该保持字面量就加进 keepLiteral）',
                    level: 'warn',
                });
            }
            for (const idMatch of selector.matchAll(idRe)) {
                const name = idMatch[1] ?? '';
                if (name === '' || idUsed.has(name)) {
                    continue;
                }
                findings.push({
                    file,
                    line,
                    message:
                        `选择器「${selector.split('\n')[0]?.slice(0, 60) ?? selector}」里的 id「#${name}」全仓没有任何地方造这个元素、也没人按它取东西` +
                        '（这条命不中·当死规则删掉；确实要保留就在产出者里把它挂出来）',
                    level: 'warn',
                });
            }
        }
    }
}
