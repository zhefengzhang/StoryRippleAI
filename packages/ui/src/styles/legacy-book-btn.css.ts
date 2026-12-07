/** 顶栏那枚书胶囊的样式（挂 `globals` 层·M5-4 不换符号的例外）。
 *  由 `legacy-book-switcher.css.ts` 拆出：那一件里其余规则（书库行、状态圆点、标记徽标、新建作品入口）
 *  都已迁进 `shell/bookPop.css.ts` 并按实际生效值合成一份，只有这三条留下。
 *
 *  ## 为什么这三条不换符号
 *  胶囊的类名写在 **HTML 骨架**里（`骨架声明件 `packages/ui/src/shell/scaffold.ts`（出码生成 HTML·M6-1）:31` 的 `class="bkbtn" id="bkbtn"`），
 *  不是 JS 产出的节点——哈希类名没法写进静态骨架。它属 M5-4「外壳那一刀」的对象（骨架与壳类名一起收），
 *  这一轮先留在原位、留在原层：换层会跨层压制（`docs/ui-rebuild-m5-plan.md` §2 的教训）。
 *  胶囊**里面**的三个子节点（书图标、书名 `<b>`、下拉箭头）由 `shell/bookBtn.ts` 产出，其中图标与箭头
 *  已换成 `shell/bookPop.css.ts` 的符号，所以本件里 `${'${arrow}'}` 那条按 `.bkbtn:hover` 前缀写。 */
import { globalStyle } from '@vanilla-extract/css';
import { globals } from '@ui/design-system/layers.css';
import { hostClass } from '@ui/shell/scaffold';

/** 本件的规则一律挂在 `globals` 层里（样板收在这一处·口径见 `docs/ui-rebuild-m5-plan.md` §2）。 */
function atLegacy(selector: string, rule: Parameters<typeof globalStyle>[1]): void {
    globalStyle(selector, { '@layer': { [globals]: rule } });
}

atLegacy(`.${hostClass.bookBtn}`, {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    height: '30px',
    padding: '0 9px 0 5px',
    marginLeft: '12px',
    border: '1px solid var(--line2)',
    borderRadius: '999px',
    background: 'var(--on)',
    color: 'var(--ink2)',
    fontFamily: 'var(--sans)',
    fontSize: '12px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color .2s,box-shadow .2s,background .2s',
});
atLegacy(`.${hostClass.bookBtn} b`, {
    fontWeight: '600',
    color: 'var(--ink)',
    maxWidth: '140px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
});
atLegacy(`.${hostClass.bookBtn}:hover`, {
    borderColor: 'var(--ink3)',
    boxShadow: '0 2px 10px rgba(42,37,31,.10)',
});
