/** 显示档位＝字号、页面缩放、梗概字号三套档（旧平台顶栏 `Aa` 那一组·档位落 localStorage）。
 *  使用时机：壳装配时 `apply()` 一次；顶栏 Aa 弹层与 `Alt+[ ]`／`Alt+-=`／`Alt+0` 调 `step`／`reset`。
 *  口径：字号只改 `--fs*` 令牌（正文与元信息各自跟着）；页面缩放走整页 `zoom`（连写死的小字一起缩）；
 *        梗概字号走 `--detsyn` 乘子（默认比全局字号大 30%）。这里不取数据、不碰切片。 */

/** 字号五档的基础值＝旧平台 `tools/web/00-core.js:31` 的 `FS_BASE`（运行时由 `apply()` 覆盖样式表里的 `--fs*` 声明·
 *  旧平台同一做法：`ink.css` 里写的是静态值，真正生效的是这一组乘档位后的值）。 */
const fsBase: Record<string, number> = { fs1: 11, fs2: 12.5, fs3: 14, fs4: 16, fs6: 20 };
const fsSteps: readonly number[] = [0.85, 1, 1.15, 1.3, 1.5];
const zoomSteps: readonly number[] = [0.8, 0.9, 1, 1.1, 1.2, 1.3];
const synSteps: readonly number[] = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
const synDefault: number = 3;
const uiKey = 'novel-platform:ui';

export interface DisplayState {
    fs: number;
    zoom: number;
    syn: number;
}

export interface DisplayCtl {
    state(): DisplayState;
    /** 调一档（越界不动）·返回调完的档位（顶栏读数与提示都要拿它）。 */
    step(which: 'fs' | 'zoom' | 'syn', delta: number): DisplayState;
    reset(): DisplayState;
    /** 把当前档位写进根元素（启动与每次改动后都调）。 */
    apply(): DisplayState;
    /** 一行读数（顶栏 Aa 弹层与状态条共用）。 */
    label(): string;
    /** 字号与缩放各自的百分比（顶栏那两组 `.uictl` 的读数位）。 */
    fsPercent(): string;
    zoomPercent(): string;
}

function at(table: readonly number[], index: number): number {
    return table[index] ?? 1;
}

function readState(): DisplayState {
    const out: DisplayState = { fs: 1, zoom: 2, syn: synDefault };
    try {
        const raw = window.localStorage.getItem(uiKey);
        if (raw !== null) {
            const saved = JSON.parse(raw) as Partial<DisplayState>;
            if (typeof saved.fs === 'number' && fsSteps[saved.fs] !== undefined) {
                out.fs = saved.fs;
            }
            if (typeof saved.zoom === 'number' && zoomSteps[saved.zoom] !== undefined) {
                out.zoom = saved.zoom;
            }
            if (typeof saved.syn === 'number' && synSteps[saved.syn] !== undefined) {
                out.syn = saved.syn;
            }
        }
    } catch {
        // 档位读不出来就用默认值：显示偏好不该拦下启动。
    }
    return out;
}

export function createDisplayCtl(onChange?: (state: DisplayState) => void): DisplayCtl {
    let current: DisplayState = readState();

    function persist(): void {
        try {
            window.localStorage.setItem(uiKey, JSON.stringify(current));
        } catch {
            // 存不进去（隐私模式这类）不影响本次会话里的显示。
        }
    }

    function apply(): DisplayState {
        const root = document.documentElement;
        const f = at(fsSteps, current.fs);
        for (const [name, px] of Object.entries(fsBase)) {
            root.style.setProperty(`--${name}`, `${Math.round(px * f * 10) / 10}px`);
        }
        root.style.zoom = String(zoomSteps[current.zoom]);
        root.style.setProperty('--detsyn', String(synSteps[current.syn]));
        return current;
    }

    const ctl: DisplayCtl = {
        state: () => current,
        step: (which, delta) => {
            const table = which === 'fs' ? fsSteps : which === 'zoom' ? zoomSteps : synSteps;
            const at = current[which];
            const next = Math.max(0, Math.min(table.length - 1, at + delta));
            if (next !== at) {
                current = { ...current, [which]: next };
                persist();
                apply();
                onChange?.(current);
            }
            return current;
        },
        reset: () => {
            current = { fs: 1, zoom: 2, syn: synDefault };
            persist();
            apply();
            onChange?.(current);
            return current;
        },
        apply,
        label: () =>
            `字号 ${Math.round(at(fsSteps, current.fs) * 100)}% · 缩放 ${Math.round(at(zoomSteps, current.zoom) * 100)}% · 梗概 ${Math.round(at(synSteps, current.syn) * 100)}%`,
        fsPercent: () => `${Math.round(at(fsSteps, current.fs) * 100)}%`,
        zoomPercent: () => `${Math.round(at(zoomSteps, current.zoom) * 100)}%`,
    };
    apply();
    return ctl;
}
