/** 正文 txt 的字节内容（纯函数·无 I/O·§六）：只取段文字本体，不写 JSON 元数据与段号。
 *  使用时机：服务端导出用例在写盘前拿这一份文本（按章导与按全书导都走这一件）；导出请求与文件落盘都由 `server/features/prose/exportProse.ts` 处理。
 *  限制：传统小说软件按「一行一段」读 txt——段与段之间只隔一个换行，不插空行、不加章节分隔线；
 *        段里自带的内换行保留（那是作者落笔的内容，不替他删）；首行＝章标题（软件据此认章）。
 *        每一段自带的**行尾**换行剔掉（不然拼出来多一排空行·2026-12-03 实测）；
 *        末尾收一个换行（常见 txt 的正规收尾·不会再多出空行）；编码由写盘侧按 UTF-8 无 BOM 落。 */
import type { ChapterName, ChapterProseFile } from '@contracts';

/** 章标题行：只认正文件里的 `chapter`／`title`，不替作者另造书名行。 */
function titleLineOf(chapter: ChapterName, prose: ChapterProseFile): string {
    const title = prose.title.trim();
    return title === '' || title === chapter ? chapter : `${chapter} ${title}`;
}

/** 把一章正文拼成传统小说软件能直接加载的 txt 文本（UTF-8 编码由写盘侧负责）。 */
export function renderProseTxt(chapter: ChapterName, prose: ChapterProseFile): string {
    const lines = [titleLineOf(chapter, prose)];
    for (const para of prose.paras) {
        lines.push(String(para.t ?? '').replace(/\n+$/, ''));
    }
    return `${lines.join('\n')}\n`;
}

/** 导出件名（按章导拿章名、按全书导拿书名当默认名·不带路径分隔符·一律 .txt 后缀·空名退回默认名）。
 *  默认名不是章名品牌也能传（书名就是普通串），这里只拿它拼个合法文件名。 */
export function proseTxtFileName(defaultName: string, requested: string): string {
    const raw = requested.trim() === '' ? defaultName : requested.trim();
    const base = raw.replace(/[\\/:*?"<>|]/g, '-').replace(/\.txt$/i, '');
    return `${base === '' ? defaultName : base}.txt`;
}

/** 把整本书的正文拼成一份 txt（作者 2026-12-03 提「导出本书」）：章按传入顺序（调用侧按章号升序）·
 *  每一章＝`renderProseTxt` 那一块（首行章标题·一行一段·段间不空行）·章与章之间空一行（软件认章靠那一行标题）。
 *  传进来的章都空件（没一段）时回空串·由调用侧报「本书还没有正文」。 */
export function renderProseBookTxt(chapters: readonly { chapter: ChapterName; prose: ChapterProseFile }[]): string {
    const blocks = chapters
        .filter((item) => (item.prose.paras ?? []).length > 0)
        .map((item) => renderProseTxt(item.chapter, item.prose).replace(/\n+$/, ''));
    return blocks.length === 0 ? '' : `${blocks.join('\n\n')}\n`;
}
