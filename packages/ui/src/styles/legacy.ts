/** 已进 TS 的老样式件的唯一导入处（legacy barrel）：**这份就是样式先后的真源**（原 `scripts/styleOrder.mts` 已删）。
 *
 *  为什么要有这一份：同一层内按出现先后定胜负，而 esbuild 按模块图求值顺序出规则 → 已迁件的先后必须
 *  与交付顺序一致，否则同名压层会翻盘（拆子层那次实测就是教训）。这一串写在 `ui.ts` 里既让壳越来越长，
 *  也没地方解释「为什么是这个顺序」。
 *  `scripts/buildCss.mts` 现在只给定稿用（层声明去重），不再拼任何老样式件——下面这些就是全部。
 *  一件 `.css` 对应一件 `.css.ts`：不按行数切 part——把「文件太大」换成「文件很多」既没解决可维护性，
 *  又打断「一件 ↔ 一件」的可核对性（搬迁靠三元组对账与回滚对应）。这些件的行数红线由 `ci:arch` 豁免。
 *  限制：这份只做副作用导入，不导出任何东西；加件要按交付顺序插，不要按字母序。 */

// ── 逐字节移植件（M5 整层清退的对象）──
// 旧外壳基础 CSS（旧 `platform_page.py` 的样式串）也已按界面族切开：
import '@ui/styles/shell-base.css';
import '@ui/styles/shell-sess-bind.css';
import '@ui/styles/shell-sess-mgr.css';
import '@ui/styles/shell-prefs.css';
import '@ui/styles/shell-feedback.css';
import '@ui/styles/shell-vlist.css';
import '@ui/styles/shell-check-cols.css';
import '@ui/styles/shell-prose-view.css';
import '@ui/styles/shell-drawer.css';
// 旧外壳 CSS 拆的第二件同样按界面族切开：
import '@ui/styles/shell-detail-cells.css';
import '@ui/styles/shell-toast.css';
import '@ui/styles/shell-markdown.css';
import '@ui/styles/shell-sheet.css';
import '@ui/styles/shell-editgrid.css';
import '@ui/styles/shell-misc.css';
import '@ui/styles/shell-notebox.css';
import '@ui/styles/shell-empty.css';
import '@ui/styles/tokens.css';
// 旧平台改版层手写件（旧 `layer.css`）拆的三段已按界面族切开（`scripts/split-legacy-css.mts`）：
// 下面的顺序就是原文件里的规则顺序——一件接一件地导，层内先后才不变。
import '@ui/styles/legacy-layout.css';
import '@ui/styles/legacy-reading-width.css';
import '@ui/styles/legacy-topbar.css';
import '@ui/styles/legacy-chapnav.css';
import '@ui/styles/legacy-airail-rail.css';
import '@ui/styles/legacy-airail-notes.css';
import '@ui/styles/legacy-airail-ask.css';
import '@ui/styles/legacy-desk-strip.css';
import '@ui/styles/legacy-review-faces.css';
import '@ui/styles/legacy-read-page.css';
import '@ui/styles/legacy-fine-print.css';
import '@ui/styles/legacy-badges.css';
import '@ui/styles/legacy-panels.css';
import '@ui/styles/legacy-book-switcher.css';
import '@ui/styles/legacy-mini-dialogs.css';
import '@ui/styles/legacy-ask-tab.css';
import '@ui/styles/legacy-ask-refs.css';
import '@ui/styles/legacy-newbook-form.css';
import '@ui/styles/legacy-pending-chapter.css';
import '@ui/styles/legacy-chapter-dialog.css';
import '@ui/styles/legacy-skel-review.css';
import '@ui/styles/legacy-skel-table.css';
import '@ui/styles/legacy-skel-fine-print.css';

// ── 自家功能件（按交付顺序）──
// 旧「纸墨」层同样按界面族切开（纸与墨／工作台与曲线／右侧栏与浮层）：
import '@ui/styles/ink-paper.css';
import '@ui/styles/ink-desk.css';
import '@ui/styles/ink-rail.css';
import '@ui/styles/base.css';
import '@ui/styles/shellChrome.css';
import '@ui/styles/bridge.css';
import '@ui/styles/review.css';
import '@ui/styles/library.css';
import '@ui/styles/check.css';
import '@ui/styles/overview.css';
import '@ui/styles/queue.css';
import '@ui/styles/desk.css';
import '@ui/styles/railSettings.css';
import '@ui/styles/graph.css';
import '@ui/styles/assetsCard.css';
import '@ui/styles/newBookChips.css';
import '@ui/styles/prefs.css';
import '@ui/styles/quoteChip.css';
import '@ui/styles/chatLive.css';
import '@ui/styles/deskNotes.css';

// 内容文字的字号标尺与封闭覆盖表：排在最后，才压得住上面那些写死 px 的内容文字。
import '@ui/styles/fontScale.css';
