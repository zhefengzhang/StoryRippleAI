/** 技能目录功能域＝`GET /api/skills`：扫平台仓技能模板 `templates/skills/<目录>/SKILL.md` 的 frontmatter，回 `id`／`name`／`description`／`dir`。
 *  插槽＝`register(router, ctx)`：加一个功能域＝新目录写一个 register ＋ `server.ts` 的插槽表加一行（§十七 1）。
 *  分工：frontmatter 的切分在 `frontmatter.ts`（按行认 `key: value`·不猜正则），这里只管扫目录、读件、拼行。
 *  口径（负责人 2026-12 定）：技能模板真源在平台仓 `templates/skills/`·建书时注入每本书目录（`writeBookSkills`）；
 *        这一屏列的就是那份真源（旧「数据仓 `.agents/skills/` 两份分叉」口径作废·平台根旧 `plot-design/` 已删）。
 *        模板根按登记里 `flowTemplate` 那一行的目录解（§8.5：路径从登记来·不写死）。
 *  限制：只读——数据仓一个字节都不写；目录不存在或读不到＝回 `{ ok: true, rows: [] }` 并在日志留一行（不许 500、不许静默）；
 *        只取 frontmatter 的 `name`／`description`，正文不读；`name` 缺失退回目录名，读不出的那一条跳过、不影响其他条目。 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { SkillsSlice, SkillRowView } from '@contracts';
import type { ServerContext } from '@server/context';
import type { Router } from '@server/http/router';
import { frontmatterOf } from './frontmatter';

/** 技能目录名（在登记里 `flowTemplate` 那一行所在的目录下·现部署＝平台仓 `templates/skills`）。 */
const skillsDirName = 'skills';

/** 每份技能件的文件名（目录里只看这一份）。 */
const skillFileName = 'SKILL.md';

/** 技能模板根（绝对）：登记里流程模板件的目录＋`skills`（发布包里这一对住在包内·数据家之外）。 */
function skillsRootOf(ctx: ServerContext): string {
    return path.join(path.dirname(ctx.handle.absOfRegistered(ctx.handle.file.flowTemplate)), skillsDirName);
}

/** 一条技能行：读不出这一份＝null（不影响其他条目）。 */
function skillRowOf(ctx: ServerContext, dirName: string): SkillRowView | null {
    try {
        const text = readFileSync(path.join(skillsRootOf(ctx), dirName, skillFileName), 'utf8');
        const fields = frontmatterOf(text);
        const name = (fields['name'] ?? '').trim();
        return {
            id: dirName,
            name: name === '' ? dirName : name,
            description: fields['description'] ?? '',
            dir: `${skillsDirName}/${dirName}`,
        };
    } catch (error) {
        ctx.logger.warn('技能件读不出·跳过这一条', {
            path: `${skillsDirName}/${dirName}/${skillFileName}`,
            error: error instanceof Error ? error.message : String(error),
        });
        return null;
    }
}

/** 技能目录切片（目录不在位＝空表·日志留一行现场证据；`name` 缺失退回目录名）。 */
export function skillsSlice(ctx: ServerContext): SkillsSlice {
    let names: string[];
    try {
        names = readdirSync(skillsRootOf(ctx), { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort();
    } catch (error) {
        // 目录不存在或读不到：空表＋一行留痕（页面选择器空着，不是故障页）。
        ctx.logger.warn('技能目录读不到·回空表', {
            dir: skillsRootOf(ctx),
            error: error instanceof Error ? error.message : String(error),
        });
        return { ok: true, rows: [] };
    }
    const rows: SkillRowView[] = [];
    for (const dirName of names) {
        const row = skillRowOf(ctx, dirName);
        if (row !== null) {
            rows.push(row);
        }
    }
    ctx.logger.info('技能目录已扫', { dir: skillsRootOf(ctx), rows: rows.length });
    return { ok: true, rows };
}

export function register(router: Router, ctx: ServerContext): void {
    router.get('GET /api/skills', () => skillsSlice(ctx));
}
