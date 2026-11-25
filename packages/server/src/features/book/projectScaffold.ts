/** 建书时要补齐的空模板件（只补缺的·已存在一律不动）。
 *  使用时机：`features/book/register.ts` 的建书那一笔在种子件之后调；启动时给当前书也补一次（旧书目录里没有）。
 *  口径（负责人 2026-11-27 定）：资产库**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）；
 *  口径（负责人 2026-11-27 定）：资产库与偏好档都**每本书一份**——脚手架落在这本书自己的目录下（与 世界观／`AGENTS.md` 同一口径）。
 *  形状照契约（`prefsFileSchema`／`factDocSchema`）·与 `scripts/init-project.mts` 的模板件同一份·`updatedAt` 不落（谁写谁负时刻）。
 *  资产模板＝五库通用的 v2 事实档（StoryGraph 形状）：进图准入只有 `已入文/`·模板在 `候选` 不被图读；
 *        平台侧读链（卡面渲染·按条改走 `POST /api/factdoc`）与项目侧（AI 复制去改）都认这一份。
 *  限制：路径从登记来（`handle.dataFileOf('prefs')`·§8.5 不写死）；已有件不覆盖。 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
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

/** 件开头的 `_guide` 键名（键名不是标识符·走计算键·命名闸门只管标识符·与 `planBookCreate` 同一写法）。 */
const guideKey = '_guide';

/** 五库通用的资产模板（v2 事实档形状·`_guide` 把图义务与条目形状都写在件里——AI 只读这一份就会写）。 */
const assetTemplateDoc: Record<string, unknown> = {
    [guideKey]:
        "资产事实档模板（五库一份·兼容全部资产类型·StoryGraph v2 形状·三轴开关＝种类 type＋归属 lib＋区 area）。用法：复制这一份到 资产库/<目标库>/<区>/<实体本名>.json——文件名去扩展＝id＝实体本名（图按 id／name／aliases 认节点·一个实体只建一份·别拿别名当档名）。三轴：type 选种类（角色库＝character／种族库＝race／组织库＝faction／场景库＝location／道具库＝item·mechanism／ruleset 归世界观机制档）；lib／area 是归属自述两字段·要与所在路径一致（清单按 资产库/<库>/<区>/ 认卡·挪错地方就改字段挪文件）；category／tags 是库内细分与标签（清单与检索的筛选轴）。区准入：只有 已入文/ 进图——待入文＝已设计未出场、候选＝外部素材与提案（不得原样进稿）。条目形状：appears 一条＝{chapter:'第3章', scene:'1', how:'onscene|mention|clue'}（在第3章正文在场／被提及／只留线索）；acts 一条＝{chapter:'第3章', from:'本名', to:'另一实体本名', what:'一句话', mode:'solid|dashed|accent'}（谁对谁做了什么·确证强度三档）；cites＝{chapter:'第3章', line:'12-20', beat:'3.1'}（揭示坐标·图按最早一条切事实·没揭示的事实别写 cites）。对账纪律：appears／acts 的章号必须对上正文（图谱会把对不上的边标疑点·不是删边）；visibility 四档：written＝正文已写／author-only＝作者侧／to-reveal＝瞒读者／undecided＝还没定——后三档默认不进图。facts 一条一节·key 带节号：通用骨架＝§定义（它是什么·一句话）／§形态与结构（外观·组成·规模）／§能力与限度（能做什么·上限·机制真相在世界观·这里只写精要与指针）／§关系与持有（与谁什么关系／在谁手上——对方档要有对应行·各写自己视角·不复制描述）／§账面（数量·额度·进出与结存——道具与组织库才用）。各库另加的本档专属：角色库加 §性格 与 §语言腔调（写进 voice）·知情与词汇边界（写进 knowledge）·未知保护区（写进 openQuestions）；场景库加 §动线 与 §规矩（写进 limits）·谁知道这里（knowledge）；道具库加 §来历（facts 或 voice）·谁能认出来（knowledge）；组织库加 §结构与职级·权限边界（limits）·成员知道什么（knowledge）；种族库加 §天生能力与 §凡人通道（limits）·谁认识这族（knowledge）。limits＝不能做／不知道／不许写的边界；「方向已定·细节未落」用 facts 里的 visibility: undecided 标。复制后把三轴与括号里的提示改成实值再落盘。",
    schemaVersion: 1,
    docType: 'fact',
    id: '资产模板',
    type: 'character',
    name: '资产模板',
    lib: '角色库',
    area: '候选',
    category: '模板',
    tags: ['模板'],
    aliases: [],
    firstChapter: '',
    visibility: 'written',
    appears: [],
    acts: [],
    cites: [],
    facts: [
        { key: '§定义', value: '（它是什么·一句话）', visibility: 'undecided', cites: [] },
        { key: '§形态与结构', value: '（外观·组成·规模）', visibility: 'undecided', cites: [] },
        {
            key: '§能力与限度',
            value: '（能做什么·上限在哪·机制真相在世界观·这里只写精要与指针）',
            visibility: 'undecided',
            cites: [],
        },
        {
            key: '§关系与持有',
            value: '（与谁什么关系／在谁手上——对方档要有对应行·各写自己视角·不复制描述）',
            visibility: 'undecided',
            cites: [],
        },
        { key: '§账面', value: '（数量·额度·进出与结存——道具与组织才用这一节）', visibility: 'undecided', cites: [] },
    ],
    openQuestions: ['（本档还没定·别让 AI 填平的问题句）'],
    voice: '（角色＝语言腔调：句式·口头禅·禁语·禁以语言量描述；道具＝来历与质感；组织＝行事口气；场景＝氛围；种族＝可感表现）',
    limits: '（不能做／不知道／不许写的边界：场景规矩·组织权限·种族凡人通道都写在这一段）',
    knowledge:
        '（知情边界与词汇边界：角色知道什么·谁知道这里·谁能认出来·成员知道什么——本拍不得填平项进 openQuestions）',
    sourcePath: '',
    sectionsCovered: [],
    note: '模板件：一份兼容五库·三轴（type／lib／area）改成目标的·图谱不读它（在候选区）·复制去改。',
};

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
    await atomicWriteLf(templateAbs, renderJson(assetTemplateDoc, { indent: 2, trailingNewline: true, eol: '\n' }));
    ctx.logger.info('补齐了这本书的资产库脚手架（五库三区＋通用模板件）', { path: ctx.handle.relOf(templateAbs) });
}
