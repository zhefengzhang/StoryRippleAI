/** 样式件的拼接顺序＝单一事实：`build.mts` 按它拼出 `dist/app/ui.css`，`ci-arch-css.mts` 按它解算级联。
 *  为什么提成一件：字号闸门要判「某条规则在级联之后到底胜没胜」（内容文字的最后一条 `font-size` 必须引用
 *  `--fs*` 令牌），顺序拿错判据就是假的——原来闸门只按文件名排序扫，跟交付顺序并不一致。
 *  口径：`shell-legacy-*`＝旧外壳基础 CSS（`tools/platform_page.py` 的 CSS 串）拆两件、`legacy-1/2/3`＝旧
 *        `layer.css` 的三段：这五件是逐字节移植件，改一个字节就破坏与旧屏的像素对照（台账 §8 第 9 条），
 *        要改它们写死的字号只能在靠后的自家件里按选择器压回来；
 *        再往后是新平台自己写的功能件（每一屏对照完就把那一屏的自家规则摘掉）。 */
export const styleOrder: readonly string[] = [
    'packages/ui/src/styles/shell-legacy-1.css',
    'packages/ui/src/styles/shell-legacy-2.css',
    'packages/ui/src/styles/tokens.css',
    'packages/ui/src/styles/legacy-1.css',
    'packages/ui/src/styles/legacy-2.css',
    'packages/ui/src/styles/legacy-3.css',
    'packages/ui/src/styles/ink.css',
    'packages/ui/src/styles/base.css',
    'packages/ui/src/styles/shellChrome.css',
    'packages/ui/src/styles/bridge.css',
    'packages/ui/src/styles/review.css',
    'packages/ui/src/styles/library.css',
    'packages/ui/src/styles/foreshadow.css',
    'packages/ui/src/styles/check.css',
    'packages/ui/src/styles/overview.css',
    'packages/ui/src/styles/queue.css',
    'packages/ui/src/styles/plot.css',
    'packages/ui/src/styles/desk.css',
    'packages/ui/src/styles/railSettings.css',
    'packages/ui/src/styles/notesScreen.css',
    'packages/ui/src/styles/graph.css',
    'packages/ui/src/styles/assetsCard.css',
    'packages/ui/src/styles/newBookChips.css',
    'packages/ui/src/styles/prefs.css',
    'packages/ui/src/styles/quoteChip.css',
    'packages/ui/src/styles/chatLive.css',
    'packages/ui/src/styles/deskNotes.css',
    // 内容文字的字号档与覆盖表：排末尾才能压住逐字节件与各家功能件里写死 px 的内容文字。
    'packages/ui/src/styles/fontScale.css',
];

/** 逐字节移植件的名字前缀（旧样式原样搬·不在这里追自家写错的变量名与写死的字号）。 */
export function isPortedPiece(rel: string): boolean {
    return rel.includes('/styles/legacy-') || rel.includes('/styles/shell-legacy-');
}
