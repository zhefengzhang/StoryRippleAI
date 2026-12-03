/** 锚定定位＝把一块浮层摆到一个锚点旁边，放不下就翻到另一侧，再放不下就夹回视口里。
 *
 *  ## 解决什么
 *  仓里现在 **21 处 `position: fixed` 浮层各自手算 `left` / `top`**，写法大同小异但没有一处真会「翻」：
 *  `quotePop.ts` 是 `Math.min(window.innerWidth - w - edge, rect.left - 2)`——芯片贴到右缘时它只是**夹住**，
 *  浮层被推得离锚点很远，看着像凭空冒出来；`filterMenu.ts` 更是 `rect.left` 直接落，窄窗口下整个跑出屏幕。
 *  嵌进 DSH 会话标签后这个问题变严重：iframe 只有约 1150×820，比整窗窄得多（M3 实测）。
 *
 *  ## 三件事
 *  1. **翻（flip）**：优先 `top`，上边放不下就换 `bottom`（顺序由调用方给）。
 *  2. **挪（shift）**：选中的那一侧也放不下时，沿交叉轴推进视口内（不改变主轴选择）。
 *  3. **不放任出界**：两个轴都夹回视口；浮层本身比视口还大时贴起始边并标 `tight`。
 *
 *  ## 为什么是纯函数
 *  只吃矩形与尺寸、只吐坐标与结论，不碰 DOM。这样边界情形（贴四角、比视口还大、锚点在屏幕外）
 *  能在 Node 里逐条测，不用起浏览器；调用方拿到 `side` / `flipped` / `shifted` 可以据此改箭头方向、圆角。
 *
 *  ## 用法
 *  ```ts
 *  const placed = placeAnchor({
 *      anchor: chip.getBoundingClientRect(),
 *      size: { width: node.offsetWidth, height: node.offsetHeight },
 *      viewport: { width: window.innerWidth, height: window.innerHeight },
 *      prefer: [{ side: 'top', align: 'start' }, { side: 'bottom', align: 'start' }],
 *      gap: 6,
 *      edge: 8,
 *  });
 *  node.style.left = `${placed.left}px`;
 *  node.style.top = `${placed.top}px`;
 *  ```
 *
 *  ## 限制
 *  只做「矩形对矩形」的摆放，不认 `Popover API`、不认 `anchor-position`（前者要把浮层放进顶层，
 *  与现有 `position: fixed` 的叠层顺序冲突；后者 Chrome 158 支持但 Firefox 还不稳）。
 *  也不处理滚动容器裁剪——`position: fixed` 的祖先链上没有 `transform` / `filter` / `contain` 时它相对视口，
 *  这正是本仓的现状（`design-system/surface.css.ts` 刻意只加 `container-type`、不加 `contain`）。
 */

/** 浮层落在锚点的哪一侧。 */
export type PopoverSide = 'top' | 'bottom' | 'left' | 'right';

/** 沿交叉轴的对齐方式。 */
export type PopoverAlign = 'start' | 'center' | 'end';

/** 一种候选摆法。 */
export interface PopoverPlacement {
    readonly side: PopoverSide;
    readonly align: PopoverAlign;
}

/** 一个矩形（`getBoundingClientRect()` 的形状子集）。 */
export interface AnchorRect {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
}

/** 一块尺寸。 */
export interface BoxSize {
    readonly width: number;
    readonly height: number;
}

/** 视口尺寸。 */
export interface ViewportSize {
    readonly width: number;
    readonly height: number;
}

export interface PlaceAnchorOptions {
    /** 锚点矩形（芯片、按钮、选区）。 */
    readonly anchor: AnchorRect;
    /** 浮层的实际尺寸（`offsetWidth` / `offsetHeight`：布局像素，不吃缩放）。 */
    readonly size: BoxSize;
    /** 视口尺寸（`window.innerWidth` / `innerHeight`）。 */
    readonly viewport: ViewportSize;
    /** 候选摆法，按优先顺序（不给＝先上方、再下方，都左对齐）。 */
    readonly prefer?: readonly PopoverPlacement[];
    /** 浮层与锚点之间的缝。 */
    readonly gap?: number;
    /** 距视口边的最小距离。 */
    readonly edge?: number;
    /** 主轴上的微调（保持既有像素的 `-2` 这类历史偏移）。 */
    readonly offset?: number;
}

/** 摆放结果。 */
export interface PlacedBox {
    readonly left: number;
    readonly top: number;
    /** 实际用了哪一侧（可能不等于 `prefer[0].side`）。 */
    readonly side: PopoverSide;
    readonly align: PopoverAlign;
    /** 是不是翻了（没用上首选那一侧）。 */
    readonly flipped: boolean;
    /** 是不是沿某个轴被推过（不与首选坐标相同）。 */
    readonly shifted: boolean;
    /** 首选摆法放不下、最后靠夹取落位：这块浮层比可用空间还大。 */
    readonly tight: boolean;
}

const defaultPrefer: readonly PopoverPlacement[] = [
    { side: 'top', align: 'start' },
    { side: 'bottom', align: 'start' },
];

/** 一种摆法算出来的左上角（未做视口夹取）。 */
function coordsOf(
    placement: PopoverPlacement,
    anchor: AnchorRect,
    size: BoxSize,
    gap: number,
    offset: number
): { left: number; top: number } {
    const { side, align } = placement;
    if (side === 'top' || side === 'bottom') {
        const top = side === 'top' ? anchor.top - size.height - gap : anchor.top + anchor.height + gap;
        let left: number;
        if (align === 'start') {
            left = anchor.left + offset;
        } else if (align === 'end') {
            left = anchor.left + anchor.width - size.width + offset;
        } else {
            left = anchor.left + (anchor.width - size.width) / 2 + offset;
        }
        return { left, top };
    }
    const left = side === 'left' ? anchor.left - size.width - gap : anchor.left + anchor.width + gap;
    let top: number;
    if (align === 'start') {
        top = anchor.top + offset;
    } else if (align === 'end') {
        top = anchor.top + anchor.height - size.height + offset;
    } else {
        top = anchor.top + (anchor.height - size.height) / 2 + offset;
    }
    return { left, top };
}

/** 这个位置在视口里放得下吗（含四边留白）。 */
function fits(left: number, top: number, size: BoxSize, viewport: ViewportSize, edge: number): boolean {
    return (
        left >= edge - 0.5 &&
        top >= edge - 0.5 &&
        left + size.width <= viewport.width - edge + 0.5 &&
        top + size.height <= viewport.height - edge + 0.5
    );
}

/** 夹到视口里。浮层比视口还大时贴起始边（比两头都露出来好看，也让用户能滚到）。 */
function clampAxis(value: number, extent: number, limit: number, edge: number): number {
    if (extent + edge * 2 >= limit) {
        return edge;
    }
    return Math.max(edge, Math.min(limit - extent - edge, value));
}

/**
 * 算一个摆放结果。
 *
 * 判序：按 `prefer` 依次试「原样放得下」→ 全都不行时取**第一候选**、把两个轴都夹回视口里。
 * 「翻」换的是主轴（上↔下、左↔右）；「夹」只在放不下时兜底，不改主轴选择。
 */
export function placeAnchor(options: PlaceAnchorOptions): PlacedBox {
    const { anchor, size, viewport } = options;
    const prefer = options.prefer !== undefined && options.prefer.length > 0 ? options.prefer : defaultPrefer;
    const gap = options.gap ?? 0;
    const edge = options.edge ?? 8;
    const offset = options.offset ?? 0;
    const first = prefer[0] ?? defaultPrefer[0] ?? { side: 'top', align: 'start' };

    for (const placement of prefer) {
        const { left, top } = coordsOf(placement, anchor, size, gap, offset);
        if (fits(left, top, size, viewport, edge)) {
            return {
                left,
                top,
                side: placement.side,
                align: placement.align,
                flipped: placement.side !== first.side || placement.align !== first.align,
                shifted: false,
                tight: false,
            };
        }
    }

    const { left, top } = coordsOf(first, anchor, size, gap, offset);
    const clampedLeft = clampAxis(left, size.width, viewport.width, edge);
    const clampedTop = clampAxis(top, size.height, viewport.height, edge);
    return {
        left: clampedLeft,
        top: clampedTop,
        side: first.side,
        align: first.align,
        flipped: false,
        shifted: clampedLeft !== left || clampedTop !== top,
        tight: true,
    };
}
