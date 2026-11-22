/** 界面开局态的三个小口子：本机存（存不进去不拦页面）、地址栏参数、以及「参数优先于本机」的开关读法。
 *  使用时机：页签停在哪一面、曲线开不开、右栏开不开、当前章是哪一章——这类「下一局该是什么样」的本机态都走这一份。
 *  口径：一律不抛（隐私模式／禁用存储时回空串）；地址栏参数只在明确给了值时才生效（`1`/`on`/`0`/`off`），
 *        没给就退回本机值，本机也没有才用默认（旧平台同一套三段判·`99b-layer.js:496`）。 */

/** 读本机存的一条（没有或存不进回空串）。 */
export function localGet(key: string): string {
    try {
        return window.localStorage.getItem(key) ?? '';
    } catch {
        return '';
    }
}

/** 写本机存的一条（存不进去只影响下一局的开局态·不拦这一屏）。 */
export function localSet(key: string, value: string): void {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // 存不进去就算了。
    }
}

/** 地址栏上的一个参数（没给回空串）。 */
export function urlParam(name: string): string {
    return new URLSearchParams(window.location.search).get(name) ?? '';
}

/** 地址栏带开关（`?x=1|on` 开·`?x=0|off` 关·没给回 null 让调用方退回本机值）。 */
export function urlFlag(name: string): boolean | null {
    const raw = urlParam(name);
    return raw === 'on' || raw === '1' ? true : raw === 'off' || raw === '0' ? false : null;
}
