/** `SKILL.md` 的 YAML frontmatter 读数：只认开头 `---` 到下一个 `---`，块内按行切 `key: value`。
 *  使用时机：技能目录功能域（`GET /api/skills`）读八份技能件的 `name`／`description`。
 *  限制：不猜正则、不认嵌套——块里缩进的行算上一行的续行（折成一个空格）；未缩进的 `key:` 起新字段；
 *        没有 frontmatter（开头不是 `---`）＝空表，不抛错；`description` 原样取全文，不截断、不改写。 */
import type { FrontmatterFields } from './types';

/** 围栏（frontmatter 的起止标记）。 */
const fence = '---';

/** 一行新字段：`key: value`（键不许带缩进——缩进的行是上一行的续行）。 */
const keyLineRe = /^([A-Za-z][A-Za-z0-9_-]*):[ \t]?([\s\S]*)$/;

/** frontmatter 块内的一行是不是围栏（前后空白不算）。 */
function isFence(line: string): boolean {
    return line.trim() === fence;
}

/** 一份 md 的 frontmatter 字段（键只在块内认；没打开围栏＝空对象）。 */
export function frontmatterOf(text: string): FrontmatterFields {
    const fields: FrontmatterFields = {};
    // 开头那一位 BOM 不算内容（数据仓里有一份技能件带 BOM，不除掉它开头就不是 `---`）。
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    const start = lines.findIndex((line) => line.trim() !== '');
    if (start < 0 || !isFence(lines[start] ?? '')) {
        return fields;
    }
    let key = '';
    for (const line of lines.slice(start + 1)) {
        if (isFence(line)) {
            break;
        }
        const hit = keyLineRe.exec(line);
        if (hit !== null) {
            key = hit[1] ?? '';
            fields[key] = (hit[2] ?? '').trim();
            continue;
        }
        // 续行（缩进的多行值）：折成一行——只补内容，不改字。
        if (key !== '' && line.trim() !== '') {
            fields[key] = `${fields[key] ?? ''} ${line.trim()}`.trim();
        }
    }
    return fields;
}
