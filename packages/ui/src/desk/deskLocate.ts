/** 落那一拍＝深链 `?beat=` 与右栏「定位」／插件 `flow:locate` 的共同一段（台面那一屏只在原地贴选中，不重挂屏）。
 *  使用时机：`deskPanel` 挂载时带进 `?beat=`、`locate()` 交进来新目标、`reload()` 尾再补一次落点。
 *  限制：`beats` 是异步取的——认不出拍号就把待落点留着（下一次 `settle()` 才落），不猜最近那一拍；
 *        落上之后抹掉地址栏的 `?beat=`（不然刷新一次就再闪一次）；换章由调用侧 `clear()`（待落点只存一个）。 */
import type { BeatRowView } from '@contracts';
import type { FaceSel } from '@ui/desk/deskSelect';

export interface DeskLanding {
    /** 记下要落的那一拍（空串＝没有·顺带清掉旧的待落点）。 */
    set(beatId: string): void;
    /** 按现在这批 `beats` 落一次：落到就选中（顶到列表最上面＋闪一下）并清掉待落点。返回落没落上。 */
    settle(): boolean;
    clear(): void;
}

export function createBeatLanding(host: { beats: () => readonly BeatRowView[]; sel: FaceSel }): DeskLanding {
    let want = '';

    function dropParam(): void {
        const url = new URL(window.location.href);
        if (!url.searchParams.has('beat')) {
            return;
        }
        url.searchParams.delete('beat');
        window.history.replaceState(null, '', url);
    }

    return {
        set(beatId: string): void {
            want = beatId;
        },
        settle(): boolean {
            if (want === '') {
                return false;
            }
            const at = host.beats().findIndex((row) => row.beatId === want);
            if (at < 0) {
                // 这一章的拍还没取到（或就没有这一拍）：待落点留着，`reload` 尾会再落一次。
                return false;
            }
            host.sel.selectBeat(at, 'top', true);
            want = '';
            dropParam();
            return true;
        },
        clear(): void {
            want = '';
        },
    };
}
