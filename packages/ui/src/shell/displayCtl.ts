/** 显示档位＝字号、梗概字号两套档（旧平台顶栏 `Aa` 那一组·档位落 localStorage）。
 *  使用时机：壳装配时 `apply()` 一次；顶栏 Aa 弹层与 `Alt+[ ]`／`Alt+0` 调 `step`／`reset`。
 *  口径：字号只设一个乘子 `--fsstep`（哪一段文字负它由作用域属性 `data-fs-scope` 定·机制见
 *        `design-system/surface.css.ts` 与 `styles/fontScale.css`）；
 *        梗概字号走 `--detsyn` 乘子（默认比全局字号大 30%）。这里不取数据、不碰切片。
 *
 *  **页面缩放不在这里做**（负责人 2026-12 定）：缩放交浏览器（Ctrl±，整屏原生缩放，浮层与 1px 线一起走）。
 *  自建 `zoom` 要在四处手工折算坐标，且与浏览器缩放叠在一起时两套刻度打架。字号仍由本件管。
 */
import { localGet, localSet } from '@ui/common/uiState';

/** 字号五档＝旧平台 `tools/web/00-core.js:31` 的档位乘子（基础值现在写在 `styles/fontScale.css` 的标尺里·
 *  按作用域求值，不再在这里乘——那样只能管到引用了 `--fs*` 的规则、且管不到内容区里写死的字号）。 */
const fsSteps: readonly number[] = [0.85, 1, 1.15, 1.3, 1.5];
const synSteps: readonly number[] = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
const synDefault: number = 3;
const uiKey = 'novel-platform:ui';

export interface DisplayState {
    fs: number;
    syn: number;
}

export interface DisplayCtl {
    state(): DisplayState;
    /** 调一档（越界不动）·返回调完的档位（顶栏读数与提示都要拿它）。 */
    step(which: 'fs' | 'syn', delta: number): DisplayState;
    reset(): DisplayState;
    /** 把当前档位写进根元素（启动与每次改动后都调）。 */
    apply(): DisplayState;
    /** 一行读数（顶栏 Aa 弹层与状态条共用）。 */
    label(): string;
    /** 字号的百分比（顶栏那组 `.uictl` 的读数位）。 */
    fsPercent(): string;
}

function at(table: readonly number[], index: number): number {
    return table[index] ?? 1;
}

function readState(): DisplayState {
    const out: DisplayState = { fs: 1, syn: synDefault };
    const raw = localGet(uiKey);
    if (raw !== '') {
        try {
            const saved = JSON.parse(raw) as Partial<DisplayState>;
            if (typeof saved.fs === 'number' && fsSteps[saved.fs] !== undefined) {
                out.fs = saved.fs;
            }
            if (typeof saved.syn === 'number' && synSteps[saved.syn] !== undefined) {
                out.syn = saved.syn;
            }
        } catch {
            // 档位读不出来就用默认值：显示偏好不该拦下启动。
        }
    }
    return out;
}

export function createDisplayCtl(onChange?: (state: DisplayState) => void): DisplayCtl {
    let current: DisplayState = readState();

    function persist(): void {
        localSet(uiKey, JSON.stringify(current));
    }

    function apply(): DisplayState {
        const root = document.documentElement;
        // 字号档位只交一个乘子：标尺在 `styles/fontScale.css` 里按作用域求值（外壳不跟、内容区跟）。
        root.style.setProperty('--fsstep', String(at(fsSteps, current.fs)));
        root.style.setProperty('--detsyn', String(synSteps[current.syn]));
        return current;
    }

    const ctl: DisplayCtl = {
        state: () => current,
        step: (which, delta) => {
            const table = which === 'fs' ? fsSteps : synSteps;
            const now = current[which];
            const next = Math.max(0, Math.min(table.length - 1, now + delta));
            if (next !== now) {
                current = { ...current, [which]: next };
                persist();
                apply();
                onChange?.(current);
            }
            return current;
        },
        reset: () => {
            current = { fs: 1, syn: synDefault };
            persist();
            apply();
            onChange?.(current);
            return current;
        },
        apply,
        label: () =>
            `字号 ${Math.round(at(fsSteps, current.fs) * 100)}% · 梗概 ${Math.round(at(synSteps, current.syn) * 100)}%`,
        fsPercent: () => `${Math.round(at(fsSteps, current.fs) * 100)}%`,
    };
    apply();
    return ctl;
}
