/** 资产事实档的「类型→词条」真源表（负责人 2026-11-27 定：卡面按类型切词条·通用节共用；一份模板兼容全部类型的老口径作废）。
 *  使用时机：三张结构化格的行形状（`factRelationSchema`／`factLedgerSchema`／`factPathSchema`）在这里定，`factDocSchema` 引过去；
 *            页面按 `factSectionPlans[type]` 摆节（缺的显示「补这一节」），建书／建卡的预置件按它落节；
 *            给 AI 的指引（模板件 `_guide` 与各书 `AGENTS.md` 里那段「本库专属」）从同一份生成；
 *            `audit:data` 按它查「缺该类型的专属节」与「关系对方有没有档」。
 *  限制：只定形状与清单，不写渲染，也不写读链——四处都引这一份，别处不得再抄一张（两处真相就是从这里长出来的）。
 *        `kind`（关系形态）用受控词提示但不做 enum：创作侧的词会长，硬 enum 会把老档判死；对账走提示与告警。
 *        数量一律走字符串（§5 第 7 条：禁浮点·跨语言指纹会分叉）。加字段一律带默认值·不升版。 */
import { z } from 'zod';
import type { AssetLib } from './assetFile';

/** 实体种类（图节点的 `type`）。`ruleset`＝世界观这类规则层：有 facts、不建实体节点。
 *  定在这一份里：下面的词条表按它展开，`storyGraph.ts` 反过来引这里（不成环）。 */
export const factTypes = ['character', 'race', 'faction', 'location', 'item', 'mechanism', 'ruleset'] as const;
export type FactType = (typeof factTypes)[number];

/** 一条静态关系＝旧五库每库都有的「人物关系／成员／持有／关联」这一轴。`to` 写对方实体本名（图按它认节点）。 */
export const factRelationSchema = z.object({
    to: z.string().min(1),
    /** 关系形态（上下级／亲属／债务／同盟／隶属／成员／持有／位于…）：自由文本·受控词见 `factSectionPlans[].relationKinds`。 */
    kind: z.string().default(''),
    /** 约束与本档视角（谁能命令谁·谁欠谁·怎么确立与变化）——各写自己这一边，不复制对方档的描述。 */
    note: z.string().default(''),
});
export type FactRelation = z.infer<typeof factRelationSchema>;

/** 一行账面＝旧五库道具库／组织库的「消耗账面·经济」这一轴（现在界面那一页签只吃文本·落这张表才算有读口）。 */
export const factLedgerSchema = z.object({
    /** 什么东西（钱·符纸·名额·库存·编制）。 */
    item: z.string().min(1),
    /** 现有量。 */
    qty: z.string().default(''),
    /** 额度／编制／上限。 */
    quota: z.string().default(''),
    /** 进出（`+12 / -3` 这样写·不写数字类型）。 */
    inOut: z.string().default(''),
    /** 结存（对账用：与正文里出现过的数量比·对不上只报疑点不删）。 */
    balance: z.string().default(''),
    /** 这一行算到第几章为止。 */
    chapter: z.string().default(''),
    note: z.string().default(''),
});
export type FactLedger = z.infer<typeof factLedgerSchema>;

/** 一条动线＝场景库的「动线」这一轴（从哪到哪·走哪条·有什么门槛）。 */
export const factPathSchema = z.object({
    from: z.string().default(''),
    to: z.string().min(1),
    /** 经由／门／通道（`侧门`／`传送阵`／`两界夹缝`）。 */
    via: z.string().default(''),
    note: z.string().default(''),
});
export type FactPath = z.infer<typeof factPathSchema>;

/** 一节（`facts` 里一条）的清单项：`key` 是受控节名（带 `§`），`hint` 是给写手与 AI 的一句话，`required` ＝缺了要报。 */
export interface FactSectionSpec {
    key: string;
    hint: string;
    required?: boolean;
}

/** 一个类型要用到的结构化格（不是 `facts` 的那些节·是契约里的字段名）。 */
export type FactFieldKey = 'voice' | 'limits' | 'knowledge' | 'openQuestions' | 'relations' | 'ledger' | 'paths';

/** 一份类型计划：通用节＋该类型专属节＋该类型要用的格＋关系受控词＋所属库（切类型＝换库·三轴由它推出）。 */
export interface FactTypePlan {
    /** 这个种类落在五库的哪一库（机制档与世界观不在五库里＝空串）。 */
    lib: AssetLib | '';
    /** 该类型的节清单（通用节在前·专属节在后·顺序就是卡面上的顺序）。 */
    sections: readonly FactSectionSpec[];
    /** 该类型要显示的结构化格（不列出来的格在卡上不摆·免得摆一堆空框）。 */
    fields: readonly FactFieldKey[];
    /** 关系形态的受控词提示（给页面的选择器与给 AI 的指引·不做硬 enum）。 */
    relationKinds: readonly string[];
}

/** 五库共用的节（这几节换谁都不变·就是「相同词条继续用」那一半）。 */
const commonSections: readonly FactSectionSpec[] = [
    { key: '§定义', hint: '它是什么·一句话', required: true },
    { key: '§形态与结构', hint: '外观·组成·规模' },
    { key: '§来历', hint: '从哪来·怎么来的（外部素材改造的要写来源）' },
    { key: '§机制精要', hint: '机制真相在世界观·这里只写精要与指针' },
];

/** 种类 → 库（建卡与切类型按这一处推三轴，别在界面或脚本里再拼一份）。 */
export const factTypeLib: Record<FactType, AssetLib | ''> = {
    character: '角色库',
    race: '种族库',
    faction: '组织库',
    location: '场景库',
    item: '道具库',
    mechanism: '',
    ruleset: '',
};

export const factSectionPlans: Record<FactType, FactTypePlan> = {
    character: {
        lib: '角色库',
        sections: [
            ...commonSections,
            { key: '§性格', hint: '脾气·情绪·权力感·思想底色', required: true },
            { key: '§动作习惯', hint: '惯常怎么做（写正文时照这个演）' },
            {
                key: '§能力与手段',
                hint: '她会什么：招式／法术／器物／技能／天赋（族层与组织的口径只写指针）',
                required: true,
            },
            { key: '§人物弧光', hint: '他从哪儿到哪儿（有则记）' },
            { key: '§历程', hint: '成长·情感·权力·心智的关键节点' },
        ],
        fields: ['voice', 'knowledge', 'openQuestions', 'relations'],
        relationKinds: ['上下级', '亲属', '债务', '同盟', '敌对', '雇佣', '同门', '归属', '持有'],
    },
    race: {
        lib: '种族库',
        sections: [
            ...commonSections,
            { key: '§起源与设定', hint: '这族从哪来·是什么·社会形态（精要·指针世界观）', required: true },
            { key: '§天生能力', hint: '族层能力：可感表现｜感知规则', required: true },
            { key: '§凡人通道', hint: '凡人角色每一条「感知」先核此处', required: true },
            { key: '§功法与传承', hint: '名称与招式·获得与传承·条件与代价·进阶与瓶颈' },
        ],
        fields: ['limits', 'knowledge', 'relations'],
        relationKinds: ['血统', '归属', '敌对', '统治'],
    },
    faction: {
        lib: '组织库',
        sections: [
            ...commonSections,
            { key: '§起源与职能', hint: '从哪来·守什么·为什么存在', required: true },
            { key: '§结构与职级', hint: '编制·权力结构·部门·称谓', required: true },
            { key: '§成员能力特点', hint: '被赋予／共有的能力与约束（含正文口径）' },
            { key: '§流程与规矩', hint: '日常运转·处置分级·纪律' },
            { key: '§文化', hint: '称谓·代号·仪式·理念' },
            { key: '§经济', hint: '资源与来源·获取门槛·代价与稀缺·社会面' },
        ],
        fields: ['limits', 'knowledge', 'relations', 'ledger'],
        relationKinds: ['成员', '任职', '隶属', '管辖', '敌对', '合作'],
    },
    location: {
        lib: '场景库',
        sections: [
            ...commonSections,
            { key: '§形态', hint: '这个地方长什么样（含规模与方位）', required: true },
            { key: '§感官锚点', hint: '看得见的／听得见的／闻得见的（落笔时抓这几样）' },
            { key: '§规矩', hint: '这里的规矩·作息与时段（写进 `limits`）', required: true },
            { key: '§变化轨', hint: '空间因角色行为而变：哪一章·谁·把它变成什么样' },
        ],
        fields: ['voice', 'limits', 'knowledge', 'paths', 'relations'],
        relationKinds: ['位于', '归属', '通往', '管辖'],
    },
    item: {
        lib: '道具库',
        sections: [
            ...commonSections,
            { key: '§功能', hint: '这件东西做什么用', required: true },
            { key: '§使用口径', hint: '怎么用·消耗什么·代价（写进 `limits`）', required: true },
            { key: '§生命周期轨', hint: '来源·获得·使用·升级·损坏·修复（由正文回写）' },
            { key: '§账面', hint: '数量·额度·进出·结存（写进 `ledger` 一行一条）', required: true },
        ],
        fields: ['voice', 'limits', 'knowledge', 'relations', 'ledger'],
        relationKinds: ['持有', '归属', '存放', '复制自'],
    },
    mechanism: {
        lib: '',
        sections: commonSections,
        fields: ['limits'],
        relationKinds: ['归属', '依赖'],
    },
    ruleset: {
        lib: '',
        /** 世界观（规则层）按节号走（`§2`／`§4.1-3`），不用这套受控节名。 */
        sections: [],
        fields: [],
        relationKinds: [],
    },
};

/** 这一类的节清单（找不到＝回一份只含通用节的表·调用方不必判空）。 */
export function sectionsFor(type: FactType): FactTypePlan {
    return factSectionPlans[type] ?? { lib: '', sections: commonSections, fields: [], relationKinds: [] };
}

/** 这一类缺了要报的必填节（闸门与「补这一节」都读这一份）。 */
export function requiredSectionKeys(type: FactType): string[] {
    return sectionsFor(type)
        .sections.filter((spec) => spec.required === true)
        .map((spec) => spec.key);
}

/** 五库能对上的那几种（`mechanism`／`ruleset` 不在五库三区里·没有落处）。 */
const libFactTypes = factTypes.filter((type) => factTypeLib[type] !== '');

/** 结构化格的中文话（给写手与 AI 的指引用·卡面上的格标题在 `ui/common/docViewGrids.ts`）。 */
export const factFieldLabels: Record<FactFieldKey, string> = {
    voice: '说话腔调',
    limits: '边界（不能做／不知道／不许写）',
    knowledge: '知情与词汇边界',
    openQuestions: '未知保护区',
    relations: '关系',
    ledger: '账面',
    paths: '动线',
};

/** 五库共用的节（通用模板件预置的就是这几节·按类预置走 `sectionsFor`）。 */
export function commonSectionSpecs(): FactSectionSpec[] {
    return commonSections.map((spec) => ({ ...spec }));
}

/** 一条节怎么写：`§名＝这一节写什么〔必填〕`。 */
function guideSection(spec: FactSectionSpec): string {
    return `${spec.key}＝${spec.hint}${spec.required === true ? '〔必填〕' : ''}`;
}

/** 这一类要填的格（关系那一格带上受控词与「对方先建档」那道拦）。 */
function guideFields(plan: FactTypePlan): string {
    const parts = plan.fields.map((field) =>
        field === 'relations' && plan.relationKinds.length > 0
            ? `${factFieldLabels.relations}（形态用这些词：${plan.relationKinds.join('／')}·对方得先在本书资产库里有一张卡）`
            : factFieldLabels[field]
    );
    return parts.length === 0 ? '' : `这一类还要填：${parts.join('／')}。`;
}

/** 这一类的指引：专属节＋要填的格（通用节不在内·由 `factGuideText` 单列一段）。 */
export function factGuideOf(type: FactType): string {
    const plan = sectionsFor(type);
    const common = new Set(commonSections.map((spec) => spec.key));
    const own = plan.sections.filter((spec) => !common.has(spec.key)).map(guideSection);
    const name = plan.lib === '' ? type : plan.lib;
    return `${name}（${type}）：${own.length === 0 ? '只有通用节' : own.join('／')}。${guideFields(plan)}`;
}

/** 三轴那一行（种类↔库从 `factTypeLib` 生成·别处不得再列一遍）。 */
function guideAxes(): string {
    const pairs = libFactTypes.map((type) => `${factTypeLib[type]}＝${type}`).join('／');
    return `三轴：type 选种类（${pairs}·mechanism／ruleset 归世界观与机制档·不在五库三区里）；lib／area 是归属自述两字段·要与所在路径一致（清单按 资产库/<库>/<区>/ 认卡·挪错地方就是写错字段·闸门对账会报）；category／tags 是库内细分与标签（清单与检索的筛选轴）。`;
}

/** 指引里与类型无关的那几段（用法／区准入／条目形状／对账纪律／边界与未定）——只这一处。 */
const guideIntro = '资产事实档模板（一份兼容全部资产类型·StoryGraph v2 形状·三轴开关＝种类 type＋归属 lib＋区 area）。';
const guideUsage =
    '用法：复制这一份到 资产库/<目标库>/<区>/<实体本名>.json——文件名去扩展＝id＝实体本名（图按 id／name／aliases 认节点·一个实体只建一份·别拿别名当档名）；复制之后把三轴与括号里的提示改成实值再落盘。';
const guideAdmission = '区准入：只有 已入文/ 进图——待入文＝已设计未出场、候选＝外部素材与提案（不得原样进稿）。';
const guideEntries =
    "条目形状：appears 一条＝{chapter:'第3章', scene:'1', how:'onscene|mention|clue'}（在第3章正文在场／被提及／只留线索）；acts 一条＝{chapter:'第3章', from:'本名', to:'另一实体本名', what:'一句话', mode:'solid|dashed|accent'}（谁对谁做了什么·确证强度三档）；cites＝{chapter:'第3章', line:'12-20', beat:'3.1'}（揭示坐标·图按最早一条切事实·没揭示的事实别写 cites）。";
const guideReconcile =
    '对账纪律：appears／acts 的章号必须对上正文（图谱会把对不上的边标疑点·不是删边）；visibility 四档：written＝正文已写／author-only＝作者侧／to-reveal＝瞒读者／undecided＝还没定——后三档默认不进图。';
const guideTail =
    '「方向已定·细节未落」用 facts 里的 visibility: undecided 标；未定的问题句进 openQuestions·别让 AI 填平。';
const guideDiscipline =
    '写内容的四条硬规矩：① 没给的不许编——值没定就留空、问题句进 openQuestions（不许拿推断值填平）；② 机制真相在世界观·档里只写精要＋指针·不复制机制全文；③ 章级流水不进档（谁在哪一章说了什么、某场景这一章被用过一次·只进正文与剧情件）；④ 一份档只装这一类的字段（切类型＝换库并按新类补节、删掉不属于新类的节·旧内容从归档那份拿回）。';
const guideEdits =
    '改与删都在平台上做：改一条走卡面那一行的「改」（按条改·带现值指纹·写前先备份）·不要整份重写文件（会盖掉别人刚写的）；删一张卡走卡面或行上的 🗑（统一删除口·原件归档进备份目录下的 删除/·可撤销·已入文区照删·章件里还指着这张名会拦住）；这份模板件删了会在建书与启动时补回·要改形状改平台那张真源表·不要在盘上改这一份。';
const guideCheck =
    '落完自查两条：平台仓跑 npm run audit:data -- --project <小说项目根>·看「不符 0 份·口径不符 0 条」（份数会随并行改动波动·只看不符数）；平台上打开资产屏找到这张卡·节按这一类摆出来、缺的节显「还没写」、三张格有该有行、控制台零报错。';

/** 给 AI 与写手的资产建档教程＝怎么写一份资产 json（模板件的 `_guide` 从这一份生成·负责人 2026-11-28 定：这一份就是教程真源·不设专门的建档技能）。
 *  不带 `type`＝通用节加五类全列（一份兼容五库的模板件用）；带 `type`＝只列这一类（按类一份时用）。
 *  限制：只写创作侧的话（不上屏·§5 第 14 条）；词条清单从 `factSectionPlans` 现取·这里不列第二份节清单。 */
export function factGuideText(type?: FactType): string {
    const sections =
        type === undefined
            ? `词条（节名带 §·等号后是这一节写什么·〔必填〕＝缺了闸门要报）：通用节＝${commonSections
                  .map(guideSection)
                  .join(
                      '／'
                  )}——这几节哪一类都有·通用模板件就预置这几节。各类型的专属节与要填的格（建卡与切类型按这一类预置）：${libFactTypes
                  .map(factGuideOf)
                  .join('')}`
            : `这一类的词条（节名带 §·等号后是这一节写什么·〔必填〕＝缺了闸门要报）：${factGuideOf(type)}`;
    return [
        guideIntro,
        guideUsage,
        guideAxes(),
        guideAdmission,
        guideEntries,
        guideReconcile,
        sections,
        guideDiscipline,
        guideTail,
        guideEdits,
        guideCheck,
    ].join('');
}

/** 件开头的 `_guide` 键名（键名不是标识符·走计算键·命名闸门只管标识符·与 `planBookCreate` 同一写法）。 */
const guideKey = '_guide';

/** 资产库那份通用模板件（建书那条链与 `scripts/init-project.mts` 共用这一份·两边不再各抄一遍）：
 *  `_guide` 与预置节都由上面这张真源表生成——表改了指引跟着改·不会再说两套话。
 *  限制：三轴写死在 角色库／候选（复制去改）·图谱不读它（在候选区）；要不要改成按类一份见台账 §4〔待拍板〕。 */
export function factTemplateDoc(): Record<string, unknown> {
    return {
        [guideKey]: factGuideText(),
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
        facts: commonSections.map((spec) => ({
            key: spec.key,
            value: `（${spec.hint}）`,
            visibility: 'undecided',
            cites: [],
        })),
        relations: [],
        ledger: [],
        paths: [],
        openQuestions: ['（这一档还没定·别让 AI 填平的问题句）'],
        voice: '（角色＝语言腔调：句式·口头禅·禁语·禁以语言量描述；道具＝来历与质感；组织＝行事口气；场景＝氛围；种族＝可感表现）',
        limits: '（不能做／不知道／不许写的边界：场景规矩·组织权限·种族凡人通道都写在这一段）',
        knowledge:
            '（知情边界与词汇边界：角色知道什么·谁知道这里·谁能认出来·成员知道什么——本拍不得填平项进 openQuestions）',
        sourcePath: '',
        sectionsCovered: [],
        note: '模板件：一份兼容五库·三轴（type／lib／area）改成目标的·图谱不读它（在候选区）·复制去改。',
    };
}
