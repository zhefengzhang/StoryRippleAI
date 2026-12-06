/** M5 从 `styles/chatLive.css` 机械搬进 TS（`scripts/migrate-legacy-css.mts` 出码·对账见搬迁判据）：
 *  选择器与声明值原样，只做了属性名驼峰化。挂 `legacy-unmigrated` 层是为了保住与还没迁的件的相对胜负关系
 *  （`docs/ui-rebuild-m5-plan.md` §2）。 */
import { globalStyle } from '@vanilla-extract/css';
import { globalKeyframes } from '@vanilla-extract/css';
import { legacyUnmigrated } from '@ui/design-system/layers.css';

/* AI 会话窗对话流末尾的现场指示行（任务计划 §4 T·`docs/ai-rail-live-status-plan.md`）。
   尺照四态行（`.ch-card-s`·11px）·字比它重一档（ink2）：它是「正在发生」，比落定过的状态更要被看见一点；
   呼吸点用朱——这一族颜色只落在活的那一处（tokens.css 口径）。`prefers-reduced-motion` 下停动画、留点。 */
globalStyle('.ch-live', {
    '@layer': {
        [legacyUnmigrated]: {
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            margin: '8px 4px 2px',
            fontSize: '11px',
            color: 'var(--ink2)',
            lineHeight: '1.6',
        },
    },
});

globalStyle('.ch-live-dot', {
    '@layer': {
        [legacyUnmigrated]: {
            flex: '0 0 auto',
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: 'var(--seal)',
            animation: 'ch-live-pulse 1.5s ease-in-out infinite',
        },
    },
});

globalKeyframes('ch-live-pulse', {
    '0%, 100%': {
        opacity: '0.3',
        transform: 'scale(0.8)',
    },
    '50%': {
        opacity: '1',
        transform: 'scale(1)',
    },
});

globalStyle('.ch-live-dot', {
    '@layer': {
        [legacyUnmigrated]: {
            '@media': {
                '(prefers-reduced-motion: reduce)': {
                    animation: 'none',
                    opacity: '0.85',
                },
            },
        },
    },
});
