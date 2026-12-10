/** 工作台三面的键位＝旧 `tools/web/99b-layer.js:4836` 那一段在新架构上的对应面。
 *  使用时机：`deskPanel` 挂载时 `attach()`、卸载时 `detach()`（面板的监听必须在 `unmount` 里注销·§硬约束 7）。
 *  口径：只在本屏挂着时听；焦点在输入格／按钮上时不拦键（那是控件自己的 Space／回车）；
 *        骨架面的 Space 不绑——选型只由页面上两步确认，不留一键写盘；
 *        数据与写盘都在台面那一侧，这一件只把按键翻成动作。 */

export interface DeskKeyDeps {
    /** 当前面里可选中的行数（0＝这一面没东西可选）。 */
    rowCount(): number;
    /** 当前选中的行序（-1＝没选中）。 */
    selIndex(): number;
    /** 选中某一绝对行序（贴 class＋滚到看得见）。 */
    moveTo(index: number): void;
    /** Space：翻选中那一拍／那一段的验收判定。 */
    flipSel(): void;
    /** A：给选中那一拍／那一段写批注。 */
    noteOnSel(): void;
    /** 1／2／3／4：按页签序切面。 */
    pickFace(order: number): void;
    /** C：展开／收起张力曲线。 */
    toggleCurve(): void;
    /** J：跳到下一处待处理批注（按当前面落对应的 item·从选中那条起·循环）。 */
    nextOpenNote(): void;
    /** P：开／收「本章正文待处理批注」浮窗（只正文面有这一钮）。 */
    openNoteSheet(): void;
    /** T：就地改这一章的章节名（只正文面有正文条；其他面按了就提示切面）。 */
    editTitle(): void;
    /** Esc：取消选中（高亮退回纸面）。 */
    clearSel(): void;
}

/** 这一屏认的页签数（多了不认·与 `deskPanel` 的 `faceOrder` 对账）。 */
const faceKeys = ['1', '2', '3', '4'];

export function createDeskKeys(deps: DeskKeyDeps): { attach(): void; detach(): void } {
    let wired = false;

    function onKey(event: KeyboardEvent): void {
        const target = event.target;
        if (target instanceof HTMLElement) {
            const tag = target.tagName;
            if (
                tag === 'INPUT' ||
                tag === 'TEXTAREA' ||
                tag === 'SELECT' ||
                tag === 'BUTTON' ||
                target.isContentEditable
            ) {
                return;
            }
        }
        if (event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        const count = deps.rowCount();
        const sel = deps.selIndex();
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            if (count === 0) {
                return;
            }
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            const from = sel < 0 ? (step > 0 ? -1 : count) : sel;
            deps.moveTo(Math.max(0, Math.min(count - 1, from + step)));
            return;
        }
        if (event.key === ' ' || event.key === 'Spacebar') {
            if (count === 0 || sel < 0) {
                return;
            }
            event.preventDefault();
            deps.flipSel();
            return;
        }
        if (event.key === 'a' || event.key === 'A') {
            if (count === 0) {
                return;
            }
            event.preventDefault();
            deps.noteOnSel();
            return;
        }
        if (event.key === 'c' || event.key === 'C') {
            event.preventDefault();
            deps.toggleCurve();
            return;
        }
        if (event.key === 'j' || event.key === 'J') {
            event.preventDefault();
            deps.nextOpenNote();
            return;
        }
        if (event.key === 'p' || event.key === 'P') {
            event.preventDefault();
            deps.openNoteSheet();
            return;
        }
        if (event.key === 't' || event.key === 'T') {
            event.preventDefault();
            deps.editTitle();
            return;
        }
        if (event.key === 'Escape') {
            if (sel < 0) {
                return;
            }
            deps.clearSel();
            return;
        }
        const order = faceKeys.indexOf(event.key);
        if (order >= 0) {
            event.preventDefault();
            deps.pickFace(order);
        }
    }

    return {
        attach(): void {
            if (wired) {
                return;
            }
            wired = true;
            document.addEventListener('keydown', onKey);
        },
        detach(): void {
            if (!wired) {
                return;
            }
            wired = false;
            document.removeEventListener('keydown', onKey);
        },
    };
}
