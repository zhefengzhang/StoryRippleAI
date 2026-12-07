/** 写回钮的「正在保存」态＝把状态机与那枚钮连起来（修一处实测出来的漏：
 *  全仓 `disabled = true` 有 10 处、`disabled = false` 只有 8 处——两处在异常路径上没恢复，钮会一直灰着）。
 *
 *  ## 用法
 *  ```ts
 *  wireWriteButton(save, ctx, 'POST /api/prefs', () => sendSave(false));
 *  ```
 *  点一下 → 钮禁用并显示「保存中…」→ 走 `writes.run` → 成或败都恢复（`finally` 语义）。
 *
 *  ## 为什么不用 `disabled` 属性就够了
 *  光设 `disabled` 会让钮「跳一下」：文案与宽度都变，长文案还会挤动旁边。这里保留原宽度、
 *  只换文案与 `aria-busy`，并**一定要还原原文案**（异常也不能把钮留在「保存中…」）。
 *
 *  限制：只管「一枚钮对一次写回」；同一钮并发两次写回不在本件处理（调用侧该自己防）。
 *  不自己调 `handleWriteFailure`：失败仍由调用侧处置（它知道该插到哪一行）——本件只保证钮会复原。 */
import type { UiContext } from '@ui/common/panelSlot';

/** 把一枚写回钮接到状态机上：点它就跑 `action`，期间禁用并显示「保存中…」，结束后一定复原。
 *  `key`＝状态键（同一屏有两条写回就传两个不同的键，别互相盖状态）。 */
export function wireWriteButton(
    button: HTMLButtonElement,
    ctx: UiContext,
    key: string,
    action: () => Promise<void>
): void {
    const label = button.textContent ?? '';
    const width = button.getBoundingClientRect().width;
    button.onclick = () => {
        if (button.disabled) {
            return;
        }
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.textContent = '保存中…';
        // 保留原位宽：文案变短时不让旁边的元素跟着挪（量不到宽＝这枚钮还没上屏，不锁宽）。
        if (width > 0) {
            button.style.minWidth = `${width}px`;
        }
        void ctx.writes
            .run(key, action)
            .catch(() => {
                // 失败的呈现由调用侧的 handleWriteFailure 负责（它知道插在哪一行）；这里只保证钮复原。
            })
            .finally(() => {
                button.disabled = false;
                button.removeAttribute('aria-busy');
                button.textContent = label;
                button.style.minWidth = '';
            });
    };
}

/** 没有状态机参与、但同样需要「跑期间禁用」的钮（比如纯本地动作）。
 *  与上面同一个语义：一定复原，绝不让钮停在灰着。 */
export function whileDisabled(button: HTMLButtonElement, run: () => Promise<void>): void {
    const label = button.textContent ?? '';
    button.disabled = true;
    void run()
        .catch(() => {
            // 错误交给调用侧呈现。
        })
        .finally(() => {
            button.disabled = false;
            button.textContent = label;
        });
}
