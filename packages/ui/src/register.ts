/** 面板登记表＝页面功能域的唯一登记处（§十七 1：加一屏只在这里加一行）。
 *  使用时机：`ui.ts` 调 `registerPanels(registry)` 取全部面板，顶栏导航也由这张表生成。
 *  限制：这里只登记（含顶栏归属组、一句说明、要不要列在顶栏），不做任何业务；
 *        面板之间的通信只走切片与事件（兄弟功能域互不 import·`ci:arch` 判红）。
 *  顶栏口径（像素级对齐·负责人 m09720）：只列旧平台有的入口——工作台、阅读、创作事实▾（世界观／规则库／标准库／
 *  资产／伏笔／偏好）、创作流程。旧平台没有的屏（验收台账／章况／批注／状态／会话／会话请求／书目／自检）标
 *  `hideFromNav`：深链 `?w=…` 照旧可达（批注与会话下一批按旧平台收进右侧常驻栏）。 */
import type { PanelRegistry } from '@ui/common/panelSlot';
import { hideFromNav, place } from '@ui/common/panelSlot';
import { createDeskPanel } from '@ui/desk/deskPanel';
import { createReadPanel } from '@ui/read/readPanel';
import { createBeatsPanel } from '@ui/plot/beatsPanel';
import { createCheckPanel } from '@ui/review/checkPanel';
import { createChapterStatusPanel } from '@ui/overview/chapterStatusPanel';
import { createSkeletonPanel } from '@ui/design/skeletonPanel';
import { createFlowPanel } from '@ui/flow/flowPanel';
import { createProsePanel } from '@ui/body/prosePanel';
import { createAssetsPanel } from '@ui/assets/assetsPanel';
import { createBooksPanel } from '@ui/books/booksPanel';
import { createPrefsPanel } from '@ui/prefs/prefsPanel';
import { createForeshadowPanel } from '@ui/foreshadow/foreshadowPanel';
import { createSelfCheckPanel } from '@ui/desk/selfCheckPanel';
import { createStatePanel } from '@ui/state/statePanel';
import { createNotesPanel } from '@ui/notes/notesPanel';
import { createSessionsPanel } from '@ui/sessions/sessionsPanel';
import { createSessReqPanel } from '@ui/sessreq/sessReqPanel';
import { createLibraryPanel } from '@ui/library/libraryPanel';

export function registerPanels(registry: PanelRegistry): void {
    // 登记顺序＝顶栏各组里的出现顺序（组序＝创作→创作事实→事务·由 `shell/topBar.ts` 的组表定）。
    registry.add(place(createDeskPanel(), 'create', '逐拍卡带与逐段列表·三面一处切换（旧平台的工作台）'));
    registry.add(place(createReadPanel(), 'create', '只读正文·划词写批注·阅读排版可调'));
    // 三面已收进工作台页签：顶栏不再单列（深链 `?w=prose` 这类照旧能进）。
    registry.add(hideFromNav(place(createProsePanel(), 'create', '纸面读正文·划选起批注·逐段判定')));
    registry.add(hideFromNav(place(createBeatsPanel(), 'create', '逐拍规格与台本·按批分组')));
    registry.add(hideFromNav(place(createSkeletonPanel(), 'create', '选型与候选（选型只由负责人判）')));
    registry.add(hideFromNav(place(createCheckPanel(), 'affairs', '本章段与拍的验收生效态一眼看完')));
    registry.add(hideFromNav(place(createChapterStatusPanel(), 'affairs', '逐章读数汇总（派生·不存第二份）')));
    registry.add(hideFromNav(place(createNotesPanel(), 'affairs', '批注与方案往来（旧平台收在右侧栏）')));
    registry.add(hideFromNav(place(createStatePanel(), 'affairs', '断点令牌·未闭合·审查与验收')));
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
    registry.add(place(createForeshadowPanel(), 'facts', '伏笔账·埋设与回收'));
    registry.add(place(createPrefsPanel(), 'facts', '负责人口味与判定'));
    registry.add(place(createFlowPanel(), 'affairs', '九步流程与事务欠账'));
    registry.add(hideFromNav(place(createSessionsPanel(), 'affairs', '会话分区与绑定（旧平台收在右侧栏）')));
    registry.add(hideFromNav(place(createSessReqPanel(), 'affairs', '交给会话的请求队列')));
    registry.add(hideFromNav(place(createBooksPanel(), 'affairs', '书目登记与建书（旧平台是顶栏那颗书胶囊）')));
    registry.add(hideFromNav(place(createSelfCheckPanel(), 'affairs', '契约表·数据件登记·运行读数（开发侧屏）')));
}
