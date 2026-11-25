/** 建书时要补齐的**项目级**空模板件（只补缺的·已存在一律不动）。
 *  使用时机：`features/book/register.ts` 的建书那一笔在种子件之后调。
 *  口径（负责人 2026-11-26 报的缺口）：新建一本书后偏好屏与资产屏不能开屏就没东西——
 *        偏好与资产库都是全书共用的一份（项目根·§6.10 分界），缺了就在这一笔补上；
 *        形状照契约（`prefsFileSchema`／`factDocSchema`）·与 `scripts/init-project.mts` 的模板件同一份·`updatedAt` 不落（谁写谁负时刻）。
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

/** 件开头的 `_guide` 键名（键名不是标识符·走计算键·命名闸门只管标识符·与 `planBookCreate` 同一写法）。 */
const guideKey = '_guide';

/** 五库通用的资产模板（v2 事实档形状·`_guide` 把图义务与条目形状都写在件里——AI 只读这一份就会写）。 */
const assetTemplateDoc: Record<string, unknown> = {
    [guideKey]:
        "资产事实档模板（五库通用·StoryGraph v2 形状）。用法：复制这一份到 资产库/<目标库>/<区>/<实体本名>.json——文件名去扩展＝id＝实体本名（图按 id／name／aliases 认节点·一个实体只建一份·别拿别名当档名）。type 按库选：角色库＝character／种族库＝race／组织库＝faction／场景库＝location／道具库＝item（mechanism／ruleset 归世界观机制档）。进图准入只有 已入文/：待入文＝已设计未出场、候选＝外部素材与提案（不得原样进稿）——三区都落盘，但只有已入文的会被图谱读进去。条目形状：appears 一条＝{chapter:'第3章', scene:'1', how:'onscene|mention|clue'}（这个实体在第3章在场／被提及／只留线索）；acts 一条＝{chapter:'第3章', from:'本名', to:'另一实体本名', what:'一句话', mode:'solid|dashed|accent'}（谁对谁做了什么·确证强度三档）；cites＝{chapter:'第3章', line:'12-20', beat:'3.1'}（揭示坐标·图按最早一条切事实·没揭示的事实别写 cites）。对账纪律：appears／acts 的章号必须对上正文（图谱会把对不上的边标疑点·不是删边）；visibility 四档：written＝正文已写／author-only＝作者侧／to-reveal＝瞒读者／undecided＝还没定——后三档默认不进图。facts 一条一节·key 带节号；openQuestions 是未给保护区（写问题句·AI 不得填平）；「方向已定·细节未落」用 facts 里的 visibility: undecided 标；「未给·不许填」走 openQuestions 问题句。voice／limits／knowledge 三段文本按库复用：角色＝腔调／限度／知情与词汇边界；场景＝规矩与氛围／使用限制／谁知道这里；道具＝来历与质感／规则限度／谁能认出来；组织＝结构与规矩／权限边界／成员知道什么；种族＝可感表现／凡人通道／谁认识这族。复制后把括号里的提示改成实值再落盘。",
    schemaVersion: 1,
    docType: 'fact',
    id: '资产模板',
    type: 'character',
    name: '资产模板',
    aliases: [],
    firstChapter: '',
    visibility: 'written',
    appears: [],
    acts: [],
    cites: [],
    facts: [
        { key: '§身份', value: '（这个实体是什么·一句话）', visibility: 'undecided', cites: [] },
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
    voice: '（怎么说：句式·口头禅·禁语——禁以语言量描述腔调）',
    limits: '（不能做／不知道／不许写的边界）',
    knowledge: '（知情边界与词汇边界：知道什么·不知道什么·本拍不得填平项）',
    sourcePath: '',
    sectionsCovered: [],
    note: '模板件：五库通用·图谱不读它（在候选区）·复制去改。',
};

/** 补齐资产库脚手架（五库三区目录＋一份通用模板件·都在位就什么都不做）。 */
export async function ensureAssetScaffold(ctx: ServerContext): Promise<void> {
    const rootAbs = path.join(ctx.handle.rootAbs, '资产库');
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
    ctx.logger.info('建书补齐了资产库脚手架（五库三区＋通用模板件）', { path: ctx.handle.relOf(templateAbs) });
}
