/** 建书时要补齐的空模板件（只补缺的·已存在一律不动）。
 *  使用时机：`features/book/register.ts` 的建书那一笔在种子件之后调；启动时给当前书也补一次（旧书目录里没有）。
 *  口径：资产库**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）。
 *  口径：资产库与偏好档都**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）。
 *  形状照契约（`prefsFileSchema`／`factDocSchema`）·与 `scripts/init-project.mts` 的模板件同一份·`updatedAt` 不落（谁写谁负时刻）。
 *  资产模板＝五库通用的 v2 事实档（StoryGraph 形状）：内容与给 AI 的指引都由契约那张「类型→词条」真源表生成
 *        （`@contracts` 的 `factTemplateDoc()`）·建书这一条链与 `scripts/init-project.mts` 共用一份·不再各抄一遍；
 *        进图准入只有 `已入文/`·模板在 `候选` 不被图读；平台侧读链（卡面渲染·按条改走 `POST /api/factdoc`）
 *        与项目侧（AI 复制去改）都认这一份。
 *  限制：路径按当前书目录的约定名（偏好档与自述件都不在登记里——书侧件）；已有件不覆盖。 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { BooksFile, PrefsFile } from '@contracts';
import { factTemplateDoc, normalizeCreationMode, prefsFileSchema } from '@contracts';
import {
    atomicWriteLf,
    bookProjectFileName,
    bookProjectPlatformKeys,
    buildBookProjectFile,
    nowStamp,
    renderJson,
} from '@runtime';
import { readRegistrySection } from '@server/features/book/registryFile';
import type { ServerContext } from '@server/context';

/** 五库三区（脚手架目录·与契约 `assetLibs`／`assetAreas` 同名单·脚本侧解析不了别名所以这里再写一次）。 */
const assetLibs = ['角色库', '种族库', '组织库', '场景库', '道具库'] as const;
const assetAreas = ['已入文', '待入文', '候选'] as const;

/** 通用偏好模板：建书时注入 8 节跨书口味，题材专属偏好由作者自行增补。 */
function defaultPrefsFile(ctx: ServerContext): PrefsFile {
    const templateAbs = path.join(
        path.dirname(ctx.handle.absOfRegistered(ctx.handle.file.flowTemplate)),
        '章节创作偏好.json'
    );
    const parsed = prefsFileSchema.safeParse(JSON.parse(readFileSync(templateAbs, 'utf8')));
    if (!parsed.success) {
        throw new Error(`偏好模板不合契约：${templateAbs}`);
    }
    return parsed.data;
}

/** 补齐这一本书的偏好档（`章节创作偏好.json` 归书籍项目侧·平台不登记不持有——
 *  按当前书目录的约定名补一份通用口味模板·只补缺的）·回了没回＝这次落了没有。 */
export async function ensureBookPrefsTemplate(ctx: ServerContext, bookDir: string): Promise<boolean> {
    const abs = ctx.handle.absOfBook(`${bookDir}/章节创作偏好.json`);
    if (existsSync(abs)) {
        return false;
    }
    mkdirSync(path.dirname(abs), { recursive: true });
    await atomicWriteLf(abs, renderJson(defaultPrefsFile(ctx), { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('补齐了这本书的偏好档（通用口味模板·只补缺的）', { path: ctx.handle.relOf(abs) });
    return true;
}

/** 补齐这一本书的书级自述件（`<书目录>/项目.json`·：每本书一份·平台只读目标书籍那一份）。
 *  缺时从书目那一行合成（只摆创作侧要读的：身份＋项目描述＋建书时刻）；已有＝不动。
 *  迁移（平台侧管理字段不进书目录）：旧写法落的那一份里还克隆着登记行
 *  （`dataFiles`／`books`／`events`／`flowTemplate`／`backup`）＝瘦身重写（身份与描述照它自己那份留）。
 *  主书（`dir` 是 `.`／空串）不补：根上那一份就是它的登记（往根上写会盖掉宿主那份·那是事故）。
 *  使用时机：建书（书目写完、句柄换读之前）、切书、删书回退、启动给当前书补——四处同一把尺。 */
export async function ensureBookProjectFile(ctx: ServerContext, bookDir: string): Promise<boolean> {
    if (bookDir === '' || bookDir === '.') {
        return false;
    }
    const targetAbs = ctx.handle.absOfBook(`${bookDir}/${bookProjectFileName}`);
    // 书目段现读现写（并入登记件后·句柄里的快照可能旧：建书那一笔刚写过）。
    let books: BooksFile;
    try {
        books = (await readRegistrySection(ctx)).section;
    } catch (error) {
        ctx.logger.warn('登记件的书目段读不出，跳过补齐这本书的自述件', {
            dir: bookDir,
            err: error instanceof Error ? error.message : String(error),
        });
        return false;
    }
    // 书目里的 `dir` 存正斜杠形，句柄的 `bookDir()`（外部书）是 `path.resolve` 后的反斜杠形——同一本两侧都要认（Windows 不分大小写）。
    const want = path.resolve(bookDir).toLowerCase();
    const row = books.books.find((book) => {
        try {
            return path.resolve(book.dir).toLowerCase() === want;
        } catch {
            return false;
        }
    });
    if (row === undefined) {
        ctx.logger.warn('书目登记里没有这一本，跳过补齐它的自述件', { dir: bookDir });
        return false;
    }
    if (existsSync(targetAbs)) {
        let raw: Record<string, unknown> | null = null;
        try {
            raw = JSON.parse(readFileSync(targetAbs, 'utf8')) as Record<string, unknown>;
        } catch {
            // 读不出／不是对象：不合契约的件在 `openBook` 那一头会显性报错，这一处不替它猜。
            return false;
        }
        const modeRaw = raw.creationMode;
        const legacyMode = modeRaw === 'original' || modeRaw === 'derivative';
        if (!bookProjectPlatformKeys.some((key) => key in raw) && !legacyMode) {
            return false;
        }
        // 旧写法那一份：平台侧键全剔（旧模式的英文写法也顺手改中文），身份与描述照它自己那份留（没落的才从书目那一行补）。
        const at = typeof raw.createdAt === 'string' && raw.createdAt !== '' ? raw.createdAt : nowStamp();
        const slim = buildBookProjectFile(row, at);
        for (const key of ['id', 'name', 'meta', 'creationMode', 'benchmarks']) {
            if (key in raw) {
                slim[key] = raw[key];
            }
        }
        slim.creationMode = normalizeCreationMode(slim.creationMode);
        await atomicWriteLf(targetAbs, renderJson(slim, { indent: 2, trailingNewline: true, eol: '\n' }));
        ctx.logger.info('这本书的自述件重写过（平台侧管理字段已删·创作模式改中文·登记只住宿主根的 平台登记.json）', {
            path: ctx.handle.relOf(targetAbs),
        });
        return true;
    }
    const value = buildBookProjectFile(row, nowStamp());
    await atomicWriteLf(targetAbs, renderJson(value, { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('补齐了这本书的书级自述件（只补缺的）', { path: ctx.handle.relOf(targetAbs) });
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
