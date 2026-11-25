/** `appears` 声明与章正文的对账＝假边要看得见（负责人 2026-11-25：`鬼族 ∉ 序章正文` 这一条以前无声进图）。
 *  使用时机：`buildGraph` 造 `appears_in` 边时现算——判据只在边诞生那一处，别在 CLI／端点／面板各补一份。
 *  限制：认的是**章件自带的正文段**（`paras[].t`）：没有正文段的章判不了（返回 null·不报）；
 *        本文件只 `import type`，裸 node 也能跑（CLI 的芯）。 */
import type { ChapterDoc, FactAppear, FactDoc } from '@contracts';

/** 章正文（`paras[].t` 拼起来）。没有正文段＝判不了，返回 null。 */
export function chapterTextOf(doc: ChapterDoc): string | null {
    if (doc.paras.length === 0) {
        return null;
    }
    return doc.paras.map((para) => para.t).join('\n');
}

/** 一个词在正文里出现几次（空串不算）。 */
function countIn(text: string, term: string): number {
    if (term === '') {
        return 0;
    }
    return text.split(term).length - 1;
}

/** 一条 `appears` 与正文对不对得上：对不上返回告警文案（null＝对得上）。
 *  判据认 **id 或 name 的本名**（`name` 带括注时只认括注前那截），**别名命中不算过关**：
 *  实测鬼族在序章只以别名「恶鬼」出现、妖族在第12章只以「白狐族」出现，要报的就是这两条
 *  （别名也挡＝假边照样无声进图）。别名命中只当旁证写进文案，帮人判是「档写错了名」还是「正文换了称呼」。 */
export function appearsWarning(doc: FactDoc, appear: FactAppear, text: string | null): string | null {
    if (text === null) {
        return null;
    }
    const head = doc.name.split('（')[0] ?? doc.name;
    if (countIn(text, doc.id) > 0 || countIn(text, head) > 0) {
        return null;
    }
    const aliasHits = doc.aliases.filter((alias) => countIn(text, alias) > 0);
    const note = aliasHits.length === 0 ? '' : `·正文只出现别名 ${aliasHits.map((alias) => `「${alias}」`).join('')}`;
    return `appears 与正文不符：${doc.id} ∉ ${appear.chapter}正文（声明 how=${appear.how}${note}）`;
}
