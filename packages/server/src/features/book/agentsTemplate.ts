/** 建书注入的书侧模板（负责人 2026-12 定：模板真源都在平台仓 `templates/` 下、版本化维护）：
 *  - `templates/AGENTS.md` → `<书目录>/AGENTS.md`（`{书名}` 占位换真书名）；
 *  - `templates/创作产物契约.md`／`templates/故事图谱使用方法.md` → 原样落 `<书目录>/`（字段契约与图谱用法·建书注入）；
 *  - `templates/skills/<技能>/SKILL.md` → `<书目录>/.agents/skills/<技能>/SKILL.md`（技能模板）。
 *  图谱命令（`<书目录>/tools/`）不归这一份：它拷的是出码产物、按内容覆盖而不是只补缺，见 `features/book/cliTool.ts`。
 *  使用时机：`features/book/register.ts` 的 `writeBook` 落完种子件后依次调 `writeBookAgentsMd`、`writeBookSkills`、`writeBookDocs`。
 *  口径：三份都**只补缺不覆盖**（旧书自己改过的那份是创作侧的资产·建书不动）。
 *  限制：写法走 `atomicWriteLf`＋原文（不是 `renderJson`——那是 JSON 的尺）；这些件不进 `planBookCreate` 的 seeds
 *        （那族只落 JSON·且那件已近行数软上限）；模板文件不在位＝显性记一行日志再跳（不静默·§11.5）。 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { atomicWriteLf } from '@runtime';
import type { ServerContext } from '@server/context';

/** 模板里的书名占位（建书时换成真书名）。 */
const titleToken = '{书名}';

/** 平台仓内的模板名（相对登记里 `flowTemplate` 那一行所在的目录）与书侧落点名。
 *  口径（§8.5：路径从登记来·不写死）：模板根＝登记里流程模板件的目录（现部署＝平台仓 `templates/`·
 *  `--project` 指到别的根也照同一份模板注入）。 */
const agentsTemplateName = 'AGENTS.md';
const docTemplateNames = ['创作产物契约.md', '故事图谱使用方法.md'] as const;
const skillsTemplateName = 'skills';
const skillsIntoBookRel = '.agents/skills';

/** 模板根（登记里 `flowTemplate` 的目录·绝对·发布包里就在包内·数据家之外）。 */
function templatesRootOf(ctx: ServerContext): string {
    return path.dirname(ctx.handle.absOfRegistered(ctx.handle.file.flowTemplate));
}

/** 读平台仓里的模板原文（不在位或读不出＝回 null 并留日志·由调用侧决定跳过）。 */
function readTemplate(ctx: ServerContext, rel: string): string | null {
    try {
        return readFileSync(path.join(templatesRootOf(ctx), rel), 'utf8');
    } catch (error) {
        ctx.logger.warn('书侧模板文件读不出·这一份不注入', {
            path: rel,
            error: error instanceof Error ? error.message : String(error),
        });
        return null;
    }
}

/** 落 `<书目录>/AGENTS.md`：建书那一笔在种子件之后调；已有就不覆盖（旧书的锚点是 AI 写过的）。 */
export async function writeBookAgentsMd(ctx: ServerContext, bookDir: string, title: string): Promise<void> {
    const targetAbs = ctx.handle.absOfBook(`${bookDir}/AGENTS.md`);
    if (existsSync(targetAbs)) {
        ctx.logger.info('这本书已有 AGENTS.md，建书不覆盖', { path: ctx.handle.relOf(targetAbs) });
        return;
    }
    const template = readTemplate(ctx, agentsTemplateName);
    if (template === null) {
        return;
    }
    mkdirSync(path.dirname(targetAbs), { recursive: true });
    await atomicWriteLf(targetAbs, template.split(titleToken).join(title));
}

/** 落书侧文档模板（创作产物契约／故事图谱使用方法）：原样复制·已有不覆盖·只补缺。 */
export async function writeBookDocs(ctx: ServerContext, bookDir: string): Promise<void> {
    for (const name of docTemplateNames) {
        const targetAbs = ctx.handle.absOfBook(`${bookDir}/${name}`);
        if (existsSync(targetAbs)) {
            continue;
        }
        const text = readTemplate(ctx, name);
        if (text === null) {
            continue;
        }
        mkdirSync(path.dirname(targetAbs), { recursive: true });
        await atomicWriteLf(targetAbs, text);
    }
    ctx.logger.info('建书注入书侧文档模板（只补缺）', { dir: bookDir, total: docTemplateNames.length });
}

/** 注入技能模板（负责人 2026-12 定：`templates/skills/` 是平台仓真源·建书时把每一本技能
 *  复制成 `<书目录>/.agents/skills/<技能>/SKILL.md`·已有不覆盖·只补缺）。
 *  模板目录不在位＝不注入并显性记一行（不静默·§11.5）。 */
export async function writeBookSkills(ctx: ServerContext, bookDir: string): Promise<void> {
    const srcRoot = path.join(templatesRootOf(ctx), skillsTemplateName);
    const dstRoot = ctx.handle.absOfBook(`${bookDir}/${skillsIntoBookRel}`);
    let names: string[];
    try {
        names = readdirSync(srcRoot, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort();
    } catch (error) {
        ctx.logger.warn('技能模板目录不在位·建书不注入技能', {
            dir: path.join(templatesRootOf(ctx), skillsTemplateName),
            error: error instanceof Error ? error.message : String(error),
        });
        return;
    }
    let injected = 0;
    for (const name of names) {
        const src = path.join(srcRoot, name, 'SKILL.md');
        const dst = path.join(dstRoot, name, 'SKILL.md');
        if (existsSync(dst)) {
            continue;
        }
        try {
            const text = readFileSync(src, 'utf8');
            mkdirSync(path.dirname(dst), { recursive: true });
            await atomicWriteLf(dst, text);
            injected += 1;
        } catch (error) {
            ctx.logger.warn('这一本技能模板读不出·跳过', {
                path: `${skillsTemplateName}/${name}/SKILL.md`,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }
    ctx.logger.info('建书注入技能模板', { dir: `${bookDir}/${skillsIntoBookRel}`, injected, total: names.length });
}
