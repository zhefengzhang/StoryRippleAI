/** 虚拟列表＝只渲染视口内的行（上下各多渲染几行），清单再长 DOM 也只有几十行（§十七 5·§十二 反膨胀）。
 *  使用时机：行数无上界的清单屏（资产清单 1600＋ 行已接这一件；会话与批注屏行数有界、另有折叠钮，不接）。
 *  限制：要求**等高行**（行高在首帧实测一次·含 `row-gap`·之后按步长算窗口，不逐帧量）；
 *        宿主元素自己滚动（`overflow-y: auto`＋有界高度）；行内交互只靠真实节点自己的事件（不代理、不缓存节点）；
 *        卸载时注销滚动监听与未执行的帧（不留悬挂回调）。 */

import * as styles from './virtualList.css';

/** 一行的渲染函数：给一条数据回一个真实节点（不要求复用·只要求等高）。 */
export type RowRenderer<T> = (item: T) => HTMLElement;

export interface VirtualListOptions<T> {
    readonly render: RowRenderer<T>;
    /** 视口上下各多渲染几行（默认 4·防快速滚动露白）。 */
    readonly overscan?: number;
    /** 首帧实测失败时用的行高步长（默认 64 px·含间隙）。 */
    readonly rowHeightHint?: number;
    /** 每次重画后告知屏上真实行数（界面拿它写读数·就是虚拟化的现场证据）。 */
    readonly onRender?: (count: number) => void;
}

export interface VirtualList<T> {
    /** 换整批数据并重画可见窗（分页追加＝把已取到的全量再交给它）。 */
    setItems(items: readonly T[]): void;
    /** 清单尾部件（如「加载更多」钮）：始终在末尾，不参与窗口计算。 */
    setFooter(node: HTMLElement | null): void;
    /** 滚到第几行（选中项在屏外时用它）。 */
    scrollToIndex(index: number): void;
    /** 重新量一次行高并重画（换筛选条件后行高可能变时使用）。 */
    refresh(): void;
    /** 当前渲染在屏上的行数（自检与现场证据用）。 */
    renderedCount(): number;
    destroy(): void;
}

const defaultOverscan = 4;
const defaultHint = 64;

/** 在 `host`（自己滚动的容器）里挂一个虚拟列表。 */
export function createVirtualList<T>(host: HTMLElement, options: VirtualListOptions<T>): VirtualList<T> {
    const overscan = options.overscan ?? defaultOverscan;
    let rowStride = options.rowHeightHint ?? defaultHint;
    let items: readonly T[] = [];
    let footer: HTMLElement | null = null;
    let measured = false;
    let frame = 0;
    let rendered = 0;

    const topPad = document.createElement('div');
    topPad.className = styles.pad;
    const bottomPad = document.createElement('div');
    bottomPad.className = styles.pad;

    function gapPx(): number {
        const raw = window.getComputedStyle(host).rowGap;
        const value = Number.parseFloat(raw);
        return Number.isFinite(value) ? value : 0;
    }

    function paint(): void {
        const stride = rowStride + gapPx();
        const start = Math.max(0, Math.floor(host.scrollTop / stride) - overscan);
        const visible = Math.ceil(host.clientHeight / stride) + overscan * 2;
        const end = Math.min(items.length, start + visible);
        const rows: HTMLElement[] = [];
        for (let index = start; index < end; index += 1) {
            const item = items[index];
            if (item !== undefined) {
                rows.push(options.render(item));
            }
        }
        topPad.style.height = `${start * stride}px`;
        bottomPad.style.height = `${Math.max(0, (items.length - end) * stride)}px`;
        host.replaceChildren(topPad, ...rows, bottomPad, ...(footer === null ? [] : [footer]));
        rendered = rows.length;
        options.onRender?.(rendered);
        if (!measured && rows.length > 0) {
            const first = rows[0];
            const measuredHeight = first === undefined ? 0 : first.getBoundingClientRect().height;
            if (measuredHeight > 0) {
                rowStride = measuredHeight;
                measured = true;
            }
        }
    }

    function onScroll(): void {
        if (frame !== 0) {
            return;
        }
        frame = window.requestAnimationFrame(() => {
            frame = 0;
            paint();
        });
    }

    host.addEventListener('scroll', onScroll);
    paint();

    return {
        setItems(next: readonly T[]): void {
            items = next;
            paint();
        },
        setFooter(node: HTMLElement | null): void {
            footer = node;
            paint();
        },
        scrollToIndex(index: number): void {
            const stride = rowStride + gapPx();
            host.scrollTop = Math.max(0, index * stride - host.clientHeight / 3);
            paint();
        },
        refresh(): void {
            measured = false;
            paint();
        },
        renderedCount(): number {
            return rendered;
        },
        destroy(): void {
            host.removeEventListener('scroll', onScroll);
            if (frame !== 0) {
                window.cancelAnimationFrame(frame);
                frame = 0;
            }
            host.replaceChildren();
        },
    };
}
