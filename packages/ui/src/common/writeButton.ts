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
import { handleWriteFailure, type WriteFailureHandlers } from '@ui/common/conflictBar';

/** 跑一次写回：状态机与 409 处置一次做完。
 *
 *  以前每个写回点是「try { await requestApi } catch { handleWriteFailure }」，两头各写一半：
 *  既没把 `saving` 推上去（壳看不到「正在保存」），也忘了失败时可能留下的钮态。
 *  这个函数把两件事接起来，调用点只剩一行：
 *
 *  ```ts
 *  const out = await writeVia(ctx, 'POST /api/review', () => requestApi('POST /api/review', body), {
 *      notify: (m, l) => ctx.notify(m, l),
 *      forceRetry: () => void writeReview({ ...body, force: true }, label),
 *      reload: () => deps.reload(),
 *      anchor: () => deps.list(),
 *  });
 *  if (out !== null) { ...成功分支... }
 *  ```
 *
 *  返回 `T | null`：`null`＝这一笔没成（409 或其它错都已由 `handleWriteFailure` 处置完）。
 *  刻意**不抛**：调用点原先就是 catch 后就地了结，不抛才不会把老路径上的行为改掉。
 *
 *  `ctx` 传 `null` ＝ 不推状态（只做 409 处置）——给那些拿不到 `UiContext`、只拿到零散回调的
 *  界面件用（如右栏设置）。不传就退化成旧行为；**绝不拿一个临时实例顶替**：
 *  那会把状态推到一个没人订阅的仓库里，看着做了、其实没效果。
 *
 *  `key`＝状态键，同一屏两条写回传两个不同键（如 `'review'`／`'review:#b12'`），否则会互相盖状态。 */
export async function writeVia<T>(
    ctx: Pick<UiContext, 'writes'> | null,
    key: string,
    action: () => Promise<T>,
    handlers: WriteFailureHandlers,
    options: {
        onSettled?: (value: T) => void;
    } = {}
): Promise<T | null> {
    try {
        if (ctx === null) {
            const value = await action();
            options.onSettled?.(value);
            return value;
        }
        return await ctx.writes.run(key, action, {
            // 409 的判定与处置仍归 conflictBar（它认识「插到哪一行」），这里只把状态记对。
            onConflict: (error) => {
                const now =
                    error !== null && typeof error === 'object' && 'detail' in error
                        ? ((error as { detail?: Record<string, unknown> }).detail ?? {})
                        : {};
                const isConflict =
                    error !== null && typeof error === 'object' && (error as { status?: unknown }).status === 409;
                return isConflict
                    ? { nowHash: typeof now['now'] === 'string' ? now['now'] : '', label: '这一笔' }
                    : null;
            },
            onSettled: options.onSettled,
        });
    } catch (error) {
        handleWriteFailure(error, handlers);
        return null;
    }
}

/** 与 `writeVia` 同义，但把「失败到底是撞锁还是别的错」也交回调用侧。
 *
 *  给「一摞条目逐条写·撞锁就停在这一条并回一句话」那种场景用（`noteWrites`／`quoteNote`）。
 *  这些调用点原来就靠 `handleWriteFailure()` 的返回值分支，拆成两个函数比把一个函数改成
 *  “有时回值、有时回对象”的联合类型干净：其余 23 处调用点保持 `T | null` 不变。
 *
 *  **不用模块级变量记“最近一次”**：那是隐式共享状态，一旦有并发（或调用侧忘了先读）
 *  就会读错别人的结果；这里把结果装进返回值，逐次隔离。 */
export async function writeViaClassified<T>(
    ctx: Pick<UiContext, 'writes'> | null,
    key: string,
    action: () => Promise<T>,
    handlers: WriteFailureHandlers,
    options: { onSettled?: (value: T) => void } = {}
): Promise<{ ok: true; value: T } | { ok: false; conflict: boolean; error: unknown }> {
    try {
        if (ctx === null) {
            const value = await action();
            options.onSettled?.(value);
            return { ok: true, value };
        }
        const value = await ctx.writes.run(key, action, {
            onConflict: (error) => {
                const now =
                    error !== null && typeof error === 'object' && 'detail' in error
                        ? ((error as { detail?: Record<string, unknown> }).detail ?? {})
                        : {};
                const isConflict =
                    error !== null && typeof error === 'object' && (error as { status?: unknown }).status === 409;
                return isConflict
                    ? { nowHash: typeof now['now'] === 'string' ? now['now'] : '', label: '这一笔' }
                    : null;
            },
            onSettled: options.onSettled,
        });
        return { ok: true, value };
    } catch (error) {
        const conflict = handleWriteFailure(error, handlers);
        return { ok: false, conflict, error };
    }
}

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
