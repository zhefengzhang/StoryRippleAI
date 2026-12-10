/** 章名的中文写法＝给「读」的那几面用的（作者 2026-12-03 提：阅读页标题要写成「第八章 江岸清缴」这样）。
 *  使用时机：阅读屏的页内标题、目录项、上一章／下一章钮；编辑那几面（章轨、正文条、批注屏）不改，
 *            它们认的是文件身份 `第N章`（章号＝正文件与章件的键·改了会对不上盘上的件）。
 *  口径：`序章` 原样；1—99 走中文数字（8→八·10→十·11→十一·20→二十·21→二十一·30→三十…）；
 *        100 以上不硬造（回 `第N章` 原样·一百万字以内用不上）。 */

const digits: readonly string[] = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 1—99 的中文数（超出范围回 null·调用侧退回阿拉伯写法）。 */
function cnNumber(n: number): string | null {
    if (!Number.isInteger(n) || n < 1 || n > 99) {
        return null;
    }
    if (n < 10) {
        return digits[n] ?? null;
    }
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    const head = tens === 1 ? '十' : `${digits[tens] ?? ''}十`;
    return ones === 0 ? head : `${head}${digits[ones] ?? ''}`;
}

/** 把 `第12章` 写成 `第十二章`；`序章` 原样；认不出号或超范围就原样回。 */
export function chapterLabel(name: string): string {
    if (name === '序章') {
        return '序章';
    }
    const hit = /^第(\d+)章$/.exec(name);
    if (hit === null || hit[1] === undefined) {
        return name;
    }
    const cn = cnNumber(Number(hit[1]));
    return cn === null ? name : `第${cn}章`;
}
