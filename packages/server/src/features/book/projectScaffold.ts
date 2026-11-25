/** 建书时要补齐的**项目级**空模板件（只补缺的·已存在一律不动）。
 *  使用时机：`features/book/register.ts` 的建书那一笔在种子件之后调。
 *  口径（负责人 2026-11-26 报的缺口）：新建一本书后偏好屏不能开屏就「数据件不存在」——
 *        偏好是全书共用的一份（项目根·§6.10 分界），缺了就在这一笔补上；
 *        形状照契约（`prefsFileSchema`）·与 `scripts/init-project.mts` 的模板件同一份·`updatedAt` 不落（谁写谁负时刻）。
 *  限制：路径从登记来（`handle.dataFileOf('prefs')`·§8.5 不写死）；已有件不覆盖。 */
import { existsSync } from 'node:fs';
import { atomicWriteLf, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';

/** 空的偏好档（偏好屏开屏要的就是这一份）。 */
const emptyPrefsFile: Record<string, unknown> = {
    schemaVersion: 1,
    file: '章节创作偏好.json',
    role: '负责人的口味与判定（只写他说的·推断的标「推断·待实」）',
    owner: '负责人',
    sections: [],
};

/** 补齐偏好档（项目根那一份）·回了没回＝这次落了没有。 */
export async function ensureProjectPrefsTemplate(ctx: ServerContext): Promise<boolean> {
    const abs = ctx.handle.dataFileOf('prefs');
    if (existsSync(abs)) {
        return false;
    }
    await atomicWriteLf(abs, renderJson(emptyPrefsFile, { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('建书补齐了项目根的偏好档（只补缺的）', { path: ctx.handle.relOf(abs) });
    return true;
}
