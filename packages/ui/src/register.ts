/** 面板登记表＝页面功能域的唯一登记处（§十七 1：加一屏只在这里加一行）。
 *  使用时机：`ui.ts` 调 `registerPanels(registry)` 取全部面板。
 *  限制：这里只登记，不做任何业务；面板之间的通信只走切片与事件（兄弟功能域互不 import·`ci:arch` 判红）。 */
import type { PanelRegistry } from '@ui/common/panelSlot';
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
    registry.add(createProsePanel());
    registry.add(createBeatsPanel());
    registry.add(createCheckPanel());
    registry.add(createChapterStatusPanel());
    registry.add(createSkeletonPanel());
    registry.add(createFlowPanel());
    registry.add(createNotesPanel());
    registry.add(createStatePanel());
    registry.add(createSessionsPanel());
    registry.add(createSessReqPanel());
    registry.add(createAssetsPanel());
    registry.add(createLibraryPanel());
    registry.add(createBooksPanel());
    registry.add(createPrefsPanel());
    registry.add(createForeshadowPanel());
    registry.add(createSelfCheckPanel());
}
