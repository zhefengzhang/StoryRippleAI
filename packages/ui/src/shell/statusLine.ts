/** 底栏＝旧平台 `#status` 那一行（真源 `tools/web/00-core.js:166-168`·DOM 照它：一串「标签 <b>值</b>」＋右端键位提示）。
 *  使用时机：壳装配时建一个，每次挂屏与换章后 `render()` 一次；写回结果只走浮层提示，不进这一行。
 *  限制：只呈读数，不取数（章数与键位由壳喂进来·键位取面板登记的 `keymap`·一处一份）。 */
import type { PanelKeymapRow } from '@ui/common/panelSlot';
import * as ds from '@ui/design-system/kbd.css';
import { hostId } from '@ui/shell/scaffold';

export interface StatusReadings {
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

export interface StatusLine {
    render(readings: StatusReadings): void;
}

function piece(label: string, value: string): HTMLElement {
    const box = document.createElement('span');
    box.append(document.createTextNode(`${label} `));
    const val = document.createElement('b');
    val.textContent = value;
    box.append(val);
    return box;
}

export function createStatusLine(): StatusLine {
    const host = document.getElementById(hostId.status);

    return {
        render: (readings) => {
            if (host === null) {
                return;
            }
            host.replaceChildren();
            host.append(
                piece('服务', readings.host === '' ? '未起服务' : readings.host),
                piece('平台', `v${readings.version}`),
                piece('章', String(readings.chapters)),
                piece('屏', readings.panel),
                piece('当前章', readings.chapter === '' ? '未选' : readings.chapter)
            );
            if (readings.runtime !== undefined && readings.runtime !== '') {
                host.append(piece('运行', readings.runtime));
            }
            host.append(piece('数据源', '/api/*（按需切片·不内嵌）'), piece('闸门', 'npm run ci'));
            const keys = document.createElement('span');
            keys.style.marginLeft = 'auto';
            keys.append(document.createTextNode('键盘 '));
            for (const row of readings.keymap.slice(0, 8)) {
                const kbdBox = document.createElement('span');
                kbdBox.className = ds.kbd;
                kbdBox.textContent = row.keys;
                keys.append(kbdBox, document.createTextNode(` ${row.action} `));
            }
            const globalKeys = ['Alt+[ ] 字号', 'R 重取', 'Esc 收'];
            for (const text of globalKeys) {
                const kbdBox = document.createElement('span');
                kbdBox.className = ds.kbd;
                kbdBox.textContent = text.split(' ')[0] ?? '';
                keys.append(kbdBox, document.createTextNode(` ${text.split(' ').slice(1).join(' ') ?? ''} `));
            }
            host.append(keys);
        },
    };
}
