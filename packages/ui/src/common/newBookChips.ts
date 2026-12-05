/** 建书卡片里「分类」与「作品标签」两族 chip＝候选＋**自定义添加**（负责人 2026-11-28 定：两处都要支持自己加）。
 *  口径：候选＝旧三张表（`newBookForm` 的 `nbGenre`／`nbTags`·一份不改）＋这张卡片里人自己加的（去重）；
 *        「＋ 自定义」点开就地输入：Enter／失焦提交，Esc 取消；分类加完顺手选中（分类单选），
 *        标签加完不满 5 个就选中、满了只进候选并提示（标签最多 5 个＝旧口径一份不改）。
 *  限制：自定义只活在这张卡片的一次创建里（要长期进候选＝改三张表·那是平台侧名单·另单）；
 *        选中态直接读写调用侧的 `state`（分类一个串·标签一个数组），重画走 `onChanged`（卡片整体 repaint·封面那一行跟着走）。 */
import { el } from '@ui/runtime/dom';
import { nbGenre, nbTags } from '@ui/common/newBookForm';
import { chip as cssChip, chips as cssChips } from '@ui/common/newBookForm.css';

/** 卡片共享状态里这两族用到的三格（只引用·不搬家）。 */
export interface ChipState {
    channel: string;
    genre: string;
    tags: string[];
}

export interface BookChips {
    /** 分类那一排（含「＋ 自定义」）。 */
    readonly genreChips: HTMLElement;
    /** 标签那一排（含「＋ 自定义」）。 */
    readonly tagChips: HTMLElement;
    /** 按当前频道重画两族＋字数读数。 */
    paint(): void;
}

export function createBookChips(deps: {
    state: ChipState;
    /** 「已选 N / 5」那一枚读数。 */
    tagCount: HTMLElement;
    notify(message: string, level?: 'info' | 'warn' | 'error'): void;
    /** 任何一次选中／添加之后叫卡片整体重画（封面配色与分类行跟着走）。 */
    onChanged(): void;
}): BookChips {
    const customGenres: string[] = [];
    const customTags: string[] = [];
    const baseGenres = (): readonly string[] => nbGenre[deps.state.channel] ?? [];
    const baseTags = (): readonly string[] => nbTags[deps.state.channel] ?? [];
    const genreOptions = (): string[] => [...baseGenres(), ...customGenres.filter((v) => !baseGenres().includes(v))];
    const tagOptions = (): string[] => [...baseTags(), ...customTags.filter((v) => !baseTags().includes(v))];

    const genreChips = el('div', { class: cssChips });
    genreChips.id = 'nbk-ge';
    const tagChips = el('div', { class: cssChips });
    tagChips.id = 'nbk-tg';

    /** 「＋ 自定义」那一枚：点开就地出输入框（提交后由调用侧重画）。 */
    function adder(placeholder: string, onAdd: (value: string) => void): HTMLElement {
        const btn = el('button', { class: `${cssChip} nbk-add`, text: '＋ 自定义' });
        btn.setAttribute('type', 'button');
        btn.title = '自己加一个（不用从候选里挑）';
        btn.addEventListener('click', () => {
            const parent = btn.parentElement;
            if (parent === null || parent.querySelector('.nbk-addin') !== null) {
                return;
            }
            const input = document.createElement('input');
            input.className = 'inl nbk-addin';
            input.maxLength = 12;
            input.placeholder = placeholder;
            let done = false;
            const commit = (): void => {
                if (done) {
                    return;
                }
                done = true;
                const value = input.value.trim();
                input.remove();
                if (value !== '') {
                    onAdd(value);
                }
            };
            input.addEventListener('keydown', (event: KeyboardEvent) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    commit();
                } else if (event.key === 'Escape') {
                    done = true;
                    input.remove();
                }
            });
            input.addEventListener('blur', commit);
            parent.insertBefore(input, btn);
            input.focus();
        });
        return btn;
    }

    function paint(): void {
        genreChips.replaceChildren(
            ...genreOptions().map((name) => {
                const on = deps.state.genre === name;
                const b = el('button', { class: `${cssChip}${on ? ' on' : ''}`, text: name });
                b.setAttribute('type', 'button');
                b.dataset.nbge = name;
                return b;
            }),
            adder('自定义分类', (value) => {
                if (!genreOptions().includes(value)) {
                    customGenres.push(value);
                }
                deps.state.genre = value;
                deps.onChanged();
            })
        );
        tagChips.replaceChildren(
            ...tagOptions().map((name) => {
                const on = deps.state.tags.includes(name);
                const b = el('button', { class: `${cssChip}${on ? ' on' : ''}`, text: name });
                b.setAttribute('type', 'button');
                b.dataset.nbtg = name;
                return b;
            }),
            adder('自定义标签', (value) => {
                if (!tagOptions().includes(value)) {
                    customTags.push(value);
                }
                if (!deps.state.tags.includes(value)) {
                    if (deps.state.tags.length >= 5) {
                        deps.notify('标签最多选 5 个·这个先进了候选，想换请先点掉一个', 'warn');
                    } else {
                        deps.state.tags.push(value);
                    }
                }
                deps.onChanged();
            })
        );
        deps.tagCount.textContent = `已选 ${deps.state.tags.length} / 5`;
    }

    genreChips.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const hit = target.closest<HTMLElement>('[data-nbge]');
        if (hit !== null) {
            deps.state.genre = hit.dataset.nbge ?? deps.state.genre;
            deps.onChanged();
        }
    });
    tagChips.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const hit = target.closest<HTMLElement>('[data-nbtg]');
        if (hit === null) {
            return;
        }
        const tag = hit.dataset.nbtg ?? '';
        const at = deps.state.tags.indexOf(tag);
        if (at >= 0) {
            deps.state.tags.splice(at, 1);
        } else if (deps.state.tags.length >= 5) {
            deps.notify('标签最多选 5 个', 'warn');
        } else {
            deps.state.tags.push(tag);
        }
        deps.onChanged();
    });

    paint();
    return { genreChips, tagChips, paint };
}
