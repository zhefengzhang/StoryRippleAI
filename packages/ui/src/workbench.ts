/** 工作台＝旧平台那一屏的三面合成：剧情／正文／骨架共用当前章，切面不重新取章、不重新拼壳。
 *  这一件挂在 `packages/ui/src/` 下而不是某个功能域：按定义它是装配层——`scripts/ci-arch.mts` 的
 *  `uiFeatureOf` 只把 `ui/<功能域>/…` 算功能域（兄弟功能域互引判红），装配层引任何功能域是它的活。
 *  三面各自的面板文件不掺合成信息；成员面在 `register.ts` 里标 `navHidden`（顶栏不再单列·仍可深链直达）。
 *  使用时机：`register.ts` 登记这一屏；深链 `?w=desk&face=plot|prose|skeleton`（面名与旧平台一致·旧样式按 `body[data-mode]` 排）。
 *  口径：面按需挂载（第一次点开才挂·挂过就留着＝切面不丢已展开的状态与滚动位置）；切面同时把面名写进 `body[data-mode]`（旧版同一做法·`legacy-1.css:327` 就靠它）。 */
import type { ApiRouteKey } from '@contracts';
import { el } from '@ui/common/cells';
import type { PanelKeymapRow, PanelModule, UiContext } from '@ui/common/panelSlot';
import { createBeatsPanel } from '@ui/plot/beatsPanel';
import { createProsePanel } from '@ui/body/prosePanel';
import { createSkeletonPanel } from '@ui/design/skeletonPanel';

const faceLsKey = 'novel-platform:face';

interface FaceRow {
    readonly id: string;
    readonly label: string;
    readonly hint: string;
    readonly panel: PanelModule;
}

/** 面序与说明＝旧平台工作台那一排页签（剧情→正文→骨架）。 */
const faceRows: readonly FaceRow[] = [
    { id: 'plot', label: '剧情', hint: '逐拍规格与台本·按批分组', panel: createBeatsPanel() },
    { id: 'prose', label: '正文', hint: '纸面读正文·划选起批注·逐段判定', panel: createProsePanel() },
    { id: 'skeleton', label: '骨架', hint: '选型与候选（选型只由负责人判）', panel: createSkeletonPanel() },
];

function isFace(value: string): boolean {
    return faceRows.some((row) => row.id === value);
}

/** 开屏落在哪一面：地址栏 `?face=` → 上次记的 → 剧情（旧平台默认也是剧情面）。 */
function faceWanted(): string {
    const fromUrl = new URLSearchParams(window.location.search).get('face') ?? '';
    if (isFace(fromUrl)) {
        return fromUrl;
    }
    let stored = '';
    try {
        stored = window.localStorage.getItem(faceLsKey) ?? '';
    } catch {
        stored = '';
    }
    return isFace(stored) ? stored : 'plot';
}

function unionWrites(): readonly ApiRouteKey[] {
    const keys: ApiRouteKey[] = [];
    for (const row of faceRows) {
        for (const key of row.panel.writes ?? []) {
            if (!keys.includes(key)) {
                keys.push(key);
            }
        }
    }
    return keys;
}

/** 键位提示＝当前屏能按的键：三面挂过哪些就把哪些并进来（同一键同一动作只列一次）。 */
function unionKeymap(): readonly PanelKeymapRow[] {
    const rows: PanelKeymapRow[] = [];
    const seen = new Set<string>();
    for (const row of faceRows) {
        for (const item of row.panel.keymap ?? []) {
            const marker = `${item.keys}|${item.action}`;
            if (!seen.has(marker)) {
                seen.add(marker);
                rows.push(item);
            }
        }
    }
    return rows;
}

export function createDeskPanel(): PanelModule {
    const mounted = new Map<string, PanelModule>();
    const hosts = new Map<string, HTMLElement>();
    let ctxRef: UiContext | null = null;
    let tabs: HTMLElement | null = null;
    let activeId = faceWanted();

    function paintTabs(): void {
        if (tabs === null) {
            return;
        }
        tabs.replaceChildren();
        for (const row of faceRows) {
            const btn = document.createElement('button');
            btn.className = 'face-tab';
            btn.type = 'button';
            btn.textContent = row.label;
            btn.title = row.hint;
            if (row.id === activeId) {
                btn.classList.add('on');
            }
            btn.addEventListener('click', () => {
                activate(row.id);
            });
            tabs.append(btn);
        }
    }

    function mountFace(id: string): void {
        const row = faceRows.find((item) => item.id === id);
        const host = hosts.get(id);
        if (row === undefined || host === undefined || ctxRef === null || mounted.has(id)) {
            return;
        }
        row.panel.mount(host, ctxRef);
        mounted.set(id, row.panel);
    }

    function activate(id: string): void {
        if (!isFace(id)) {
            return;
        }
        activeId = id;
        try {
            window.localStorage.setItem(faceLsKey, id);
        } catch {
            // 隐私模式下存不进就行：面序只是偏好，不影响这一屏能用。
        }
        const url = new URL(window.location.href);
        url.searchParams.set('face', id);
        window.history.replaceState(null, '', url);
        document.body.dataset.mode = id;
        for (const row of faceRows) {
            const host = hosts.get(row.id);
            if (host !== undefined) {
                host.hidden = row.id !== id;
            }
        }
        paintTabs();
        mountFace(id);
    }

    return {
        id: 'desk',
        title: '工作台',
        // 三面各自的切片由三面自己取（这一屏不预取·进屏不全库扫·口径同资产面）。
        slices: [],
        writes: unionWrites(),
        keymap: unionKeymap(),
        mount(host: HTMLElement, ctx: UiContext): void {
            ctxRef = ctx;
            document.body.dataset.mode = activeId;
            tabs = el('div', 'face-tabs');
            const body = el('div', 'desk-faces');
            for (const row of faceRows) {
                const face = el('div', 'face-host');
                face.hidden = row.id !== activeId;
                hosts.set(row.id, face);
                body.append(face);
            }
            host.append(tabs, body);
            paintTabs();
            mountFace(activeId);
        },
        unmount(): void {
            for (const panel of mounted.values()) {
                panel.unmount?.();
            }
            mounted.clear();
            hosts.clear();
            tabs = null;
            ctxRef = null;
        },
    };
}
