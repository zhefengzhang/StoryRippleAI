/** 台面（工作台）用的两个小工具：转义与「按旧 markup 拼一段」。
 *  使用时机：台面与卡带的结构照旧平台（`tools/web/99b-layer.js` 的字符串模板），
 *          这里提供同一个拼法，避免为对齐像素把同一套结构写成两套 DOM 构建代码。
 *  口径：所有插进去的值一律先 `esc()`（旧版每个字段都走 `esc()`·同一把尺）；
 *        只有我们自己写的标签骨架进 HTML，数据一律当文本转义。 */

/** 与旧 `00-core.js:10 esc()` 同一转义集（`& < > " '`）·入参按类型分披（不用 `String(unknown)`·`no-base-to-string`）。 */
export function esc(value: unknown): string {
    return toText(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toText(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    if (value === null || value === undefined) {
        return '';
    }
    return JSON.stringify(value);
}

/** 把一段 HTML 片段换成节点（返回第一个元素·空串回 null）。 */
export function frag(html: string): HTMLElement | DocumentFragment | null {
    if (html === '') {
        return null;
    }
    const box = document.createElement('template');
    box.innerHTML = html;
    return box.content.childElementCount === 1 ? (box.content.firstElementChild as HTMLElement) : box.content;
}
