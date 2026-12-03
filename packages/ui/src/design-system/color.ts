/** sRGB → OKLCH 的**编译期**转换：`tokens.css.ts` 里写 `toOklch('#f1ece1')`，产物里是 `oklch(…)`。
 *
 *  ## 为什么源码不直接写 `oklch(…)`
 *  VS Code 的颜色装饰与拾色器只认 sRGB 记号（`#hex`／`rgb()`／`hsl()`）——`.ts` 文件里的
 *  `oklch(0.944 0.0156 86.43)` 只是一段普通字符串：没有色块、点不开拾色器、改一个色要先开换算器。
 *  这条路在实际改样式时一定会被绕过（随手写个 hex 进来），令牌就不再是唯一真源。
 *  所以**源头保持 sRGB 字面量**（编辑器能看能点），`toOklch()` 在构建期换成 OKLCH 输出。
 *
 *  ## 为什么产物要 OKLCH
 *  OKLCH 的 L 是感知亮度、C 是感知彩度：往下派生（提亮一档、压暗一档、降饱和做禁用态）时
 *  只动 L／C，色相不漂，也不必猜 sRGB 三个通道各该挪多少。sRGB 字面量是**输入**，不是设计空间。
 *
 *  ## 精度
 *  先按 L/C 四位小数、H 两位小数取整，**回程算一遍 sRGB**；只要有一个通道对不上就把精度加到
 *  六位／四位再试。仓库里现用的 44 个颜色全部一位就过（逐通道误差 0）。实在对不上就抛错——
 *  静默产出一个偏色比构建失败糟得多。
 *
 *  ## 用法
 *  ```ts
 *  bg: toOklch('#f1ece1'),          // → oklch(0.944 0.0156 86.43)
 *  line: toOklch('#3a3228', 0.16),  // → oklch(0.3225 0.0205 73.17 / 0.16)
 *  ```
 *  限制：这是 `packages/ui` 里的纯函数，只用 `Math`（不能碰 `node:`／DOM）；只在 `*.css.ts`
 *  与脚本里用，普通组件代码不要调它（那里应当引用 `tokens.color.*` 符号，不是颜色字面量）。
 */

/** 十六进制颜色：只认 `#rrggbb`（仓里没有三位简写，多支持一种写法就多一种出错面）。 */
const hexPattern = /^#([0-9a-f]{6})$/i;

/** 精度梯子：第一档不够就换下一档（L/C 的小数位、H 的小数位）。 */
const precisions: readonly (readonly [number, number])[] = [
    [4, 2],
    [5, 3],
    [6, 4],
];

function channelsOf(hex: string): [number, number, number] {
    const match = hexPattern.exec(hex);
    if (match === null) {
        throw new Error(`toOklch 只认 #rrggbb 形式的颜色（收到「${hex}」）`);
    }
    const digits = match[1] ?? '';
    return [
        Number.parseInt(digits.slice(0, 2), 16),
        Number.parseInt(digits.slice(2, 4), 16),
        Number.parseInt(digits.slice(4, 6), 16),
    ];
}

/** sRGB 通道（0—255）→ 线性光。 */
function toLinear(channel: number): number {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** 线性光 → sRGB 通道（0—255）。 */
function toSrgbChannel(linear: number): number {
    const value = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
    return value * 255;
}

/** sRGB → OKLab（CSS Color 4 的矩阵，Björn Ottosson 的原式）。 */
function toOklab(rgb: readonly [number, number, number]): [number, number, number] {
    const r = toLinear(rgb[0]);
    const g = toLinear(rgb[1]);
    const b = toLinear(rgb[2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
}

/** OKLCH → sRGB（回程校验用；`hue` 是角度，不是 a 分量）。 */
function toSrgb(lch: readonly [number, number, number]): [number, number, number] {
    const radians = (lch[2] * Math.PI) / 180;
    const a = lch[1] * Math.cos(radians);
    const b = lch[1] * Math.sin(radians);
    const l = (lch[0] + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lch[0] - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lch[0] - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        toSrgbChannel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        toSrgbChannel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        toSrgbChannel(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
}

function round(value: number, digits: number): number {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
}

/** 回程与原始 sRGB 的最大通道差（0＝逐通道相同）。 */
function maxChannelDelta(lch: readonly [number, number, number], rgb: readonly [number, number, number]): number {
    const back = toSrgb(lch);
    return Math.max(...back.map((one, index) => Math.abs(Math.round(one) - (rgb[index] ?? 0))));
}

/**
 * 把 `#rrggbb` 换成 OKLCH 字符串。
 *
 * @param hex 十六进制颜色（`#rrggbb`）。
 * @param alpha 不透明度（0—1）；`1` 时不写斜杠段。
 * @returns `oklch(L C H)` 或 `oklch(L C H / α)`。
 */
export function toOklch(hex: string, alpha: number = 1): string {
    const rgb = channelsOf(hex);
    const [lightness0, a0, b0] = toOklab(rgb);
    const chroma0 = Math.hypot(a0, b0);
    const hue0 = (() => {
        const degrees = (Math.atan2(b0, a0) * 180) / Math.PI;
        return degrees < 0 ? degrees + 360 : degrees;
    })();
    for (const [lDigits, hDigits] of precisions) {
        const lch: [number, number, number] = [
            round(lightness0, lDigits),
            round(chroma0, lDigits),
            round(hue0, hDigits),
        ];
        if (maxChannelDelta(lch, rgb) !== 0) {
            continue;
        }
        const formatted = `oklch(${lch[0]} ${lch[1]} ${lch[2]}`;
        return alpha >= 1 ? `${formatted})` : `${formatted} / ${alpha})`;
    }
    throw new Error(`toOklch 换算「${hex}」时回不到原 sRGB（六位精度也不够）——换一个更接近的色值再试`);
}
