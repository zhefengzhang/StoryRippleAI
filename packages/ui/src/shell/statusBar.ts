/** 底栏＝平台此刻在跑什么（服务·章数·当前屏·数据源与闸门）＋随屏的键位提示（旧平台 `#status` 那一行）。
 *  使用时机：壳装配时建一个；每次挂屏后 `render()` 一次，写回结果只走浮层提示不进这一行。
 *  限制：这里只呈读数，不取数（章数由壳喂进来·键位取面板登记的 `keymap`·一处一份）。 */
import type { PanelKeymapRow } from '@ui/common/panelSlot';

export interface StatusBarReadings {
    /** 服务地址（`location.host`·没起服务时写清楚）。 */
    host: string;
    /** 平台版本（与 `/api/health` 同源）。 */
    version: string;
    /** 章数读数。 */
    chapters: number;
    /** 当前屏名。 */
    panel: string;
    /** 当前章。 */
    chapter: string;
    /** 这一屏登记的键位（面板那份·不另写一份）。 */
    keymap: readonly PanelKeymapRow[];
    /** 扫盘与缓存这类运行读数（一行短文本·可空）。 */
    runtime?: string;
}

export interface StatusBar {
    render(readings: StatusBarReadings): void;
    readonly node: HTMLElement;
}

function piece(label: string, value: string): HTMLElement {
    const box = document.createElement('span');
    box.className = 'st-piece';
    const name = document.createElement('span');
    name.className = 'st-name';
    name.textContent = label;
    const val = document.createElement('b');
    val.textContent = value;
    box.append(name, val);
    return box;
}

function hint(row: PanelKeymapRow): HTMLElement {
    const box = document.createElement('span');
    box.className = 'st-hint';
    const keys = document.createElement('kbd');
    keys.textContent = row.keys;
    const act = document.createElement('span');
    act.textContent = row.action;
    box.append(keys, act);
    return box;
}

export function createStatusBar(node: HTMLElement): StatusBar {
    return {
        node,
        render: (readings) => {
            node.replaceChildren();
            node.append(
                piece('服务', readings.host === '' ? '未起服务' : readings.host),
                piece('平台', `v${readings.version}`),
                piece('章', String(readings.chapters)),
                piece('屏', readings.panel),
                piece('当前章', readings.chapter === '' ? '未选' : readings.chapter)
            );
            if (readings.runtime !== undefined && readings.runtime !== '') {
                node.append(piece('运行', readings.runtime));
            }
            node.append(piece('数据源', '切片 `/api/*`（按需取·不内嵌）'));
            if (readings.keymap.length > 0) {
                const keys = document.createElement('span');
                keys.className = 'st-keys';
                for (const row of readings.keymap.slice(0, 8)) {
                    keys.append(hint(row));
                }
                node.append(keys);
            }
        },
    };
}
