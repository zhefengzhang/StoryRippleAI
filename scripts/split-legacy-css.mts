/** M5-4 前置：把杂揉的过渡件按**界面族**切开（`legacy-1/2/3.css.ts` → 一组有名字的件）。
 *
 *  为什么切：`legacy-1/2/3` 是旧平台改版层手写件（旧 `layer.css`）拆的三段，编号里没有界面含义，
 *  一段里从顶栏一直混到右侧 AI 栏。按界面族切完，「改右侧批注栏的样式该改哪一份」才有答案，
 *  也为 M5-4「按屏换符号」把边界先划出来。
 *
 *  为什么安全：切点**只落在原注释分区的边界上**，规则一条都不重排——按原顺序连续切段，
 *  新件在 barrel 里按同样的顺序导入 → `legacy-unmigrated` 层内的先后与原来逐字节相同（同名压层不受影响）。
 *  脚本自己校验「各段拼回去 ≡ 原 body」，出码后再用 `tmp/m5/diff-ui.mts` 对账三元组＋33 屏基线。
 *
 *  用法：`node scripts/split-legacy-css.mts [--check]`（`--check` 只校验不写文件）
 *  迁完一份要做的三件事：① 删掉原件；② 在 `styles/legacy.ts` 里按原顺序换成新件的 import；
 *  ③ `npm run build` → 对账 → 33 屏基线 → `npm run ci`。 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');

interface Part {
    /** 新件（相对仓根）。 */
    rel: string;
    /** 这一段在原文件里的起始行（1 起·必须是顶层注释/语句的起点）。 */
    fromLine: number;
    /** 这一段装的是什么（写进新件的表头注释）。 */
    label: string;
}

interface Plan {
    src: string;
    /** 这一族规则的来历（写进新件的表头注释）。 */
    origin: string;
    parts: readonly Part[];
}

/** 切分方案：顺序＝原文件顺序，`fromLine` 取自原文件里既有的分区注释行。 */
const plans: readonly Plan[] = [
    {
        src: 'packages/ui/src/styles/legacy-1.css.ts',
        origin: '旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）',
        parts: [
            {
                rel: 'packages/ui/src/styles/legacy-layout.css.ts',
                fromLine: 15,
                label: '版面口径与窄档让位（不钉一档、底部行、滚动条、body grid 列宽）',
            },
            {
                rel: 'packages/ui/src/styles/legacy-reading-width.css.ts',
                fromLine: 107,
                label: '阅读宽度：正文类铺满所在行、左右空余等量',
            },
            {
                rel: 'packages/ui/src/styles/legacy-topbar.css.ts',
                fromLine: 115,
                label: '顶栏：窗口钮三组按级让位、中间流式列表、同步新鲜度',
            },
            {
                rel: 'packages/ui/src/styles/legacy-chapnav.css.ts',
                fromLine: 288,
                label: '左栏与网格行：九步图例不占位、待批注只在选章条',
            },
            {
                rel: 'packages/ui/src/styles/legacy-airail-rail.css.ts',
                fromLine: 315,
                label: '右侧 AI 栏的栏体：开／收、栏宽可拖、清空记录、三组计数开关',
            },
            {
                rel: 'packages/ui/src/styles/legacy-airail-notes.css.ts',
                fromLine: 623,
                label: '右侧 AI 栏里的批注行：状态标记、改后对照、方案与回复、各类引用',
            },
            {
                rel: 'packages/ui/src/styles/legacy-airail-ask.css.ts',
                fromLine: 1021,
                label: '右侧 AI 栏的交给会话：序号浮层、回执提醒、处理区、会话清单与绑定',
            },
            {
                rel: 'packages/ui/src/styles/legacy-desk-strip.css.ts',
                fromLine: 1291,
                label: '工作台：横向选章条、张力曲线带、本章待批小注',
            },
            {
                rel: 'packages/ui/src/styles/legacy-review-faces.css.ts',
                fromLine: 1416,
                label: '两个审查面：剧情（按拍）／正文（按段）的列表、审批态与验收钮',
            },
            {
                rel: 'packages/ui/src/styles/legacy-read-page.css.ts',
                fromLine: 1647,
                label: '阅读页：只读正文的排版与自己的 Aa 面板',
            },
            {
                rel: 'packages/ui/src/styles/legacy-fine-print.css.ts',
                fromLine: 1801,
                label: '小字债收尾：键盘提示／品牌行／原型徽标抬到 12px',
            },
        ],
    },
    {
        src: 'packages/ui/src/styles/legacy-2.css.ts',
        origin: '旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）',
        parts: [
            { rel: 'packages/ui/src/styles/legacy-badges.css.ts', fromLine: 14, label: '原型角标' },
            {
                rel: 'packages/ui/src/styles/legacy-panels.css.ts',
                fromLine: 47,
                label: '管理页版式与面板：去卡片化、多列留空、状态小标、资产卡、创作流程、偏好卡、伏笔行',
            },
            {
                rel: 'packages/ui/src/styles/legacy-book-switcher.css.ts',
                fromLine: 251,
                label: '书切换器与书库行（状态色条、圆点）',
            },
            {
                rel: 'packages/ui/src/styles/legacy-mini-dialogs.css.ts',
                fromLine: 401,
                label: '小对话框（新章／新拍／新段）与骨架面的视图切换、待创建拍行',
            },
            {
                rel: 'packages/ui/src/styles/legacy-ask-tab.css.ts',
                fromLine: 610,
                label: '批注栏的双 tab 与创作对话流：工作台尾部「＋」行、动作卡',
            },
            {
                rel: 'packages/ui/src/styles/legacy-ask-refs.css.ts',
                fromLine: 832,
                label: '对话流里的 skill 引用、/ 选择器、@ 引用面板与徽章',
            },
            {
                rel: 'packages/ui/src/styles/legacy-newbook-form.css.ts',
                fromLine: 1150,
                label: '新建作品：入口与作品信息表单（含取色器）',
            },
            {
                rel: 'packages/ui/src/styles/legacy-pending-chapter.css.ts',
                fromLine: 1632,
                label: '建章闭环：顶栏忙碌丸、选章条上的待形成章、待形成面',
            },
        ],
    },
    {
        src: 'packages/ui/src/styles/legacy-3.css.ts',
        origin: '旧平台改版层手写件（旧 `layer.css`·拆成 `legacy-1/2/3` 三段逐字节搬进来）',
        parts: [
            { rel: 'packages/ui/src/styles/legacy-chapter-dialog.css.ts', fromLine: 14, label: '建章对话框' },
            {
                rel: 'packages/ui/src/styles/legacy-skel-review.css.ts',
                fromLine: 88,
                label: '骨架评审台：候选卡、详情、动作与状态',
            },
            {
                rel: 'packages/ui/src/styles/legacy-skel-table.css.ts',
                fromLine: 471,
                label: '骨架对比表、张力条与评审台的宽度自适应（含 `.sbk2` 族那两块 `@container`）',
            },
            {
                rel: 'packages/ui/src/styles/legacy-skel-fine-print.css.ts',
                fromLine: 877,
                label: '小字债收尾、版面微调、详情行宽、AI 回话弹窗、草稿位',
            },
        ],
    },
    {
        src: 'packages/ui/src/styles/shell-legacy-1.css.ts',
        origin: '旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）',
        parts: [
            {
                rel: 'packages/ui/src/styles/shell-base.css.ts',
                fromLine: 14,
                label: '外壳基础：根元素令牌与底色、盒模型、html/body、滞动条隐藏、body 网格骶架',
            },
            {
                rel: 'packages/ui/src/styles/shell-sess-bind.css.ts',
                fromLine: 155,
                label: '会话绑定控件：顶栏绑定钮、会话 chip、批注框里的绑定行',
            },
            {
                rel: 'packages/ui/src/styles/shell-sess-mgr.css.ts',
                fromLine: 261,
                label: '会话管理窗：分区行、行内标题与计数、动作钮',
            },
            {
                rel: 'packages/ui/src/styles/shell-prefs.css.ts',
                fromLine: 598,
                label: '偏好页：字段与标签列（`.prefs .kv`／`.pfld` 一族）',
            },
            {
                rel: 'packages/ui/src/styles/shell-feedback.css.ts',
                fromLine: 902,
                label: '外部改动落到实体时的闪烁提示，与卡头、键位提示',
            },
            {
                rel: 'packages/ui/src/styles/shell-vlist.css.ts',
                fromLine: 1068,
                label: '虚拟列表的滞动锚定、栅格与资产卡',
            },
            {
                rel: 'packages/ui/src/styles/shell-check-cols.css.ts',
                fromLine: 1220,
                label: '逐拍兑现核对（正文窗第四视图）的列与头',
            },
            {
                rel: 'packages/ui/src/styles/shell-prose-view.css.ts',
                fromLine: 1338,
                label: '工作台正文面与阅读预览的层条（`.pv-*` 一族）',
            },
            {
                rel: 'packages/ui/src/styles/shell-drawer.css.ts',
                fromLine: 1667,
                label: '抽屉（`.det`）与台本行的四格（含 M0 撤掉 `!important` 那一条）',
            },
        ],
    },
    {
        src: 'packages/ui/src/styles/ink.css.ts',
        origin: '旧平台「纸墨」层（手写件·令牌与纸面·逐字节搬进来）',
        parts: [
            {
                rel: 'packages/ui/src/styles/ink-paper.css.ts',
                fromLine: 12,
                label: '纸与墨：底色与暖光、字体分工、去框线改墨痕、控件方角、墨点状态与折叠计数',
            },
            {
                rel: 'packages/ui/src/styles/ink-desk.css.ts',
                fromLine: 329,
                label: '工作台留白、台本段的斜体与主题色淡底、曲线下方暖墨面与选中拍',
            },
            {
                rel: 'packages/ui/src/styles/ink-rail.css.ts',
                fromLine: 558,
                label: '右侧常驻栏（只留你写的那一句）、书签式收起入口、浮层与抽屉、状态条与角标',
            },
        ],
    },
    {
        src: 'packages/ui/src/styles/shell-legacy-2.css.ts',
        origin: '旧平台外壳基础 CSS（旧 `tools/platform_page.py` 里的样式串·逐字节搬进来）拆成的第二件',
        parts: [
            {
                rel: 'packages/ui/src/styles/shell-detail-cells.css.ts',
                fromLine: 13,
                label: '抽屉里的取值格（说话人／说给谁／怎么说／台词）与梗概字号乘子',
            },
            { rel: 'packages/ui/src/styles/shell-toast.css.ts', fromLine: 38, label: '一条提示（`.toast`）' },
            {
                rel: 'packages/ui/src/styles/shell-markdown.css.ts',
                fromLine: 56,
                label: 'markdown 排版：标题、段落、列表、代码、表格、批注标记',
            },
            {
                rel: 'packages/ui/src/styles/shell-sheet.css.ts',
                fromLine: 157,
                label: '弹出面板（`.sheet`：尺寸把手、头、体、脚）',
            },
            {
                rel: 'packages/ui/src/styles/shell-editgrid.css.ts',
                fromLine: 222,
                label: '就地编辑栅格（`.editgrid`：textarea 与预览对照）',
            },
            {
                rel: 'packages/ui/src/styles/shell-misc.css.ts',
                fromLine: 266,
                label: '上下文条、曲线画布、内联输入与一条 `.det .kv`',
            },
            {
                rel: 'packages/ui/src/styles/shell-notebox.css.ts',
                fromLine: 296,
                label: '划词批注卡（`.notebox`：引文、绑定行、动作、键位）',
            },
            {
                rel: 'packages/ui/src/styles/shell-empty.css.ts',
                fromLine: 355,
                label: '空态与外层包裹（`.empty`／`.wrap`）',
            },
        ],
    },
];

/** 一段的表头：来源说明＋这一段真正用到的 import＋挂层 helper。 */
function makeHead(part: string, srcName: string, label: string, origin: string): string {
    const lines: string[] = [];
    lines.push(`/** ${origin}——这一段装的是**${label}**。`);
    lines.push(` *  由 \`${srcName}\` 按界面族切出（\`scripts/split-legacy-css.mts\`）：规则顺序与原文完全一致，`);
    lines.push(
        ' *  切点只落在原注释分区的边界上、不重排任何规则 → `legacy-unmigrated` 层内的先后不变（同名压层不受影响）。'
    );
    lines.push(' *  挂 `legacy-unmigrated` 层的口径与过渡件身份见 `docs/ui-rebuild-m5-plan.md` §2／§2.2。 */');
    lines.push("import { globalStyle } from '@vanilla-extract/css';");
    if (part.includes('globalKeyframes(')) {
        lines.push("import { globalKeyframes } from '@vanilla-extract/css';");
    }
    if (part.includes('createGlobalVar(')) {
        lines.push("import { createGlobalVar } from '@vanilla-extract/css';");
    }
    lines.push("import { legacyUnmigrated } from '@ui/design-system/layers.css';");
    lines.push('');
    lines.push('/** 本件的规则一律挂在 `legacy-unmigrated` 层里（样板收在这一处）。 */');
    lines.push('function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {');
    lines.push("    globalStyle(selector, { '@layer': { [legacyUnmigrated]: rule } });");
    lines.push('}');
    lines.push('');
    return lines.join('\n');
}

for (const plan of plans) {
    const srcAbs = path.join(root, plan.src);
    if (!existsSync(srcAbs)) {
        console.log(`跳过 ${plan.src}（已经切过了）`);
        continue;
    }
    const text = readFileSync(srcAbs, 'utf8');
    const lines = text.split('\n');
    const srcName = path.basename(plan.src);

    // 表头（imports＋atLegacy）到第一段起始行之前；各段拼回去必须与原 body 逐字符相同。
    const first = plan.parts[0];
    if (first === undefined) {
        throw new Error(`${plan.src} 没有分段`);
    }
    const bodyStart = first.fromLine - 1;
    const body = lines.slice(bodyStart).join('\n');
    const cuts: number[] = [];
    for (const part of plan.parts) {
        let at = part.fromLine - 1;
        // 切点退到最近的顶层行（注释或语句的起点）：绝不把一条规则切成两半。
        while (at > bodyStart && !isTopLevel(lines[at] ?? '')) {
            at -= 1;
        }
        cuts.push(at);
    }
    const chunks: string[] = [];
    for (let index = 0; index < cuts.length; index += 1) {
        const from = cuts[index] ?? bodyStart;
        const to = index + 1 < cuts.length ? (cuts[index + 1] ?? lines.length) : lines.length;
        if (from >= to) {
            throw new Error(`${plan.src} 第 ${String(index + 1)} 段是空的（切点行号不对？）`);
        }
        chunks.push(lines.slice(from, to).join('\n'));
    }
    if ((cuts[0] ?? -1) !== bodyStart || chunks.join('\n') !== body) {
        throw new Error(`${plan.src}：各段拼回去与原 body 不一致，拒绝出文件`);
    }

    plan.parts.forEach((part, index) => {
        const chunk = chunks[index] ?? '';
        // 切点落在注释起点：这一段的第一行注释是上一段还是本段？按「注释属于它下面那条规则」算，
        // 起始行就是本段第一行 → 上一段末尾不留悬空注释（拼接校验已保证整体不丢字）。
        const head = makeHead(chunk, srcName, part.label, plan.origin);
        if (index === 0) {
            // 第一段带上原文件的表头注释（旧件的文件头说明·只有第一段需要）。
            const originalHead = lines.slice(0, bodyStart).join('\n');
            writeOut(part.rel, `${mergeHeads(originalHead, head)}\n${chunk}\n`);
            return;
        }
        writeOut(part.rel, `${head}\n${chunk}\n`);
    });
    console.log(`切好 ${plan.src} → ${plan.parts.length} 件（规则顺序不变·拼接校验通过）`);
}

/** 顶层行＝不以任何缩进开头的行（块内部的行都有缩进）。 */
function isTopLevel(line: string): boolean {
    return line === '' || !/^\s/.test(line);
}

/** 第一段的表头：保留旧件的文件头说明，再接上本件的来历说明。 */
function mergeHeads(originalHead: string, head: string): string {
    const original = originalHead.replace(/\n?import[\s\S]*$/, '').trim();
    return `${original}\n\n${head}`;
}

function writeOut(rel: string, content: string): void {
    if (checkOnly) {
        console.log(`  校验 ${rel}（${content.split('\n').length} 行）`);
        return;
    }
    writeFileSync(path.join(root, rel), content, 'utf8');
}
