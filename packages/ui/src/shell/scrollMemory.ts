/** 滚动位置记忆＝切屏、切章再回来时停在原来看到的那一处（旧平台 `smWire` 那一档口径）。
 *  使用时机：壳在每次挂载面板后调 `wireScrollMemory(容器, 屏名|章名)`。
 *  限制：只给「自己能滚的盒」记账（清单在选择器表里显式登记·不靠 `getComputedStyle`）；
 *        只在盒当前没滚过的时候回填，避免把用户正在看的位置盖掉。 */

/** 可滚盒清单＝样式里真正 `overflow:auto` 的那几个（新增面要在这里登记一行）。 */
const scrollHosts: string = [
    '.panel-body',
    '.table-scroll',
    '.prose-body',
    '.ck-body',
    '.cs-body',
    '.fo-body',
    '.sq-body',
    '.sess-body',
    '.assets-body',
    '.assets-list',
    '.lib-list',
    '.lib-reader',
    '.md-body',
    '.prefs-body',
    '.flow-body',
    '.state-body',
].join(',');

const prefix = 'novel-platform:scroll';
const wired = new WeakSet<HTMLElement>();
const saveMs = 250;

function roleOf(el: HTMLElement, root: HTMLElement, index: number): string {
    if (el === root) {
        return 'root';
    }
    if (el.id !== '') {
        return `#${el.id}`;
    }
    const first = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    return `.${first ?? 'el'}#${index}`;
}

function restore(el: HTMLElement, key: string): void {
    let saved: { x?: number; y?: number } | null = null;
    try {
        saved = JSON.parse(window.localStorage.getItem(key) ?? 'null') as { x?: number; y?: number } | null;
    } catch {
        saved = null;
    }
    if (saved === null) {
        return;
    }
    if (el.scrollLeft === 0 && typeof saved.x === 'number' && saved.x > 0) {
        el.scrollLeft = saved.x;
    }
    if (el.scrollTop === 0 && typeof saved.y === 'number' && saved.y > 0) {
        el.scrollTop = saved.y;
    }
}

export function wireScrollMemory(root: HTMLElement, signature: string): void {
    const hosts: HTMLElement[] = [root];
    for (const found of Array.from(root.querySelectorAll<HTMLElement>(scrollHosts))) {
        hosts.push(found);
    }
    hosts.forEach((el, index) => {
        const key = `${prefix}:${signature}:${roleOf(el, root, index)}`;
        if (!wired.has(el)) {
            wired.add(el);
            let timer: number = 0;
            el.addEventListener(
                'scroll',
                () => {
                    if (timer !== 0) {
                        return;
                    }
                    timer = window.setTimeout(() => {
                        timer = 0;
                        try {
                            window.localStorage.setItem(key, JSON.stringify({ x: el.scrollLeft, y: el.scrollTop }));
                        } catch {
                            // 存不进去就不记位置：不影响这一屏能用。
                        }
                    }, saveMs);
                },
                { passive: true }
            );
        }
        restore(el, key);
    });
}
