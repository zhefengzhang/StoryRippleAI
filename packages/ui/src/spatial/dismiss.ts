/** 浮层的「点外面收 / Esc 收」＝仓里 5 处各写一遍的那段收尾逻辑。
 *
 *  ## 现状
 *  `bookPop.ts` / `filterMenu.ts` / `railSettings.ts` / `quoteChip.ts` / `deskNoteSheet.ts` 都各写了一份：
 *  打开时 `document.addEventListener('click', onOutside, true)` + `document.addEventListener('keydown', onKey)`，
 *  关闭时逐条 `removeEventListener`。抄错一次的后果是「点别处收不掉」或「已经关了还在响应 Esc」。
 *
 *  ## 这一份做什么
 *  把「按什么判外面」「按什么判关」收成参数，挂与摘都走一个 `AbortController`（与 `scope` 同一底座）：
 *
 *  ```ts
 *  const dismiss = wireDismiss({
 *      isInside: (target) => pop.contains(target) || button.contains(target),
 *      onDismiss: () => close(),
 *  });
 *  // 关闭时
 *  dismiss();
 *  ```
 *
 *  ## 三条口径（照现有五处的最小公约数）
 *  - `click` 用**捕获**阶段（`true`）：面板里重画换掉节点时冒泡阶段拿不到 → 判成外面 → 点一下就把窗收了。
 *  - `Esc` 一律收（五处都是这样）。
 *  - `isInside` 只判「该不该当成里面」；判不了的（比如目标已被重画移出 DOM）算里面，宁可不收。
 *
 *  ## 两种判法
 *  - `isInside(target)`：只看目标节点。大多数浮层够用。
 *  - `isInsideEvent(event)`：拿到整个事件（可以走 `composedPath()`）。**浮层里的钮会在自己的 click 处理器里
 *    重画换掉节点**，那一下冒泡到 `document` 时 `target` 已经离开 DOM——只能按事件路径判。
 *    两处需要这个：`quoteChip`（点「删除」第一下就把钮换成「确认删?」）与 `deskNoteSheet`（点一下重画行）。
 *
 *  ## 限制
 *  不负责把浮层从 DOM 上摘掉（那是调用方 `onDismiss` 的事）。也不管「编辑态不因点别处而收」
 *  这类业务规则——那种情形调用方在 `onDismiss` 里自己判。
 */

export interface DismissOptions {
    /** 这个事件目标算不算「浮层里面」（判不了就返回 true：宁可不收）。与 `isInsideEvent` 二选一。 */
    readonly isInside?: (target: Node) => boolean;
    /** 看整个事件（可走 `composedPath()`）。与 `isInside` 二选一。 */
    readonly isInsideEvent?: (event: MouseEvent) => boolean;
    /** 该收了（移除浮层、清状态）。 */
    readonly onDismiss: () => void;
    /** 要不要听 `Esc`（默认听）。 */
    readonly escape?: boolean;
    /** `Esc` 要不要先 `preventDefault` + `stopPropagation`（默认不拦：页面上还有别的 Esc 语义）。 */
    readonly consumeEscape?: boolean;
}

/** 挂上「点外面收 / Esc 收」，返回注销函数（可重入）。 */
export function wireDismiss(options: DismissOptions): () => void {
    const controller = new AbortController();
    const { signal } = controller;
    let done = false;

    const onOutside = (event: MouseEvent): void => {
        if (done) {
            return;
        }
        const target = event.target;
        if (!(target instanceof Node)) {
            return;
        }
        let inside: boolean;
        try {
            if (options.isInsideEvent !== undefined) {
                inside = options.isInsideEvent(event);
            } else if (options.isInside !== undefined) {
                inside = options.isInside(target);
            } else {
                inside = false;
            }
        } catch {
            // 判的时候抛（节点已被重画换掉）：按「里面」处理，别突然收窗。
            inside = true;
        }
        if (!inside) {
            options.onDismiss();
        }
    };

    const onKey = (event: KeyboardEvent): void => {
        if (done) {
            return;
        }
        if (event.key === 'Escape') {
            if (options.consumeEscape === true) {
                event.preventDefault();
                event.stopPropagation();
            }
            options.onDismiss();
        }
    };

    // 捕获阶段：浮层里的按钮自己重画换掉节点时，冒泡阶段已经找不到它了（五处原有写法都是 `true`）。
    document.addEventListener('click', onOutside, { capture: true, signal });
    if (options.escape !== false) {
        document.addEventListener('keydown', onKey, { signal });
    }

    return () => {
        if (done) {
            return;
        }
        done = true;
        controller.abort();
    };
}
