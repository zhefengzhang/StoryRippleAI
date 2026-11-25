/** 切片名 → 读数形状（判 1 的另一半）：面板只说「我要哪一片」，取数端点由契约行给、要不要带 `chapter` 由那一行的 `scope` 给、
 *  形状由这张表给——三样都不在面板里写。
 *  使用时机：`ui/common/store.ts` 的 `loadAs` 用它推返回类型（切片没在这里点到形状＝面板处编译期红）。
 *  限制：只登记「有取数端点的切片」；类型全部来自各数据件的投影 schema（`schemas/投影-*.json` 是同一批形状的另一面）。 */
import type { AssetListSlice } from './assetFile';
import type { BooksSlice } from './booksFile';
import type { ChapterListSlice } from './apiViews';
import type { ChapterStatusSlice } from './chapterStatus';
import type { BeatsSlice } from './design';
import type { FlowSlice } from './flow';
import type { ForeshadowSlice } from './foreshadowFile';
import type { LibrarySlice } from './libraryFile';
import type { NotesSlice } from './notes';
import type { PrefsSlice } from './prefsFile';
import type { ProjectSlice } from './project';
import type { ProseSlice } from './prose';
import type { CheckSlice } from './review';
import type { SessionsSlice } from './sessionsFile';
import type { SessReqSlice } from './sessreqFile';
import type { SkeletonSlice } from './skeletonFile';
import type { StateSlice } from './stateFile';
import type { GraphSlice } from './storyGraph';

export interface SliceTypeMap {
    project: ProjectSlice;
    books: BooksSlice;
    chapters: ChapterListSlice;
    chapterstatus: ChapterStatusSlice;
    skeleton: SkeletonSlice;
    beats: BeatsSlice;
    prose: ProseSlice;
    check: CheckSlice;
    flow: FlowSlice;
    state: StateSlice;
    notes: NotesSlice;
    sessions: SessionsSlice;
    sessreq: SessReqSlice;
    assets: AssetListSlice;
    foreshadow: ForeshadowSlice;
    prefs: PrefsSlice;
    library: LibrarySlice;
    graph: GraphSlice;
}
