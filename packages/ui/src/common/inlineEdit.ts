/** 就地（内嵌）编辑＝旧 `tools/web/60-ops-editor.js` 的 `makeEditor`＋`mountEditor`＋`flipSave` 三件套：
 *  在原文那一枚元素的位置换成输入框（`.inl`），开框那个钮进编辑态变「保存」（加 `.pri`·带 `data-edkeep`），
 *  Ctrl+Enter（单行框 Enter）保存、Esc 取消、点框外丢弃改动并还原原文。
 *  使用时机：任何「点 ✎ 就地改一行／一句／一节」的面板都共用这一份（剧情面的梗概与台词、伏笔屏的条目文本）。
 *  限制：一次只开一个框（新开一个先收掉上一个·旧平台同一行为）；提交＝先收框还原再调 `onCommit`，
 *        不等回包（面板重画会把框带走，等回包反而停在「已禁用但仍在」的僵态·旧注释同口径）；
 *        与原文 trim 后一样＝只收框不提交；空值守卫归调用侧（旧 `toast('梗概不得清空')` 同位）。
 *        样式（`.inl`／`.act.pri`）已在逐字节移植件里（`ink.css:69`、`legacy-1.css:476`、`shell-legacy-2.css:43`）。 */

/** 一次就地编辑的把手（旧 `makeEditor` 回的 `ed`＋其 `_commit`／`_gone`）。 */
export interface InlineEditHandle {
    /** 收框并还原原文（不提交）。 */
    quit(): void;
    /** 提交当前值（与原文一样＝只收框）。 */
    commit(): void;
}

export interface InlineEditInput {
    /** 原文那一枚元素：就地换成输入框，收框时换回来（不新建节点·调用侧拿的引用才继续有效）。 */
    original: HTMLElement;
    /** 输入框初值：每次开框都从当前行重新取（不复用上一框的残留·§陷阱「状态不泄漏」）。 */
    value: string;
    /** 多行＝`textarea`（Ctrl+Enter 保存）；单行＝`input`（Enter 保存）。 */
    multiline: boolean;
    /** 开框那个钮：进编辑态变「保存」，点它＝提交（`data-edkeep` 让「点框外」监听认它·不先收框）。 */
    button: HTMLElement;
    /** 提交（先收框再调·失败与提示由调用侧处置）。 */
    onCommit(value: string): void;
    /** 收框之后（旧 `onCancel`＝重画一次·把还原后的行按现值重排）。台面不靠它：收框只把原文换回来，写成后走 `reload()` 重取重画。 */
    onQuit?(): void;
    /** 输入框的 title（默认照旧平台那句）。 */
    title?: string;
}

/** 屏上开着的框（一次只一个）。 */
let open: InlineEditHandle | null = null;

/** 收掉屏上开着的框（没开着＝什么都不做）。面板重画前先调一次，免得框被 `innerHTML` 带走而监听还挂在 `document` 上。 */
export function closeInlineEdit(): void {
    open?.quit();
}

/** 屏上是不是开着就地框（台面靠它判「手上有没落的字，先别重画」）。 */
export function inlineEditOpen(): boolean {
    return open !== null;
}

export function startInlineEdit(input: InlineEditInput): InlineEditHandle {
    open?.quit();
    const original = input.original;
    const button = input.button;
    const oldValue = input.value;
    const area: HTMLTextAreaElement | HTMLInputElement = input.multiline
        ? document.createElement('textarea')
        : document.createElement('input');
    area.className = 'inl';
    area.value = oldValue;
    if (input.multiline) {
        (area as HTMLTextAreaElement).rows = Math.max(6, Math.min(14, (oldValue.split('\n').length + 1) * 2));
    }
    area.title =
        input.title ??
        `就地改：${input.multiline ? 'Ctrl+Enter 保存、' : 'Enter 保存、'}Esc 取消·点框外丢弃改动不保存（写回前自动备份）`;

    // 开框那个钮进编辑态（旧 `flipSave`）：文案／提示／类／`data-edkeep`／`onclick` 五样都要还原得回去。
    const backLabel = button.textContent ?? '';
    const backTip = button.title;
    const backOnclick = button.onclick;
    button.textContent = '保存';
    button.title = '保存这一行（写前自动备份）';
    button.classList.add('pri');
    button.dataset.edkeep = '1';

    let handle: InlineEditHandle | null = null;
    let closed = false;

    const restore = (): void => {
        if (closed) {
            return;
        }
        closed = true;
        if (open === handle) {
            open = null;
        }
        document.removeEventListener('mousedown', onDown, true);
        button.textContent = backLabel;
        button.title = backTip;
        button.classList.remove('pri');
        // `data-edkeep` 不在这一拍里删：这一次「保存」还会冒到面板的委托监听（台面按 `data-bed`／`.dpen` 路由），
        // 标着它＝监听认出「这是刚提交完那一笔」·不再就地重开一个框；下一拍再点已换了人。
        window.setTimeout(() => {
            if (button.dataset.edkeep === '1') {
                delete button.dataset.edkeep;
            }
        }, 0);
        button.onclick = backOnclick;
        if (area.isConnected) {
            original.textContent = oldValue;
            area.replaceWith(original);
        }
        input.onQuit?.();
    };

    const commit = (): void => {
        const value = area.value;
        restore();
        if (value.trim() === oldValue.trim()) {
            return;
        }
        input.onCommit(value);
    };

    /** 点框外＝丢弃改动并还原原文（旧 `mountEditor` 的 mousedown 捕获·点同一行的「保存」钮不算框外）。 */
    function onDown(event: MouseEvent): void {
        const target = event.target;
        if (!(target instanceof Node)) {
            return;
        }
        if (!area.isConnected) {
            // 框已被面板重画带走：只把监听与钮还原，不再往页里塞节点。
            restore();
            return;
        }
        if (area.contains(target)) {
            return;
        }
        if (target instanceof Element && target.closest('[data-edkeep]') !== null) {
            return;
        }
        restore();
    }

    area.addEventListener('keydown', (event: Event) => {
        const key = event as KeyboardEvent;
        if (key.key === 'Escape') {
            key.preventDefault();
            key.stopPropagation();
            restore();
            return;
        }
        if (key.key === 'Enter' && (!input.multiline || key.ctrlKey || key.metaKey)) {
            key.preventDefault();
            commit();
        }
    });

    handle = { quit: restore, commit };
    open = handle;
    button.onclick = commit;
    original.replaceWith(area);
    area.focus();
    try {
        area.setSelectionRange(0, area.value.length);
    } catch {
        // 单行框在某些输入类型下不支持选区·不影响这一屏。
    }
    area.scrollTop = 0; // 全选会把多行框滚到末尾——回到开头让人看见前文
    document.addEventListener('mousedown', onDown, true);
    return handle;
}
