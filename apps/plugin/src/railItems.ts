/** 批注栏里的三种行（旧 `client.js:1206-1365`：dock 卡 `ItemCard`·本会话行 `RailItem`·全书只读行 `RailMirrorItem`）。
 *  使用时机：`./rail` 那两个槽组件渲染行时调这里（拆出来只为守住单文件行数上限·行为一字不改）。
 *  限制：状态流转都交回 `writes.rowAction`（栏里与角标面板共用一套）；正文改动即时写回页面批注档（页面那份才是真相）。 */
import { postFlowLocate } from './bridge';
import { h, useRef, useState } from './react';
import { brief, flowNoteLoc, sourceLabel, stateLabel } from './protocol';
import { removePending } from './pending';
import { notifyFail } from './state';
import { bindNoteToSession, rowAction, setNotePending } from './writes';
import type { PageNote, PendingRow } from './types';

export interface ItemCardProps {
    key?: number | string;
    item: PendingRow;
    sid: string;
}

export interface RailItemProps {
    key?: number | string;
    item: PendingRow;
    sid: string;
}

export interface MirrorItemProps {
    key?: number | string;
    note: PageNote;
    sid: string;
    onBound(): void;
}

/** 输入框上方 dock 里的一张卡（编号／「所选文本」／引文／「用户评论」／编辑／移除）。 */
export function ItemCard(props: ItemCardProps): unknown {
    const { item, sid } = props;
    const [editing, setEditing] = useState(false);
    const [note, setNote] = useState(item.note || '');
    const cancelled = useRef(false);
    const save = (): void => {
        if (!cancelled.current && note !== (item.note || '')) {
            setNotePending(sid, Number(item.number) || 0, note);
        }
        setEditing(false);
    };
    return h(
        'li',
        { className: 'ncp-item' },
        h('span', { className: 'ncp-num' }, (item.number || 0) + '.'),
        h(
            'div',
            { className: 'ncp-body2' },
            item.loc ? h('div', { className: 'ncp-label' }, item.loc) : null,
            h('div', { className: 'ncp-label' }, '所选文本'),
            h('div', { className: 'ncp-text' }, item.quote || ''),
            h('div', { className: 'ncp-label' }, '用户评论'),
            editing
                ? h('textarea', {
                      autoFocus: true,
                      rows: 3,
                      className: 'ncp-editor',
                      value: note,
                      onChange: (event: { target: HTMLTextAreaElement }) => setNote(event.target.value),
                      onBlur: save,
                      onKeyDown: (event: KeyboardEvent) => {
                          if (event.key === 'Escape') {
                              event.preventDefault();
                              event.stopPropagation();
                              cancelled.current = true;
                              setEditing(false);
                          }
                          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                              event.preventDefault();
                              save();
                          }
                      },
                  })
                : h('div', { className: 'ncp-text' }, item.note || h('span', { className: 'ncp-label' }, '无批注'))
        ),
        h(
            'div',
            { className: 'ncp-acts' },
            h(
                'button',
                {
                    type: 'button',
                    className: 'ncp-act',
                    title: editing ? '保存这条批注' : '改这条批注',
                    onClick: () => {
                        if (editing) {
                            save();
                        } else {
                            cancelled.current = false;
                            setNote(item.note || '');
                            setEditing(true);
                        }
                    },
                },
                editing ? '✓' : '✎'
            ),
            h(
                'button',
                {
                    type: 'button',
                    className: 'ncp-act',
                    title: '移除这一处（同时从输入框里撤掉）',
                    onClick: () => removePending(sid, Number(item.number) || 0),
                },
                '✕'
            )
        )
    );
}

export function stopper(fn: () => void): (event: { preventDefault(): void; stopPropagation(): void }) => void {
    return (event) => {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        fn();
    };
}

/** 栏里一行（本会话分区·可操作：状态流转＋定位＋改正文＋删除）。 */
export function RailItem(props: RailItemProps): unknown {
    const { item, sid } = props;
    const state = item.state || 'active';
    const [expanded, setExpanded] = useState(false);
    const [editing, setEditing] = useState(false);
    const [note, setNote] = useState(item.note || '');
    const cancelled = useRef(false);
    const save = (): void => {
        if (!cancelled.current && note !== (item.note || '')) {
            setNotePending(sid, Number(item.number) || 0, note);
        }
        setEditing(false);
    };
    const act = (action: string) =>
        stopper(() => {
            if (!rowAction(sid, item, action)) {
                notifyFail(null, '这个动作暂时不可用：' + action);
            }
        });
    const startEdit = stopper(() => {
        cancelled.current = false;
        setNote(item.note || '');
        setEditing(true);
    });
    const cancelEdit = stopper(() => {
        cancelled.current = true;
        setNote(item.note || '');
        setEditing(false);
    });
    const saveEdit = stopper(save);
    const toggleExpand = (): void => setExpanded((value) => !value);
    return h(
        'div',
        {
            className: 'ncr-item ' + state + (expanded ? ' expanded' : ''),
            role: 'listitem',
            tabIndex: 0,
            'aria-expanded': expanded,
            title: '点开看完整引文与批注',
            onClick: toggleExpand,
            onKeyDown: (event: KeyboardEvent) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleExpand();
                }
            },
        },
        h(
            'div',
            { className: 'ncr-row' },
            h('span', { className: 'ncr-num' }, String(item.number || '')),
            h('span', { className: 'ncr-state ' + state }, stateLabel(state)),
            item.parkReason ? h('span', { className: 'ncr-reason' }, item.parkReason) : null,
            h('span', { className: 'ncr-source' }, sourceLabel(item)),
            item.loc ? h('span', { className: 'ncr-loc' }, item.loc) : null
        ),
        h('div', { className: 'ncr-quote' }, item.quote || ''),
        editing
            ? h('textarea', {
                  autoFocus: true,
                  rows: 3,
                  className: 'ncr-editor',
                  value: note,
                  onChange: (event: { target: HTMLTextAreaElement }) => setNote(event.target.value),
                  onBlur: save,
                  onKeyDown: (event: KeyboardEvent) => {
                      if (event.key === 'Escape') {
                          event.preventDefault();
                          event.stopPropagation();
                          cancelled.current = true;
                          setEditing(false);
                      }
                      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                          event.preventDefault();
                          save();
                      }
                  },
              })
            : h('div', { className: 'ncr-note' + (item.note ? '' : ' empty') }, item.note || '无批注'),
        h(
            'div',
            { className: 'ncr-acts' },
            state === 'active'
                ? h(
                      'button',
                      {
                          type: 'button',
                          className: 'ncr-act',
                          title: '移出当前待发批次，但保留这条批注',
                          onClick: act('park'),
                      },
                      '移出待发'
                  )
                : null,
            state === 'processing'
                ? h(
                      'button',
                      { type: 'button', className: 'ncr-act', title: '这一处我认可，结掉', onClick: act('accept') },
                      '通过验收'
                  )
                : null,
            state === 'accepted'
                ? h('button', { type: 'button', className: 'ncr-act', onClick: act('undoAccept') }, '撤销验收')
                : null,
            state === 'active'
                ? null
                : h(
                      'button',
                      {
                          type: 'button',
                          className: 'ncr-act',
                          title: state === 'parked' ? '放回待发批次，编号不变' : '退回待发送，重新跟着下一批发出',
                          onClick: act('reopen'),
                      },
                      state === 'parked' ? '重新加入待发' : '退回待发送'
                  ),
            h(
                'button',
                { type: 'button', className: 'ncr-act', title: '跳到这条批注的来源', onClick: act('locate') },
                '定位'
            ),
            editing
                ? h('button', { type: 'button', className: 'ncr-act', onClick: saveEdit }, '保存')
                : h('button', { type: 'button', className: 'ncr-act', onClick: startEdit }, '编辑批注'),
            editing ? h('button', { type: 'button', className: 'ncr-act', onClick: cancelEdit }, '取消') : null,
            h('button', { type: 'button', className: 'ncr-act danger', onClick: act('remove') }, '删除')
        )
    );
}

/** 全书（只读）行：带会话归属·唯一动作＝改绑到本会话＋定位。 */
export function RailMirrorItem(props: MirrorItemProps): unknown {
    const { note, sid } = props;
    const [busy, setBusy] = useState(false);
    const status = String(note.status || '');
    const settled = /☑|✗/.test(status);
    const st = settled ? 'accepted' : /✗/.test(status) ? 'parked' : 'processing';
    return h(
        'div',
        { className: 'ncr-item mirror ' + st, role: 'listitem' },
        h(
            'div',
            { className: 'ncr-row' },
            h('span', { className: 'ncr-num' }, String(note.id || '')),
            h('span', { className: 'ncr-state ' + st }, status),
            h('span', { className: 'ncr-source' }, String(note._ch || '')),
            h('span', { className: 'ncr-loc' }, flowNoteLoc(note))
        ),
        h('div', { className: 'ncr-quote' }, brief(note.quote || '', 90)),
        h('div', { className: 'ncr-note' + (note.comment ? '' : ' empty') }, note.comment || '无批注'),
        h(
            'div',
            { className: 'ncr-acts' },
            h('span', { className: 'ncr-sof' }, '会话：' + (note.sid ? String(note.stit || note.sid) : '未绑定')),
            h(
                'button',
                {
                    type: 'button',
                    className: 'ncr-act',
                    disabled: busy,
                    title: '改绑到本会话·之后在本会话的批注栏里可操作',
                    onClick: stopper(() => {
                        setBusy(true);
                        void bindNoteToSession(note, sid).then((ok) => {
                            setBusy(false);
                            if (ok && props.onBound) {
                                props.onBound();
                            }
                        });
                    }),
                },
                busy ? '绑定中…' : '在本会话处理'
            ),
            h(
                'button',
                {
                    type: 'button',
                    className: 'ncr-act',
                    title: '跳到这条批注在页面上的位置',
                    onClick: stopper(() =>
                        postFlowLocate({
                            ch: note._ch ?? '',
                            target: note.target ?? '',
                            beatId: note.beatId ?? '',
                            sceneId: note.sceneId ?? '',
                            assetPath: note.assetPath ?? '',
                            paraId: note.paraId ?? '',
                            did: note.did ?? '',
                            field: note.field ?? '',
                        })
                    ),
                },
                '定位'
            )
        )
    );
}
