/** 拖拽把手＝「按住一条边拖，改一个尺寸的那件事」，仓里现在有三份各写一遍：
 *
 *  | 位置 | 改什么 | 方向 | 收尾 |
 *  | :--- | :--- | :--- | :--- |
 *  | `common/sheetResize.ts` | 抽屉宽（写 `style.width`） | 往左拖变宽 | 落 `localStorage` |
 *  | `shell/railResize.ts` | 右栏宽（写 `--railw`） | 往左拖变宽 | 落 `localStorage` + `body` 上一个 dragging 类 |
 *  | 台面骨架（`desk/deskSkelView.ts` 一带） | 行高／块高 | 往下拖变高 | 不落盘 |
 *
 *  三份的骨架一模一样：`mousedown` 记起点 → `document` 上挂 `mousemove`／`mouseup` → 算差值 → 夹在 min/max 里
 *  → 写出去 → 收尾落盘。差别只在「写哪儿」和「要不要一个 dragging 类」。
 *
 *  ## 这一份只管骨架
 *  调用方给 `apply(size)`（你写哪儿我不管）与可选的 `commit(size)`／`dragging` 类名。
 *  位移一律是**布局像素**：页面缩放交浏览器后这里不再有任何 `zoom` 折算（M1 删掉的那一层）。
 *
 *  ## 为什么不用 Pointer Events
 *  仓里现有交互全是 `mousedown`／`mousemove`／`mouseup`。换 Pointer Events 会顺手带上「触屏拖拽」与
 *  「指针捕获」两件额外语义，而这一版只求把三份重复收成一份、行为一字不变。等有触屏需求时再换。
 *
 *  ## 限制
 *  一次只拖一个（`mousedown` 时若已有一个在拖，先把它收掉）。不做 `requestAnimationFrame` 节流：
 *  三个调用点的写入都是改一个 CSS 变量或一个 `style.width`，比一帧一次重排便宜得多，节流反而掉帧。
 */

/** 一次拖拽的配置。 */
export interface ResizeHandleOptions {
    /** 按下鼠标时算出的起始尺寸（拿不到就返回 0＝本次不拖）。 */
    readonly start: () => number;
    /** 拖动中算出的新尺寸（已夹过 min/max）。 */
    readonly apply: (size: number) => void;
    /** 松手时调（落盘、清 dragging 类）。省略＝不落盘。 */
    readonly commit?: (size: number) => void;
    /** 下限（含）。 */
    readonly min: number;
    /** 上限（含）。省略＝不设上限。注意它可以是函数：右栏的上限随视口宽变。 */
    readonly max?: number | (() => number);
    /** 拖哪个轴（`x`＝改宽，`y`＝改高）。 */
    readonly axis?: 'x' | 'y';
    /** 正方向：`-1`＝往左／往上拖变大（右栏、抽屉：把手在左边缘／下边缘）；`1`＝往右／往下拖变大。 */
    readonly direction?: -1 | 1;
    /** 拖动期间给 `document.body` 挂的类名（松手摘掉）。省略＝不挂。 */
    readonly draggingClass?: string;
    /** 拖动期间的鼠标指针（写 `body.style.cursor`）。省略＝不改。 */
    readonly cursor?: string;
}

/** 一个正在进行的拖拽（同一时刻只留一个）。 */
interface Active {
    stop: () => void;
}

/** 全局只留一个活动拖拽（`mousedown` 时先收掉上一个）。 */
let active: Active | null = null;

/** 把一个把手接到一件「拖一下就改尺寸」的事上；返回注销函数（换屏／重挂时调）。 */
export function wireResizeHandle(handle: HTMLElement, options: ResizeHandleOptions): () => void {
    const axis = options.axis ?? 'x';
    const direction = options.direction ?? -1;
    const clamp = (size: number): number => {
        const max = typeof options.max === 'function' ? options.max() : options.max;
        const upper = max === undefined ? Number.POSITIVE_INFINITY : max;
        return Math.max(options.min, Math.min(upper, size));
    };

    const onDown = (event: MouseEvent): void => {
        if (event.button !== 0) {
            return;
        }
        event.preventDefault();
        active?.stop();
        const begin = axis === 'x' ? event.clientX : event.clientY;
        const size0 = options.start();
        if (size0 <= 0) {
            return;
        }
        let current = size0;
        const body = document.body;
        const previousCursor = body.style.cursor;
        const move = (eventMove: MouseEvent): void => {
            const at = axis === 'x' ? eventMove.clientX : eventMove.clientY;
            current = clamp(size0 + direction * (at - begin));
            options.apply(current);
        };
        const stop = (): void => {
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', stop);
            if (options.draggingClass !== undefined) {
                body.classList.remove(options.draggingClass);
            }
            if (options.cursor !== undefined) {
                body.style.cursor = previousCursor;
            }
            if (active === self) {
                active = null;
            }
            options.commit?.(current);
        };
        const self: Active = { stop };
        active = self;
        if (options.draggingClass !== undefined) {
            body.classList.add(options.draggingClass);
        }
        if (options.cursor !== undefined) {
            body.style.cursor = options.cursor;
        }
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', stop);
    };

    handle.addEventListener('mousedown', onDown);
    return () => {
        handle.removeEventListener('mousedown', onDown);
        active?.stop();
    };
}

/** 停掉当前正在进行的拖拽（换屏时兜底：不让上一屏的 `mousemove` 留在 `document` 上）。 */
export function stopResize(): void {
    active?.stop();
}
