/** 建书时要补齐的空模板件（只补缺的·已存在一律不动）。
 *  使用时机：`features/book/register.ts` 的建书那一笔在种子件之后调；启动时给当前书也补一次（旧书目录里没有）。
 *  口径（负责人 2026-11-27 定）：资产库**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）。
 *  口径（负责人 2026-11-27 定）：资产库与偏好档都**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）。
 *  形状照契约（`prefsFileSchema`／`factDocSchema`）·与 `scripts/init-project.mts` 的模板件同一份·`updatedAt` 不落（谁写谁负时刻）。
 *  资产模板＝五库通用的 v2 事实档（StoryGraph 形状）：内容与给 AI 的指引都由契约那张「类型→词条」真源表生成
 *        （`@contracts` 的 `factTemplateDoc()`）·建书这一条链与 `scripts/init-project.mts` 共用一份·不再各抄一遍；
 *        进图准入只有 `已入文/`·模板在 `候选` 不被图读；平台侧读链（卡面渲染·按条改走 `POST /api/factdoc`）
 *        与项目侧（AI 复制去改）都认这一份。
 *  限制：路径从登记来（`handle.dataFileOf('prefs')`·§8.5 不写死）；已有件不覆盖。 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { factTemplateDoc } from '@contracts';
import { atomicWriteLf, renderJson } from '@runtime';
import type { ServerContext } from '@server/context';

/** 五库三区（脚手架目录·与契约 `assetLibs`／`assetAreas` 同名单·脚本侧解析不了别名所以这里再写一次）。 */
const assetLibs = ['角色库', '种族库', '组织库', '场景库', '道具库'] as const;
const assetAreas = ['已入文', '待入文', '候选'] as const;

/** 空的偏好档（偏好屏开屏要的就是这一份）。 */
const emptyPrefsFile: Record<string, unknown> = {
    schemaVersion: 1,
    file: '章节创作偏好.json',
    role: '负责人的口味与判定（只写他说的·推断的标「推断·待实」）',
    owner: '负责人',
    sections: [],
};

/** 补齐这一本书的偏好档（登记里 `prefs` 那一行标了 `book`＝落当前书目录·只补缺的）·回了没回＝这次落了没有。 */
export async function ensureBookPrefsTemplate(ctx: ServerContext, bookDir: string): Promise<boolean> {
    const entry = ctx.handle.entriesOf('prefs')[0];
    if (entry === undefined) {
        ctx.logger.warn('登记里没有偏好档那一行，跳过补齐', { kind: 'prefs' });
        return false;
    }
    const abs = ctx.handle.absOfBook(`${bookDir}/${entry.dir}/${entry.file}`);
    if (existsSync(abs)) {
        return false;
    }
    mkdirSync(path.dirname(abs), { recursive: true });
    await atomicWriteLf(abs, renderJson(emptyPrefsFile, { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('补齐了这本书的偏好档（只补缺的）', { path: ctx.handle.relOf(abs) });
    return true;
}

/** 补齐这一本书的资产库脚手架（`<书目录>/资产库/` 五库三区＋一份通用模板件·都在位就什么都不做）。 */
export async function ensureAssetScaffold(ctx: ServerContext, bookDir: string): Promise<void> {
    const rootAbs = path.join(ctx.handle.absOfBook(bookDir), '资产库');
    for (const lib of assetLibs) {
        for (const area of assetAreas) {
            mkdirSync(path.join(rootAbs, lib, area), { recursive: true });
        }
    }
    const templateAbs = path.join(rootAbs, '角色库', '候选', '资产模板.json');
    if (existsSync(templateAbs)) {
        return;
    }
    await atomicWriteLf(templateAbs, renderJson(factTemplateDoc(), { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('补齐了这本书的资产库脚手架（五库三区＋通用模板件）', { path: ctx.handle.relOf(templateAbs) });
}
