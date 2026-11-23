/** 台面张力曲线（旧 `drawDeskCurve()` 逐块照搬·真源 `tools/web/99b-layer.js:1489-1537`）。
 *  使用时机：台面 `.dtbar` 的曲线钮（或 C 键）展开 `.dcurve#d-curvebox` 之后画。
 *  口径：宽度只拿布局后的真宽（`getBoundingClientRect`）——量不到 240 px 就不画这一幅（面板在正文／骨架面是 `display:none`、
 *        刚插进 DOM 也量得到 0），宽度到位后由台面重画（`deskPanel` 的 `ResizeObserver`·窗口改宽、右栏开合、
 *        Aa 改字号缩放都走同一条）；坐标空间跟着量到的宽走（`viewBox`）·宽度变了是整幅重画，不留旧尺子的痕迹。 */
import type { BeatRowView } from '@contracts';
import { esc } from '@ui/desk/deskHtml';

const H = 112;
const ML = 30;
const MR = 14;
const TOP = 14;
const BOT = H - 20;

export interface DeskCurveArgs {
    rows: readonly BeatRowView[];
    selIndex: number;
    accepted(row: BeatRowView): boolean;
    openNotes(row: BeatRowView): number;
    onPick(index: number): void;
}

export function drawDeskCurve(svg: SVGSVGElement, args: DeskCurveArgs): void {
    const w = Math.round(svg.getBoundingClientRect().width);
    if (w < 240) {
        // 收着的一面（正文／骨架面把 `.dcurve` 整块 `display:none`）或还没排好版：
        // 宁可不画，也不能按 240 这一档兑——一旦按假宽画了，切回剧情面就是一幅错位的小曲线（负责人报的那条）。
        return;
    }
    const rows = args.rows;
    if (rows.length === 0) {
        svg.innerHTML = '';
        return;
    }
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(H));
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);

    const bw = (w - ML - MR) / rows.length;
    const yy = (tension: number | null): number => BOT - ((Math.max(1, tension ?? 3) - 1) / 4) * (BOT - TOP);
    const x = (i: number): number => ML + i * bw + bw / 2;
    const pxy = rows.map((row, i) => [x(i), yy(row.tension)] as const);
    const pts = pxy.map((p) => `${p[0]},${p[1]}`).join(' ');

    let g =
        '<defs><linearGradient id="cv-wash" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" class="cv-wash-a"/><stop offset="1" class="cv-wash-b"/></linearGradient></defs>';
    const first = pxy[0];
    const last = pxy[pxy.length - 1];
    if (first !== undefined && last !== undefined) {
        const line = pxy.map((p) => `${p[0]},${p[1]}`).join(' L');
        g += `<path class="cv-area" d="M0,${first[1]} L${line} L${w},${last[1]} L${w},${H} L0,${H} Z"></path>`;
    }
    for (let t = 1; t <= 5; t++) {
        const y = yy(t);
        g += `<line x1="${ML}" y1="${y}" x2="${w - MR}" y2="${y}" class="cv-grid"></line><text x="6" y="${y + 3}" class="cv-lab">${t}</text>`;
    }
    let prev = '';
    rows.forEach((row, i) => {
        const lab = row.sceneLabel;
        if (i > 0 && lab !== prev) {
            g += `<line x1="${x(i) - bw / 2}" y1="${TOP}" x2="${x(i) - bw / 2}" y2="${BOT + 8}" class="cv-batch"></line>`;
        }
        prev = lab;
    });
    g += `<polyline points="${pts}" class="cv-line"></polyline>`;
    rows.forEach((row, i) => {
        const cls = `${args.accepted(row) ? 'ok' : ''}${i === args.selIndex ? ' cur' : ''}`;
        const y = yy(row.tension);
        g +=
            `<circle cx="${x(i)}" cy="${y}" r="${i === args.selIndex ? 5 : 3.4}" class="cv-pt ${cls}" data-i="${i}" ` +
            `data-bid="${esc(row.beatId)}"><title>拍 ${esc(row.beatId)} ${esc(row.title)} · 张力 ${row.tension ?? '—'}</title></circle>`;
        const open = args.openNotes(row);
        if (open > 0) {
            g += `<circle cx="${x(i) + 7}" cy="${y - 7}" r="5" class="cv-badge"></circle><text x="${x(i) + 5}" y="${y - 4}" class="cv-blab">${open}</text>`;
        }
    });
    rows.forEach((row, i) => {
        if (i % 5 === 0) {
            g += `<text x="${x(i) - 6}" y="${BOT + 16}" class="cv-lab">${esc(row.beatId)}</text>`;
        }
    });
    svg.innerHTML = g;
    svg.onclick = (event) => {
        const hit = (event.target as Element).closest<SVGCircleElement>('.cv-pt');
        if (hit === null) {
            return;
        }
        const index = Number(hit.dataset.i ?? '-1');
        if (!Number.isNaN(index) && index >= 0) {
            args.onPick(index);
        }
    };
}
