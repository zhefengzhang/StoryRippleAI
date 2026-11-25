/** 面板登记表＝页面功能域的唯一登记处（§十七 1：加一屏只在这里加一行）。
 *  使用时机：`ui.ts` 调 `registerPanels(registry)` 取全部面板，顶栏导航也由这张表生成。
 *  限制：这里只登记（含顶栏归属组、一句说明、要不要列在顶栏），不做任何业务；
 *        面板之间的通信只走切片与事件（兄弟功能域互不 import·`ci:arch` 判红）。
 *  顶栏口径（像素级对齐·负责人 m09720）：只列旧平台有的入口——工作台、阅读、创作事实▾（世界观／规则库／标准库／
 *  资产／伏笔／偏好）。旧平台没有的屏（验收台账／章况／状态／自检／骨架屏·还有书目与会话请求）按负责人 m11051
 *  只删界面——切片与端点保留：建书在顶栏书胶囊的「新建作品」卡片里（`common/newBookCard.ts`），
 *  建章／请落候选这类请求走会话请求队列（`common/sessReqQueue.ts`）；
 *  批注屏已上位到顶栏创作组（负责人 2026-11-26：AI 会话窗口只做对话）；会话屏仍待与旧子页面同批收（旧平台收在右侧常驻栏里）。
 *  九步流程窗按负责人 m12450 并进工作台第一面（页签序：创作流程｜骨架｜剧情｜正文）·不再单列一屏。 */
import type { PanelRegistry } from '@ui/common/panelSlot';
import { hideFromNav, place } from '@ui/common/panelSlot';
import { createDeskPanel } from '@ui/desk/deskPanel';
import { createReadPanel } from '@ui/read/readPanel';
import { createBeatsPanel } from '@ui/plot/beatsPanel';
import { createProsePanel } from '@ui/body/prosePanel';
import { createAssetsPanel } from '@ui/assets/assetsPanel';
import { createPrefsPanel } from '@ui/prefs/prefsPanel';
import { createForeshadowPanel } from '@ui/foreshadow/foreshadowPanel';
import { createNotesPanel } from '@ui/notes/notesPanel';
import { createSessionsPanel } from '@ui/sessions/sessionsPanel';
import { createLibraryPanel } from '@ui/library/libraryPanel';
import { createGraphPanel } from '@ui/graph/graphPanel';

export function registerPanels(registry: PanelRegistry): void {
    // 登记顺序＝顶栏各组里的出现顺序（组序＝创作→创作事实→事务·由 `shell/topBar.ts` 的组表定）。
    registry.add(place(createDeskPanel(), 'create', '四面一处切换（创作流程｜骨架｜剧情｜正文）·审查主屏'));
    registry.add(place(createReadPanel(), 'create', '只读正文·划词写批注·阅读排版可调'));
    // 批注屏上位（负责人 2026-11-26：AI 会话窗口只做对话·批注看这一屏·顶栏分组口径待定分隔）。
    registry.add(place(createNotesPanel(), 'create', '批注与方案往来（划选写批注·翻状态·回方案）'));
    // 三面已收进工作台页签：顶栏不再单列（深链 `?w=prose` 这类照旧能进）。
    registry.add(hideFromNav(place(createProsePanel(), 'create', '纸面读正文·划选起批注·逐段判定')));
    registry.add(hideFromNav(place(createBeatsPanel(), 'create', '逐拍规格与台本·按批分组')));
    // 旧平台「创作事实」里是三个入口·共用文库这一份实现（id 照旧写法 world／rules／standards）。
    registry.add(
        place(
            createLibraryPanel({ id: 'world', title: '世界观', kinds: ['worldview'] }),
            'facts',
            '世界观设定·机制公理层'
        )
    );
    registry.add(
        place(
            createLibraryPanel({ id: 'rules', title: '规则库', kinds: ['rules', 'ruleIndex'] }),
            'facts',
            '四份规则本体与规则索引'
        )
    );
    registry.add(
        place(createLibraryPanel({ id: 'standards', title: '标准库', kinds: ['standard'] }), 'facts', '类型标准条目')
    );
    registry.add(place(createAssetsPanel(), 'facts', '角色·种族·组织·场景·道具五库'));
    registry.add(place(createGraphPanel(), 'facts', '故事图谱：链路查询与实体邻域'));
    registry.add(place(createForeshadowPanel(), 'facts', '伏笔账·埋设与回收'));
    registry.add(place(createPrefsPanel(), 'facts', '负责人口味与判定'));
    registry.add(hideFromNav(place(createSessionsPanel(), 'affairs', '会话分区与绑定（旧平台收在右侧栏）')));
}
