/** 显示档位＝字号、页面缩放、梗概字号三套档（旧平台顶栏 `Aa` 那一组·档位落 localStorage）。
 *  使用时机：壳装配时 `apply()` 一次；顶栏 Aa 弹层与 `Alt+[ ]`／`Alt+-=`／`Alt+0` 调 `step`／`reset`。
 *  口径：字号只设一个乘子 `--fsstep`（哪一段文字负它由作用域属性 `data-fs-scope` 定·机制见 `styles/fontScale.css`）；
 *        页面缩放走整页 `zoom`（连写死的小字一起缩）；
 *        梗概字号走 `--detsyn` 乘子（默认比全局字号大 30%）。这里不取数据、不碰切片。 */

/** 字号五档＝旧平台 `tools/web/00-core.js:31` 的档位乘子（基础值现在写在 `styles/fontScale.css` 的标尺里·
 *  按作用域求值，不再在这里乘——那样只能管到引用了 `--fs*` 的规则、且管不到内容区里写死的字号）。 */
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
        // 字号档位只交一个乘子：标尺在 `styles/fontScale.css` 里按作用域求值（外壳不跟、内容区跟）。
        root.style.setProperty('--fsstep', String(at(fsSteps, current.fs)));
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
