/** 孤立类名账（`ci:arch` 的「挂得上、产物里没人给样式」判据的豁免登记·只减不增）。
 *
 *  ## 这条判据补的是什么缺口
 *  失效引用闸门看的是「旧层里的选择器有没有挂法」；反过来——**产出者挂了一个产物里没有任何规则
 *  以它为选择器的类名**——它看不见。典型成因是半符号化遗留：样式件早已换成符号，产出者还在写
 *  字面量类名。2026-12-06 负责人实测到：文档抽屉那一排页签与「这一张只读…」说明常驻在页面底部，
 *  就是因为 `libraryDoc.ts` 还挂 `'sheet'`/`'sf'` 而 `design-system/sheet.css.ts` 早已换成符号——
 *  那张抽屉拿不到任何外壳样式，`display` 退化成 `block`、`position` 退化成 `static`。
 *
 *  ## 登记理由只有两类事实（都由脚本实测得出·不写印象）
 *  - `noStyleEver`：全历史里从未有过该类的样式声明（`tmp/m5/orphanread.mts`＋`git grep` 核过）——
 *    它是语义标记／定位钩子，本来就不需要样式。
 *  - `styleRetired`：旧平台有过该类的样式，随那一族退出（删死规则或换符号）时一起没了——
 *    挂法留着是为了别的用途（如 JS 定位）或纯属冗余，要单独一刀收，不在本判据里顺手动。
 *  新出现的孤立类名不在账上＝报 warn：要么补样式／换符号（真缺陷），要么进来登记一条并写清属于哪类。 */

export type OrphanKind = 'noStyleEver' | 'styleRetired';

export const orphanAllowlist: readonly { name: string; kind: OrphanKind; why: string }[] = [
    // ── 样式已随旧族退出（旧平台有过声明·迁走时一起没了）──
    {
        name: 'card',
        kind: 'styleRetired',
        why: '旧外壳的卡头一族：`card` 零产出者后整族删（见 shell-feedback 件头）·`assetsPanel`/`assetsGrid` 仍挂这一名做定位',
    },
    {
        name: 'panel-body',
        kind: 'styleRetired',
        why: '旧「面板」一族随过渡件退出·但这一名现在是活的 JS 钩子：`shell/scrollMemory.ts` 的 `scrollHosts` 清单靠它定位可滚盒·挂了不能摘',
    },
    {
        name: 'panel-empty',
        kind: 'styleRetired',
        why: '同上（空态标记）·新平台空态另有族（`.dempty`／屏件 `empty`）·这一名在三处面板里作结构标记',
    },
    // `zero` 已从本账摘掉：样式随 `deskBar` 一族换符号退出、全仓也没人读它·
    // `desk/deskBar.ts` 里的模板挂法与一次无意义的 `classList.toggle('zero', …)` 已删（2026-12-06）。

    // ── 全历史从未有过样式声明：语义标记／定位钩子 ──
    { name: 'aab', kind: 'noStyleEver', why: '顶栏字号控件上的标记（样式由同元素的 `.act`／`.uictl` 给）' },
    { name: 'acmeta', kind: 'noStyleEver', why: '资产卡种类行的结构标记（样式在 `assetCardMeta` 的屏件符号里）' },
    {
        name: 'arm',
        kind: 'noStyleEver',
        why: '右栏「上膁待确认」态标记（观感由 `.ar-clr.armed` 那组给·现进 `aiRail.css.ts` 的 `clr`）',
    },
    { name: 'arr', kind: 'noStyleEver', why: '剧情面行内的箭头容器标记（样式由父级屏件类给）' },
    { name: 'bi-jp', kind: 'noStyleEver', why: '剧情面「到正文面看这一段」钮的标记（样式由同元素 `.act` 给）' },
    { name: 'd', kind: 'noStyleEver', why: '顶栏控件上的短标记（样式由 `.act`／`.uictl` 给）' },
    { name: 'live', kind: 'noStyleEver', why: '顶栏「现场」指示的标记（样式在 `chatLive` 一族·按符号产出）' },
    { name: 'mk-no', kind: 'noStyleEver', why: '小对话框「取消」钮的定位标记（样式由同元素 `.act` 给）' },
    { name: 'mk-ok', kind: 'noStyleEver', why: '小对话框「建立」钮的定位标记（样式由同元素 `.act`／`.pri` 给）' },
    {
        name: 'nc-sentChevron',
        kind: 'noStyleEver',
        why: '插件侧栏的 SVG 元素类名·不是页面样式钩子（插件样式在 `apps/plugin/src/styles.ts` 里另有一套）',
    },
    {
        name: 'note-ch',
        kind: 'noStyleEver',
        why: '批注行头「章」字段的结构标记（排版由 `noteRows.css.ts` 的 `noteHead` 统一管）',
    },
    { name: 'note-target', kind: 'noStyleEver', why: '同上（落点字段）' },
    { name: 'note-sess', kind: 'noStyleEver', why: '同上（会话字段）' },
    { name: 'note-time', kind: 'noStyleEver', why: '同上（时间字段）' },
    { name: 'panel-label', kind: 'noStyleEver', why: '批注录入表单的字段标签标记（样式由表单屏件的行类给）' },
    {
        name: 'primary',
        kind: 'noStyleEver',
        why: '「保存字面」钮的强调标记（样式由同元素 `.act-btn` 给·这一档看着像缺样式·单独追）',
    },
    { name: 'rail-empty', kind: 'noStyleEver', why: '左栏章表取数失败时的提示标记（样式由 `.nav` 内的通用小字给）' },
    {
        name: 'string',
        kind: 'noStyleEver',
        why: '滚动记忆里的选择器片段常量·不是挂上去的类（判据按字符串取到的·登记避免噪声）',
    },
];

/** 账上的类名集合（闸门用）。 */
export function orphanNames(): Set<string> {
    return new Set(orphanAllowlist.map((row) => row.name));
}
