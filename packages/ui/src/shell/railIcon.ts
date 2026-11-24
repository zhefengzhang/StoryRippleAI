/** 栏头那几枚图标钮（原 `aiRailNotes.ts` 的 `railIcon()`·批注卡一族拆走后只剩三枚钮·就近收编成一个文件）。
 *  使用时机：`shell/aiRail.ts` 建「清空对话」「设置／会话」「收起栏」三枚钮时调它。
 *  口径：图标是内联 SVG（16×16 视框、`stroke:currentColor`），颜色与尺寸全由那枚钮的 class 给（不在这里写样式）。 */

/** 按路径串生成一枚图标钮：`className`／`id`／`title` 直接落在那枚 `button` 上。 */
export function railIcon(className: string, id: string, title: string, paths: readonly string[]): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.id = id;
    button.title = title;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('fill', 'none');
    group.setAttribute('stroke', 'currentColor');
    group.setAttribute('stroke-width', '1.5');
    group.setAttribute('stroke-linecap', 'round');
    group.setAttribute('stroke-linejoin', 'round');
    for (const d of paths) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        group.append(path);
    }
    svg.append(group);
    button.append(svg);
    return button;
}
