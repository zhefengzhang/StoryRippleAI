/** 字号的作用域标尺（E 案·负责人 2026-12 定）＋逐字节件的封闭覆盖表。口径与验收＝`docs/font-scale-plan.md`。
 *
 *  机制：顶栏 A−/A＋ 只设一个乘子 `--fsstep`（`shell/displayCtl.ts` 的 `apply()`）；
 *       作用域属性决定这个乘子在哪生效——外壳（顶栏、左栏、章条、右栏、状态条）不挂＝`--fs-scale: 1`，
 *       屏内容根（壳装配时给 `#body` 挂 `data-fs-scope="content"`·文档抽屉 `#det` 同样挂）＝`--fs-scale: var(--fsstep)`。
 *       标尺在**每个作用域边界重新求值**（CSS 变量继承的是计算值），所以嵌套内容容器不会叠乘，
 *       内容区里不想跟着变大的微工具条显式套 `data-fs-scope="fixed"` 或用 `--fs-ui-*` 即可。
 *
 *  为什么还留一张覆盖表：`legacy-1/2/3.css`、`shell-legacy-*.css` 里 257 条 `font-size` 是绝对 px——
 *  显式声明永远压过继承，只能按选择器在末尾压回来。这张表是**封闭集合**（只减不增）：新增屏的内容文字
 *  一律引用下面的标尺，闸门 `checkFontScale` 会拦裸 px。逐字节件在 M5 清退后，这里只为「仍然写死 px 的
 *  自家件」兜底，覆盖表按 `docs/ui-rebuild-m5-plan.md` §3 的 M5-5 逐条删。
 *
 *  ## 为什么挂在 `legacy-unmigrated` 层而不是 `components`
 *  这张表靠的是「排在逐字节件之后 → 同特异性下胜」。M5 逐件迁的口径是**从交付顺序的末尾往前**迁，
 *  已迁的产物拼在拼接区之后（见 `scripts/buildCss.mts` 文件头），所以它必须仍留在 `legacy-unmigrated` **同一层内**
 *  才保持原来的胜负关系——挪到 `components` 就变成层序压制；拆子层那次实测已经证明层序压制会翻盘
 *  （33 屏全红·`docs/ui-rebuild-m5-plan.md` §2）。这一件是 M5-1 的机制验证件：它过了，
 *  「已迁件挂 `legacy-unmigrated` 层＋按交付顺序倒序迁」这条口径才成立。
 *
 *  ## 变量名不能被哈希
 *  所以标尺走 `vars` 通道写名（与 `design-system/surface.css.ts` 同一写法），不用 `createGlobalTheme`／
 *  `createVar`——那两类会重命名变量，而逐字节件里约 150 条规则按 `var(--fs2)` 这样的字面量在引用它们。 */
import { globalStyle } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/** 一条覆盖：只改 `font-size`（行高与颜色留在原处），值一律引标尺。 */
function fs(selector: string, scale: string): void {
    globalStyle(selector, {
        '@layer': {
            [legacyUnmigrated]: {
                fontSize: `var(${scale})`,
            },
        },
    });
}

/* ── 作用域开关已迁到 `design-system/surface.css.ts`（`surface` 层）──
   `:root` 的 `--fsstep`／`--fs-scale` 出厂值与两种 `data-fs-scope` 的求值都在那一份；
   这里不再重复声明——`legacy-unmigrated` 层比 `surface` 弱，写两份只会让人以为改这里有用。 */

/* ── 标尺：在每个作用域边界重新求值（不叠乘）──
   `--fs1…--fs6` 沿用旧平台那六档的名字与基础值（逐字节件里约 150 条规则在引用它们），
   现在改成按作用域求值：外壳里＝静态基础值，内容区里＝乘上字号档位。 */
globalStyle(":root, [data-fs-scope='content'], [data-fs-scope='fixed']", {
    '@layer': {
        [legacyUnmigrated]: {
            vars: {
                '--fs1': 'calc(11px * var(--fs-scale))',
                '--fs2': 'calc(12.5px * var(--fs-scale))',
                '--fs3': 'calc(14px * var(--fs-scale))',
                '--fs4': 'calc(16px * var(--fs-scale))',
                '--fs6': 'calc(20px * var(--fs-scale))',

                /* 语义档＝覆盖表与自家件引用的名字（基础值按现屏反推·100% 档时逐像素不变） */
                '--fs-meta-sm': 'calc(11.5px * var(--fs-scale))', // 计数行（几拍·峰值）
                '--fs-meta': 'calc(12px * var(--fs-scale))', // 字段值·说明·流程事务行
                '--fs-syn-sm': 'calc(13px * var(--fs-scale))', // 紧凑档梗概（骨架详情）·批注正文·会话文字
                '--fs-fact': 'calc(13.5px * var(--fs-scale))', // 候选事实行（胜负来源／断法／代价）
                '--fs-lead': 'calc(14px * var(--fs-scale))', // 立论·逐拍·文档正文
                '--fs-body': 'calc(15px * var(--fs-scale))', // 内容区基线·引导标题·详情头
                '--fs-syn': 'calc(17px * var(--fs-scale))', // 卡带梗概与台本·候选标题
                '--fs-title': 'calc(19px * var(--fs-scale))', // 候选详情标题
                '--fs-doc-h1': 'calc(20px * var(--fs-scale))', // 文档抽屉一级标题

                /* 微件标尺（内容区里的小按钮、角标、读数显式用这一组）——**跟字号档线性走**。
                   为什么不钉死：正文在 150% 档是 22.5px，按钮若停在 12px，按钮/正文比就掉到 0.53，
                   同一屏里正文巨大、按钮极小。线性跟档后这个比值恒为 0.80（12px 对 15px），不随档位漂。 */
                '--fs-ui-xs': 'calc(11px * var(--fs-scale))',
                '--fs-ui-sm': 'calc(12px * var(--fs-scale))',
                '--fs-ui-md': 'calc(13px * var(--fs-scale))',
            },
        },
    },
});

/* 内容区基线：没写字号的内容文字（字段值、候选说明、抽屉段落）从这里跟档位走。
   `#body`＝壳装配时给每屏建的内容根（`ui.ts` 挂 `data-fs-scope="content"`），`#det`＝文档抽屉。 */
globalStyle('#body, #det', {
    '@layer': {
        [legacyUnmigrated]: {
            fontSize: 'var(--fs-body)',
        },
    },
});

/* │ 覆盖表：逐字节件里写死 px 的内容文字（旧件不改·本件排在交付顺序末尾才稳赢）──
   字号闸门按 `dist/app/ui.css` 解算级联（装配后的真源），这张表就是它眼里的「末尾那一段」。 */

/* ── 微件标尺的接管：把「写死 px 的按钮／chip」按组合器压回 `--fs-ui-*` ──
   为什么在这里而不是去改逐字节件：旧件在 M5 清退前一个字节不动（与旧屏的像素对照还剩一段路）；
   本件排在交付顺序末尾、层内又靠后，同特异性下胜。
   清单按实测（`tmp/m1/button-inventory.mts`）：150% 档下 11px／12px 的都在这里，跟档后都是 0.80。 */

/* 通用控件底（`legacy-3.css:189` 把 `.act/.sbtn/.tab/.cchip/.chip` 定在 12px）。
   只接 `.act` 这一条：`.cchip` 自己另有一条 `--fs2`（`legacy-1.css:300`／`ink.css:144`），
   它本来就跟字号档走，拿 12px 覆盖它只会变小（实测把 desk 的选章条从 12.5px 压到 12px）。 */
fs('.act', '--fs-ui-sm');

/* 逐条把更具体的写死值抬到标尺上（与旧件同选择器、靠后胜；带 `body:not(...)` 的那几条
   得把前缀一并写上，否则特异性输了——`legacy-2.css:80` 是 `(0,5,1)`）。

   口径（v3 §3.10）：内容区的微件一律归到**同一档 12px 基线**（`--fs-ui-sm`），不再保留 11px 那一档。
   为什么连 11px 的一起抬：验收要求是「九屏按钮在 150% 档全部对齐」，
   而 11px 底在 150% 档只有 16.5px（比值 0.73）、与 18px 的差得出来。
   代价：这些钮在 100% 档会比现在大 1px——这是修断层本身要付的那一档（台面已有一半是这个尺寸）。
   外壳里的按钮（顶栏、右栏、状态条）不跟字号档，那几处仍走 `--fs-ui-xs`（定值 11px）。 */
fs('.stbtn, .ni-acts .act, .ni-rr .act, .pv-act .act, .ch-card-a .act', '--fs-ui-sm');

/* 右栏那一组原本就是 12px（`legacy-3.css:194`），不能降到 11px。 */
fs('.ar-sess .act, .ar-ai-h, .ar-ai-h span, #ar-bound, .ar-hint', '--fs-ui-sm');

fs("body:not([data-win='desk']):not([data-win='read']) .chip", '--fs-ui-xs');

fs('.bi-acts .act', '--fs-ui-md');

/* 自家件里写死 px 的控件（不在逐字节件里、不用绕到覆盖表）：直接改成标尺。
   原有的 12px 底与 `sm` 同值（100% 档逐像素不变）。带屏名前缀的那一条特异性更高，一并写上。
   `.dtbar .dnote` 也在这里：`desk.css:180` 把它压在 `--fs1`（11px），与同一行旁的按钮不同高。
 * 注：`.panel-notes .nsel`／`.ns-del` 与 `.note-fold-h` 三条已在 M4 随屏迁到 `notes/notes.css.ts`
 * （那边直接引 `--fs-ui-sm`／`--fs-meta`）——类名换成编译期哈希后，这里的字面量选择器匹配不上了。 */
fs('.sbtn, .act-btn, .dtbar .dnote', '--fs-ui-sm');
fs('.bitem.fill .bi-syn .synv', '--fs-syn-sm');
fs('.sbk2-h > b', '--fs-syn');
fs('.sbk2-h > em', '--fs1');
fs('.sbk2-beats .bt', '--fs-lead');
fs('.sbk2-beats .bs', '--fs2');
fs('.dfill-h b', '--fs-body');
fs('.dfill-h span', '--fs-meta');
fs('.fill-fix b', '--fs-syn-sm');
fs('.fill-fix span, .fill-lb', '--fs-meta');
fs('.fcol h4, .fcol h4 em', '--fs-meta');
fs('.trow .tk, .trow .tk em', '--fs-meta');
fs('.ni-af-t', '--fs-syn-sm');
fs('.ch-me, .ch-ai', '--fs-syn-sm');
/* `.dguide b` 与 `.dguide span` 已从这一组里摘出（随 M5-4 进 `desk/deskGuide.css.ts`·引的是同一个标尺）。
   `.keys` 还留在旧层（尚未换符号）·它的标尺引用单独保留在下面——删掉这一条会让本体里的 12px 暴露、
   被字号闸门报红（实测：页面上 `.keys` 有 1 个、生效就是 `--fs-meta` 的 12px）。 */
/* `.keys` 也随 M5-4 换符号迁进 `desk/deskFlow.css.ts`（屏件里引同一个标尺 `--fs-meta`）：
   `fs()` 按字面选择器写·换符号后会命不到。 */

/* 骨架评审（候选详情卡：标题、计数行、立论、三行事实）。 */
fs('.sbk2-dh > h4', '--fs-title');
fs('.sbk2-dh > .met', '--fs-meta-sm');
fs('.sbk2-angle', '--fs-lead');
fs('.sbk2-f', '--fs-fact');
fs('.sbk2-f > i', '--fs1');

/* 剧情面卡带的场面行与折叠行（旧 `.bi-batch`／`.bi-fold b`／`.bi-fold span`）已随 M5-4 换符号收进
   `desk/deskBeats.css.ts`：那三处字号现在由屏件直接引 `--fs-meta`（这一层按旧字面量写·换符号后会断）。 */

/* 批注屏：标题行、回复、引用原文与批注本身。 */
/* `.note-head, .note-reply` 这一条已随 M5-4 换符号迁进屏件 `common/noteRows.css.ts`（字号写在屏件里·
   引的是同一个标尺 `--fs-meta`）：`fs()` 按字面选择器写·换符号后会命不到。 */
/* `.note-rf-text, .note-rf-by` 已迁进 `common/noteRows.css.ts`（`.nchd-note` 早已当死样式删掉）。 */

/* 档面标题（旧外壳件里写死 19/17/15/13.5px）：跟顶栏字号档。 */
fs('.md h1', '--fs-doc-h1');
fs('.md h2', '--fs-syn');
fs('.md h3', '--fs-body');
fs('.md h4', '--fs-fact');

/* 就地改正文的两个输入框（批注编辑、标记弹窗）。 */
fs('.mkdlg textarea.mk-in', '--fs-syn-sm');
/* `.mkdlg h3` 与 `.mkdlg .mk-in` 的字号已随 M5-4 换符号迁进 `design-system/mkDialog.css.ts`
   （引的是同一个标尺 `--fs4`／`--fs-lead`·不是第二真源）：`fs()` 按字面选择器写·换符号后会命不到。
   下面那条 `textarea.mk-in` 对应的样式零挂点、仍留在旧层·所以不动。 */

/* 其余几屏的内容行（查重结果、资产卡、世界观条目、阅读预览、书库正文摘要、批注屏其余行）。 */
fs('.ck-excerpt, .ck-label, .ck-section, .ck-search, .ck-kind, .ck-at', '--fs-syn-sm');
fs('.ck-meta, .ck-none', '--fs-meta');
fs('.pv-tx', '--fs-body');
fs('.books-prose', '--fs-syn-sm');
/* `.note-form-hint, .note-form-keys` 已迁进 `common/noteRows.css.ts`。 */
fs('.ch-live', '--fs-meta');
fs('.flow-edit-area', '--fs-syn-sm');
