/** 图的「事件层」输入＝**直接读项目创作侧那几份真源**，在内存里拼成一份 `ChapterDoc`（不落任何中间件）。
 *  依据（负责人 2026-11-29 定）：创作侧产物契约与 json 字段是稳定的，图应当直接读它们；
 *  把剧情／正文／伏笔先抽成一份「章节件」再喂图，等于多出一份真相，也会在书目录里留下一个不该存在的文件夹。
 *
 *  读三份：`章节创作/<章>剧情.json`（逐拍规格·台本·cast·伏笔）＋`<章>正文.json`（段落本体）＋`<章>伏笔.json`（伏笔账）。
 *  口径：章的清单以**剧情件**为准（没写剧情就没有"这一章"的内容层）；正文与伏笔件缺＝按空处理，不报错、
 *        不因此让整章从图上消失；伏笔件的 `state` 是四态真源，剧情件的 `status` 采它（剧情件那边旧词也认）。
 *  限制：本文件只读盘、只拼形状，不写盘、不建目录；`ChapterDoc` 只是内存里的形状，用完即弃。 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { ChapterDoc } from '@contracts';

const chapterDirRel = '章节创作';

/** 四态归一：伏笔件那套（`open`／`advancing`／`closed`／`voided`）与剧情件旧词（`advanced`／`paid_off`／`abandoned`）对上。 */
function normalizeState(raw: unknown): 'open' | 'advancing' | 'closed' | 'voided' {
    if (raw === 'advancing' || raw === 'advanced') {
        return 'advancing';
    }
    if (raw === 'closed' || raw === 'paid_off') {
        return 'closed';
    }
    if (raw === 'voided' || raw === 'abandoned') {
        return 'voided';
    }
    return 'open';
}

function jsonOf(abs: string): Record<string, unknown> | null {
    if (!existsSync(abs)) {
        return null;
    }
    try {
        const raw: unknown = JSON.parse(readFileSync(abs, 'utf8'));
        return typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}

/** 一份剧情件里的章名（没有 `chapter`＝不是剧情件，返回空串）。 */
function chapterOf(doc: Record<string, unknown>): string {
    const raw = doc['chapter'];
    if (typeof raw !== 'string') {
        return '';
    }
    const digits = /^(\d+)$/.exec(raw.trim())?.[1];
    return digits === undefined ? raw.trim() : `第${digits}章`;
}

/** 剧情件里的拍 → 章节件的拍（`action`／`intent`／`focus`／`tension` 不进图，只留图要的五样）。 */
function beatsOf(scene: Record<string, unknown>): ChapterDoc['scenes'][number]['beats'] {
    const list = Array.isArray(scene['beats']) ? (scene['beats'] as unknown[]) : [];
    const out: ChapterDoc['scenes'][number]['beats'] = [];
    for (const one of list) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const beat = one as Record<string, unknown>;
        const id = typeof beat['id'] === 'string' ? beat['id'] : '';
        if (id === '') {
            continue;
        }
        const lines = Array.isArray(beat['dialogue']) ? (beat['dialogue'] as unknown[]) : [];
        const dialogue: { speaker: string; to: string; manner: string; line: string }[] = [];
        for (const raw of lines) {
            if (typeof raw !== 'object' || raw === null) {
                continue;
            }
            const line = raw as Record<string, unknown>;
            const speaker = typeof line['speaker'] === 'string' ? line['speaker'] : '';
            if (speaker === '') {
                continue;
            }
            /* 早期件里台词字段叫 `text`：与数据件读侧同一把尺，两种都认。 */
            const text = typeof line['line'] === 'string' ? line['line'] : line['text'];
            dialogue.push({
                speaker,
                to: typeof line['to'] === 'string' ? line['to'] : '',
                manner: typeof line['manner'] === 'string' ? line['manner'] : '',
                line: typeof text === 'string' ? text : '',
            });
        }
        out.push({
            id,
            title: typeof beat['title'] === 'string' ? beat['title'] : '',
            paraIds: Array.isArray(beat['paraIds']) ? (beat['paraIds'] as string[]) : [],
            actors: Array.isArray(beat['actors']) ? (beat['actors'] as string[]) : [],
            syn: typeof beat['syn'] === 'string' ? beat['syn'] : '',
            dialogue,
        });
    }
    return out;
}

/** 一章的三份真源 → 一份内存里的 `ChapterDoc`（剧情件不在＝null）。 */
function chapterDocOf(bookAbs: string, design: Record<string, unknown>): ChapterDoc | null {
    const chapter = chapterOf(design);
    if (chapter === '') {
        return null;
    }
    const prose = jsonOf(path.join(bookAbs, chapterDirRel, `${chapter}正文.json`));
    const shadowFile = jsonOf(path.join(bookAbs, chapterDirRel, `${chapter}伏笔.json`));
    const proseParas = prose === null || !Array.isArray(prose['paras']) ? [] : (prose['paras'] as unknown[]);
    const paras: ChapterDoc['paras'] = [];
    for (const one of proseParas) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const para = one as Record<string, unknown>;
        const pid = typeof para['pid'] === 'string' ? para['pid'] : '';
        if (pid === '') {
            continue;
        }
        paras.push({ pid, t: typeof para['t'] === 'string' ? para['t'] : '' });
    }
    const scenes = Array.isArray(design['scenes']) ? (design['scenes'] as unknown[]) : [];
    const builtScenes: ChapterDoc['scenes'] = [];
    for (const one of scenes) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const scene = one as Record<string, unknown>;
        const id = typeof scene['id'] === 'string' ? scene['id'] : '';
        if (id === '') {
            continue;
        }
        builtScenes.push({
            id,
            label: typeof scene['label'] === 'string' ? scene['label'] : '',
            name: typeof scene['name'] === 'string' ? scene['name'] : '',
            time: typeof scene['time'] === 'string' ? scene['time'] : '',
            paraIds: Array.isArray(scene['paraIds']) ? (scene['paraIds'] as string[]) : [],
            beats: beatsOf(scene),
        });
    }
    /* cast：剧情件只写 name＋kind；`presentScenes` 由这一章哪几拍的出场者里有它推出来（图只用它做一遍核）。 */
    const castRows = Array.isArray(design['cast']) ? (design['cast'] as unknown[]) : [];
    const cast: ChapterDoc['cast'] = [];
    for (const one of castRows) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const row = one as Record<string, unknown>;
        const name = typeof row['name'] === 'string' ? row['name'] : '';
        if (name === '') {
            continue;
        }
        const kind = row['kind'];
        cast.push({
            name,
            role: '',
            kind: kind === 'onscene' || kind === 'mention' || kind === 'clue' ? kind : 'clue',
            presentScenes: builtScenes
                .filter((scene) => scene.beats.some((beat) => beat.actors.some((actor) => actor.includes(name))))
                .map((scene) => scene.id),
        });
    }
    /* 伏笔：以**伏笔件**的四态为准（那一份才是台账真源）；剧情件给内容与落哪几拍。 */
    const shadowRows =
        shadowFile !== null && Array.isArray(shadowFile['rows']) ? (shadowFile['rows'] as unknown[]) : [];
    const stateOf = new Map<string, 'open' | 'advancing' | 'closed' | 'voided'>();
    for (const one of shadowRows) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const row = one as Record<string, unknown>;
        const id = typeof row['id'] === 'string' ? row['id'] : '';
        if (id === '') {
            continue;
        }
        stateOf.set(id, normalizeState(row['state']));
    }
    const declared = Array.isArray(design['foreshadow']) ? (design['foreshadow'] as unknown[]) : [];
    const foreshadow: ChapterDoc['foreshadow'] = [];
    for (const one of declared) {
        if (typeof one !== 'object' || one === null) {
            continue;
        }
        const row = one as Record<string, unknown>;
        const id = typeof row['id'] === 'string' ? row['id'] : '';
        if (id === '') {
            continue;
        }
        /* 伏笔件里没有这一条＝还没立账，不往图上造一个没有台账的伏笔节点。 */
        const state = stateOf.get(id);
        if (state === undefined) {
            continue;
        }
        foreshadow.push({
            id,
            text: typeof row['text'] === 'string' ? row['text'] : '',
            status: state,
            statusText: typeof row['statusText'] === 'string' ? row['statusText'] : '',
            beats: Array.isArray(row['beats']) ? (row['beats'] as string[]) : [],
        });
    }
    const synopsis = typeof design['synopsis'] === 'string' ? design['synopsis'] : '';
    /* 空壳章（没有播也没有梗概）＝还没落笔，不往图上造一个空章节点：图上每个节点都要说得清自己在讲什么。 */
    if (builtScenes.every((scene) => scene.beats.length === 0) && synopsis.trim() === '') {
        return null;
    }
    return {
        schemaVersion: 1,
        docType: 'chapter',
        docId: chapter,
        chapter,
        title: prose !== null && typeof prose['title'] === 'string' ? prose['title'] : '',
        sourcePath: `${chapterDirRel}/${chapter}剧情.json`,
        synopsis: { short: synopsis, full: synopsis },
        lifecycle: 'canonical',
        graphPolicy: 'include',
        scenes: builtScenes,
        cast,
        foreshadow,
        cites: [],
        paras,
    };
}

/** 这本书所有章的图输入：扫 `章节创作/*剧情.json`，逐章拼（不落盘·用完即弃）。 */
export function loadChapterDocsFromBook(bookAbs: string): ChapterDoc[] {
    const dirAbs = path.join(bookAbs, chapterDirRel);
    if (!existsSync(dirAbs)) {
        return [];
    }
    let names: string[];
    try {
        names = readdirSync(dirAbs).sort();
    } catch {
        return [];
    }
    const out: ChapterDoc[] = [];
    for (const name of names) {
        if (!name.endsWith('剧情.json')) {
            continue;
        }
        const abs = path.join(dirAbs, name);
        const design = jsonOf(abs);
        if (design === null) {
            continue;
        }
        const doc = chapterDocOf(bookAbs, design);
        if (doc !== null) {
            out.push(doc);
        }
    }
    return out;
}
