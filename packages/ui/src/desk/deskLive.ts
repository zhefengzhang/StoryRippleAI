/** 台面的「盘上被别人改过就自己刷新」那一层＝订阅数据切片 → 合并成一笔重取重画。
 *  使用时机：`desk/deskPanel.ts` 挂屏时建一份，卸载时 `dispose()`。
 *  为什么单起一件：台面读到的是好几片数据（`prose`／`beats`／`check`／`chapters`／`chapterstatus`），
 *  而一次外部改动会连着推好几条事件（改一次正文＝`prose`／`check`／`chapters`／`chapterstatus` 四条）——
 *  逐条重画就是同一帧里画四遍（闪四下）。这里把一串事件压成一笔。
 *  限制：**正在改稿（改稿抽屉开着）或就地开框时不打断**：手上有没落的字，重画会把框与字一起带走。
 *        这时改成盯一段（每 400 ms 看一次），收笔之后自己补刷一次；盯到 15 秒还没收就说一句（不静默吞）。
 *        订阅必须注销（`dispose()`·§四）。 */
import type { SliceKey } from '@contracts';
import { bindSlices } from '@ui/runtime/bindSlice';
import type { SliceStore } from '@ui/runtime/store';

/** 一串事件压成一笔的等待：比 watcher 的去抖窗口（150 ms）略长一点，够它把同一次落盘推完。 */
const coalesceMs = 220;

/** 手上有没落的字时，隔这么久看一次「收笔了没有」。 */
const busyPollMs = 400;

/** 盯这么久还没收笔就说一句（之后继续盯，只是不再重复说）。 */
const busyNoticeMs = 15000;

export interface DeskLiveDeps {
    /** 切片仓（合并订阅交给 `bindSlices`·与其它屏同一套机制）。 */
    store: SliceStore;
    /** 这几片变了就重画（台面读到的全部数据）。 */
    readonly slices: readonly SliceKey[];
    /** 现在能不能重画：正在改稿／就地开框＝`true`（这一笔先压住）。 */
    busy(): boolean;
    /** 重取并重画（走台面自己的 `reload`·不带 `swapping`）。 */
    refresh(): void;
    /** 压住太久要说一句（只说不做·禁静默）。 */
    notice(message: string): void;
}

export interface DeskLive {
    /** 注销全部订阅与定时器（台面卸载时调·不注销＝泄漏）。 */
    dispose(): void;
}

/** 建一份「外部改动 → 合并 → 重画」的订阅。 */
export function createDeskLive(deps: DeskLiveDeps): DeskLive {
    let timer: number | null = null;
    let waitingSince = 0;
    let noticed = false;
    let disposed = false;

    const clear = (): void => {
        if (timer !== null) {
            window.clearTimeout(timer);
            timer = null;
        }
    };

    /** 到点看一次：手上没字就重画（并把这一笔结掉）；有字就再等一拍。 */
    const settle = (): void => {
        timer = null;
        if (disposed) {
            return;
        }
        if (deps.busy()) {
            if (!noticed && Date.now() - waitingSince >= busyNoticeMs) {
                noticed = true;
                deps.notice('盘上这份件被别处改过了·这里正开着编辑没动屏，收笔后自动刷一次');
            }
            timer = window.setTimeout(settle, busyPollMs);
            return;
        }
        deps.refresh();
    };

    /** 来了一笔（或一串里的又一笔）：压一笔再画；已经在等就别把等待往后推（外部一直在写也要落一次）。 */
    const poke = (): void => {
        if (disposed || timer !== null) {
            return;
        }
        waitingSince = Date.now();
        timer = window.setTimeout(settle, coalesceMs);
    };

    // 合并交给 bindSlices（与其它屏同一套机制）；这里只留「忙时让住」这一层业务判断。
    const binding = bindSlices(deps.store, {
        slices: deps.slices,
        coalesceMs,
        onInvalidate: poke,
    });

    return {
        dispose(): void {
            disposed = true;
            clear();
            binding.dispose();
        },
    };
}
