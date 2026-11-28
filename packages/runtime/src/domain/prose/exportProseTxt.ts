/** 正文 txt 的字节内容（纯函数·无 I/O·§六）：只取段文字本体，不写 JSON 元数据与段号。
 *  使用时机：服务端导出用例在写盘前拿这一份文本；导出请求与文件落盘都由 `server/features/prose/exportProse.ts` 处理。
 *  限制：传统小说软件按「一行一段」读 txt——段与段之间只隔一个换行，不插空行、不加章节分隔线；
 *        段里自带的内换行保留（那是作者落笔的内容，不替他删）；首行＝章标题（软件据此认章）。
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
        lines.push(para.t);
    }
    return `${lines.join('\n')}\n`;
}

/** 导出件名（章名做文件名·不带路径分隔符·一律 .txt 后缀·空名传 `第N章.txt`）。 */
export function proseTxtFileName(chapter: ChapterName, requested: string): string {
    const raw = requested.trim() === '' ? chapter : requested.trim();
    const base = raw.replace(/[\\/:*?"<>|]/g, '-').replace(/\.txt$/i, '');
    return `${base === '' ? chapter : base}.txt`;
}
