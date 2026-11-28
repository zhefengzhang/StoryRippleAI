#!/usr/bin/env node
/** StoryGraph 测试台（浏览器里直接试图查询）。
 *  起：`node tools/sg-console.mjs`（或 `npm run sg:console`）→ 浏览器开 http://127.0.0.1:8811
 *  口径：**不抄第二份实现**——查询走的是与 `GET /api/graph`、`tools/storygraph.mjs` 同一份 `queryGraph`
 *        （`packages/runtime/src` 现打成临时单件再 import·与 CLI 同一个解析口径）。
 *  限制：只读，不写任何资产；默认项目根＝`D:/Work/Git/小说创作`（`--project` 可换）；
 *        引擎单件落在 `tmp/storygraph-engine/`，源码有改动时自动重打。 */
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, 'tmp');
const bundleDir = path.join(cacheDir, 'storygraph-engine');
const port = Number(process.env.SG_PORT ?? 8811);

/** 工作区别名 → 源码目录与具名入口（与 `scripts/build.mts`·`tools/storygraph.mjs` 同一张表）。 */
const aliasRows = [
    { find: '@contracts', dir: 'packages/contracts/src', entry: 'contracts.ts' },
    { find: '@runtime', dir: 'packages/runtime/src', entry: 'runtime.ts' },
];

function resolveSource(candidate, entryFile) {
    const bare = candidate.replace(/\\/g, '/');
    const leaf = path.posix.basename(bare);
    for (const one of [
        `${bare}.ts`,
        `${bare}.mts`,
        path.posix.join(bare, `${leaf}.ts`),
        path.posix.join(bare, entryFile),
    ]) {
        if (existsSync(one)) {
            return one;
        }
    }
    throw new Error(`解析不到模块：${candidate}`);
}

const aliasPlugin = {
    name: 'storygraph-alias',
    setup(builder) {
        for (const row of aliasRows) {
            builder.onResolve({ filter: new RegExp(`^${row.find}($|/)`) }, (args) => {
                const rest = args.path.slice(row.find.length).replace(/^\//, '');
                const base = path.join(root, row.dir);
                return { path: resolveSource(rest.length === 0 ? base : path.join(base, rest), row.entry) };
            });
        }
    },
};

/** 每次现打一份引擎单件（与 CLI 同一口径：改了引擎立刻生效·一次约 0.3s）。 */
async function loadEngine() {
    if (!existsSync(cacheDir)) {
        mkdirSync(cacheDir, { recursive: true });
    }
    await build({
        absWorkingDir: root,
        entryPoints: {
            engine: 'packages/runtime/src/runtime.ts',
            contracts: 'packages/contracts/src/contracts.ts',
        },
        outdir: bundleDir,
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        logLevel: 'silent',
        plugins: [aliasPlugin],
    });
    const stamp = Date.now();
    const engine = await import(`${pathToFileURL(path.join(bundleDir, 'engine.js')).href}?v=${stamp}`);
    const contracts = await import(`${pathToFileURL(path.join(bundleDir, 'contracts.js')).href}?v=${stamp}`);
    return { ...engine, ...contracts };
}

function readInputs(engine, projectRoot) {
    /* 读链不在这里：与 `GET /api/graph`、CLI 同一份 `loadStoryGraphInputs`（三处读口只这一份）。
     * 项目根与**当前书目录**分开算：登记件的 `cur` 指到哪一本，五库已入文就在那一本目录下（章件由剧情／正文／伏笔现拼，不落盘）。 */
    if (!existsSync(path.join(projectRoot, '平台登记.json'))) {
        return engine.loadStoryGraphInputs(projectRoot, projectRoot);
    }
    const handle = engine.openProject(projectRoot);
    engine.applyCurrentBook(handle);
    return engine.loadStoryGraphInputs(handle.rootAbs, handle.bookDirAbs());
}

/** 一份查询参数 → 等价 CLI 命令（页面上照抄就能在终端跑同一条）。 */
function cliOf(p) {
    const bits = ['node tools/storygraph.mjs'];
    bits.push(p.command || 'stats');
    if (p.entity) bits.push('--entity', String(p.entity));
    if (p.chapter) bits.push('--chapter', String(p.chapter));
    if (p.q) bits.push('--q', String(p.q));
    if (p.from) bits.push('--from', String(p.from));
    if (p.to) bits.push('--to', String(p.to));
    if (p.asOf) bits.push('--asOf', String(p.asOf));
    if (p.depth && Number(p.depth) !== 1) bits.push('--depth', String(p.depth));
    if (p.visibility === 'all') bits.push('--all');
    return bits.join(' ');
}

function runQuery(p, engine) {
    const projectRoot = path.resolve(p.project || process.env.SG_PROJECT || 'D:/Work/Git/小说创作');
    const inputs = readInputs(engine, projectRoot);
    const command = p.command || 'stats';
    const base = {
        to: p.to || '',
        asOf: p.asOf || '',
        depth: Math.min(2, Math.max(1, Number(p.depth) || 1)),
        includeVisibility: p.visibility === 'all' ? 'all' : 'written',
    };
    let request;
    if (command === 'query') {
        request = p.chapter
            ? { ...base, mode: 'chapter', q: String(p.chapter) }
            : { ...base, mode: 'entity', q: String(p.entity || p.q || '') };
    } else if (command === 'path') {
        request = { ...base, mode: 'path', q: String(p.from || ''), to: String(p.to || '') };
    } else if (command === 'search') {
        request = { ...base, mode: 'search', q: String(p.q || p.entity || '') };
    } else {
        request = { ...base, mode: 'stats', q: '' };
    }
    const t0 = Date.now();
    const slice = engine.queryGraph(inputs, request);
    return {
        slice,
        ms: Date.now() - t0,
        projectRoot,
        cli: cliOf({ ...p, command }),
    };
}

/** 预设（页面上那排按钮就是这张表）：`{ label, params }`。服务端也读它——`?preset=N` 时把第 N 条读数
 *  在返回 HTML 时就渲进 `window.__BOOT__`（首屏即出，不必先等一次 fetch；贴个链接就能重现某个读数）。 */
const presets = [
    { label: '基线 stats', params: { command: 'stats' } },
    { label: '第1章章面（本书）', params: { command: 'query', chapter: '第1章', asOf: '第1章' } },
    { label: '韩铮@第1章', params: { command: 'query', entity: '韩铮', asOf: '第1章' } },
    { label: '韩铮 2 跳邻域', params: { command: 'query', entity: '韩铮', depth: '2', asOf: '第1章' } },
    { label: '沈砚@第1章', params: { command: 'query', entity: '沈砚', asOf: '第1章' } },
    { label: '陈玉霞@第1章', params: { command: 'query', entity: '陈玉霞', asOf: '第1章' } },
    { label: '异能管理局@第1章', params: { command: 'query', entity: '异能管理局', asOf: '第1章' } },
    { label: '解放碑商圈@第1章', params: { command: 'query', entity: '解放碑商圈', asOf: '第1章' } },
    { label: '链：韩铮→异能管理局', params: { command: 'path', from: '韩铮', to: '异能管理局', asOf: '第1章' } },
    { label: '链：沈砚→韩铮', params: { command: 'path', from: '沈砚', to: '韩铮', asOf: '第1章' } },
    { label: '别名 铮娃', params: { command: 'search', q: '铮娃' } },
    { label: '别名 沈队', params: { command: 'search', q: '沈队' } },
    { label: '别名 步行街', params: { command: 'search', q: '步行街' } },
    {
        label: '韩铮 --all（作者侧事实）',
        params: { command: 'query', entity: '韩铮', asOf: '第1章', visibility: 'all' },
    },
    { label: '序章章面', params: { command: 'query', chapter: '序章', asOf: '序章' } },
    { label: '第12章章面', params: { command: 'query', chapter: '第12章', asOf: '第12章' } },
    { label: '鬼族@序章（防剧透）', params: { command: 'query', entity: '鬼族', asOf: '序章' } },
    { label: '鬼族 全书', params: { command: 'query', entity: '鬼族' } },
    { label: '魔族@序章（伪装态被切）', params: { command: 'query', entity: '魔族', asOf: '序章' } },
    { label: '人族 2 跳邻域', params: { command: 'query', entity: '人族', depth: '2' } },
    { label: '链：鬼族→魔族', params: { command: 'path', from: '鬼族', to: '魔族' } },
    { label: '别名 恶鬼', params: { command: 'search', q: '恶鬼' } },
    { label: '虚面（词表命中第12章拍名）', params: { command: 'search', q: '虚面' } },
    { label: '没转 JSON 的 第7章', params: { command: 'query', chapter: '第7章' } },
    { label: '章名认不出', params: { command: 'query', chapter: '序章', asOf: '第12章·下' } },
];

const PAGE = `<!doctype html>
<html lang="zh"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>StoryGraph 测试台</title>
<style>
:root{--bg:#12141a;--fg:#e8ecf3;--mut:#8b95a7;--ln:#262b36;--ac:#5b9cf6;--ok:#3fb27f;--warn:#e6a23c;--bad:#e0655f;--card:#181b22}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.55 "Segoe UI","Microsoft YaHei",sans-serif}
h1{font-size:16px;margin:0 0 4px}small{color:var(--mut)}
.wrap{display:grid;grid-template-columns:330px 1fr;gap:14px;padding:14px;max-width:1500px;margin:0 auto}
.card{background:var(--card);border:1px solid var(--ln);border-radius:8px;padding:12px;margin-bottom:12px}
.card h2{font-size:13px;margin:0 0 8px;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
label{display:block;font-size:12px;color:var(--mut);margin:8px 0 3px}
input,select{width:100%;padding:7px 9px;background:#0e1015;color:var(--fg);border:1px solid var(--ln);border-radius:6px;font:inherit}
button{padding:7px 11px;background:#22283a;color:var(--fg);border:1px solid var(--ln);border-radius:6px;cursor:pointer;font:inherit}
button:hover{border-color:var(--ac)}button.go{background:var(--ac);color:#0b0e14;border-color:var(--ac);font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chips button{font-size:12px;padding:5px 8px}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:5px 7px;border-bottom:1px solid var(--ln);vertical-align:top}
th{color:var(--mut);font-weight:600}
.strip{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 10px}
.stat{background:#0e1015;border:1px solid var(--ln);border-radius:6px;padding:6px 10px;font-size:12px}
.stat b{display:block;font-size:18px;color:var(--ac)}
pre{background:#0e1015;border:1px solid var(--ln);border-radius:6px;padding:10px;overflow:auto;max-height:420px;font-size:12px}
.cli{font-family:Consolas,monospace;font-size:12px;background:#0e1015;border:1px dashed var(--ln);padding:6px 8px;border-radius:6px;word-break:break-all}
.note{color:var(--warn)}.sec{margin:14px 0 6px;font-size:12px;color:var(--mut)}
.tag{font-size:11px;padding:1px 6px;border-radius:10px;border:1px solid var(--ln);color:var(--mut)}
.tag.author-only{color:var(--warn);border-color:var(--warn)}.tag.to-reveal{color:#b06ae0;border-color:#b06ae0}
.tag.undecided{color:var(--ac);border-color:var(--ac)}
.hist{font-size:12px;color:var(--mut);cursor:pointer}.hist:hover{color:var(--fg)}
#out .card{overflow-x:auto}
#out table{display:block;overflow-x:auto}
.err{color:var(--bad)}
.dim{color:#5c6577}.tag.hit{color:var(--ok);border-color:#2d5c46}
.sc{font-variant-numeric:tabular-nums;color:var(--mut)}.sc.hi{color:var(--ok);font-weight:600}
.mb{display:inline-flex;flex-wrap:wrap;gap:3px;max-width:152px}
</style></head><body>
<div class="wrap">
  <div>
    <div class="card">
      <h1>StoryGraph 测试台</h1>
      <small>与 <code>GET /api/graph</code>·<code>tools/storygraph.mjs</code> 同一份引擎（只读）</small>
      <div id="meta" class="sec"></div>
    </div>
    <div class="card">
      <h2>查询参数</h2>
      <label>命令</label>
      <select id="command"><option value="query">query（实体／章）</option><option value="search">search</option>
        <option value="path">path</option><option value="stats">stats</option></select>
      <label>实体（--entity）</label><input id="entity" placeholder="鬼族／妖族／魔族">
      <label>章（--chapter）</label><input id="chapter" placeholder="序章／第1章／第12章">
      <label>词（--q）</label><input id="q" placeholder="恶鬼／狐妖／虚面">
      <label>起点／终点（--from → --to）</label>
      <div style="display:flex;gap:6px"><input id="from" placeholder="鬼族"><input id="to" placeholder="魔族"></div>
      <label>时间切片（--asOf）</label><input id="asOf" placeholder="序章／第6章／第12章">
      <label>邻域跳数（--depth）·可见档</label>
      <div style="display:flex;gap:6px"><select id="depth"><option>1</option><option>2</option></select>
        <select id="visibility"><option value="written">written（默认）</option><option value="all">--all</option></select></div>
      <label>项目根（--project）</label><input id="project" placeholder="留空＝默认">
      <div style="margin-top:10px"><button class="go" onclick="run()">运行</button>
        <button onclick="reset()">清空</button></div>
    </div>
    <div class="card"><h2>预设（点一下即跑）</h2><div class="chips" id="chips"></div></div>
    <div class="card"><h2>最近</h2><div id="hist"></div></div>
  </div>
  <div id="out"><div class="card"><h2>结果</h2><div class="sec">选一条预设或填参数后运行。</div></div></div>
</div>
<script>/*BOOT*/</script>
<script>
const PRESETS=${JSON.stringify(presets.map((one) => [one.label, one.params]))};
const IDS=["command","entity","chapter","q","from","to","asOf","depth","visibility","project"];
const V=()=>{const o={};for(const id of IDS){const el=document.getElementById(id);o[id]=el?el.value.trim():'';}return o;};
const S=(k,v)=>document.getElementById(k).value=v??'';
function reset(){for(const k of IDS)S(k,'');S('command','query');S('depth','1');S('visibility','written');}
function apply(p){reset();for(const[k,v]of Object.entries(p))S(k,v);}
function esc(s){return String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
function attr(s){return esc(s).replace(/"/g,'&quot;');}
/** 宽列截断：表格要一眼扫得下去（全文在 title 与下面那份原始 JSON 里）。 */
function cut(s,n){const t=String(s??'');return t.length>n?t.slice(0,n)+'…':t;}
function cell(s,n){return '<td title="'+attr(s)+'">'+esc(cut(s,n))+'</td>';}
/** matchedBy：带来源前缀的命中理由（id:／alias:／factKey:／via:…）；空就是没命中。 */
function mb(list){return (list&&list.length)?'<span class="mb">'+list.map(x=>'<span class="tag hit">'+esc(x)+'</span>').join('')+'</span>':'<span class="dim">—</span>';}
/** 相关性分：装载与排序都看它；70 分以上（种子本身与邻接）标绿。 */
function sc(n){const v=Number(n)||0;return '<span class="sc'+(v>=70?' hi':'')+'">'+v+'</span>';}
function chip(p){apply(p);run();}
function render(d){
  const s=d.slice;const out=[];
  out.push('<div class="strip">'+[['节点',s.nodes.length],['边',s.edges.length],['拍',s.beats.length],['台词',s.dialogues.length],['事实组',Object.keys(s.factsByEntity).length],['链路',s.routes.length],['挡下',s.stats.omitted],['耗时',d.ms+'ms']]
    .map(x=>'<div class="stat"><b>'+x[1]+'</b>'+x[0]+'</div>').join('')+'</div>');
  out.push('<div class="cli">'+esc(d.cli)+'</div>');
  out.push('<div class="sec">项目根：'+esc(d.projectRoot)+' · worldview 指针：'+esc(s.worldview||'（无）')+'</div>');
  const omitted=Object.entries(s.stats.omittedBy||{});
  if(omitted.length)out.push('<div class="note">挡下（stats.omittedBy）：'+omitted.map(([k,v])=>esc(k)+' '+v).join(' · ')+' ·（合计 '+s.stats.omitted+'，挡下的都是说不清为什么跟这次查询有关）</div>');
  else if(s.truncated)out.push('<div class="note">truncated=true 但 omittedBy 无分类计数（查的是 stats 模式或另有截断口）</div>');
  if(s.notes.length)out.push('<div class="note">notes：'+s.notes.map(esc).join(' ｜ ')+'</div>');
  if(s.nodes.length){out.push('<div class="sec">节点</div><table><tr><th>id</th><th>type</th><th>name</th><th>firstChapter</th><th>梗概</th><th>matchedBy</th><th>score</th></tr>'+
    s.nodes.map(n=>'<tr><td>'+esc(n.id)+'</td><td>'+esc(n.type)+'</td><td>'+esc(n.name)+'</td><td>'+esc(n.firstChapter)+'</td>'+cell(n.synopsis,30)+'<td>'+mb(n.matchedBy)+'</td><td>'+sc(n.score)+'</td></tr>').join('')+'</table>');}
  if(s.edges.length){out.push('<div class="sec">边（按类型）</div><table><tr><th>type</th><th>from</th><th>to</th><th>what</th><th>mode</th><th>章</th><th>via</th><th>specificity</th></tr>'+
    s.edges.map(e=>'<tr><td>'+esc(e.type)+'</td><td>'+esc(e.from)+'</td><td>'+esc(e.to)+'</td>'+cell(e.what,16)+'<td>'+esc(e.mode)+'</td><td>'+esc(e.chapter)+'</td><td>'+(e.via?'<span class="tag hit">'+esc(e.via)+'</span>':'<span class="dim">—</span>')+'</td><td>'+sc(e.specificity)+'</td></tr>').join('')+'</table>');}
  if(s.beats.length){out.push('<div class="sec">剧情拍</div><table><tr><th>章</th><th>拍</th><th>title</th><th>syn</th><th>actors</th><th>matchedBy</th><th>score</th></tr>'+
    s.beats.map(b=>'<tr><td>'+esc(b.chapter)+'</td><td>'+esc(b.id)+'</td><td>'+esc(b.title)+'</td>'+cell(b.syn,26)+cell(b.actors.join('、'),14)+'<td>'+mb(b.matchedBy)+'</td><td>'+sc(b.score)+'</td></tr>').join('')+'</table>');}
  if(s.dialogues.length){out.push('<div class="sec">台词</div><table><tr><th>章</th><th>拍</th><th>说话人</th><th>说给谁</th><th>台词</th><th>matchedBy</th><th>score</th></tr>'+
    s.dialogues.map(x=>'<tr><td>'+esc(x.chapter)+'</td><td>'+esc(x.beat)+'</td><td>'+esc(x.speaker)+'</td><td>'+esc(x.to)+'</td>'+cell(x.line,26)+'<td>'+mb(x.matchedBy)+'</td><td>'+sc(x.score)+'</td></tr>').join('')+'</table>');}
  for(const[k,v]of Object.entries(s.factsByEntity)){
    out.push('<div class="sec">事实 · '+esc(k)+'（'+v.length+' 条 · 命中 '+v.filter(f=>f.matchedBy.length>0).length+'）</div><table><tr><th>key</th><th>value</th><th>可见</th><th>matchedBy</th><th>score</th><th>cites 章位</th></tr>'+
      v.map(f=>'<tr><td>'+esc(f.key)+'</td>'+cell(f.value,28)+'<td><span class="tag '+f.visibility+'">'+f.visibility+'</span></td><td>'+mb(f.matchedBy)+'</td><td>'+sc(f.score)+'</td><td>'+esc(f.cites.map(c=>c.chapter+(c.beat?' '+c.beat:'')).join('、'))+'</td></tr>').join('')+'</table>');}
  if(s.routes.length){out.push('<div class="sec">链路</div>'+s.routes.map(r=>'<div class="cli">'+esc(r.from)+' → '+esc(r.to)+'（'+r.length+' 跳）: '+r.hops.map(h=>h.from+'-'+h.what+'-'+h.to).join(' ⇄ ')+': '+esc(r.from)+' → '+esc(r.to)+'</div>').join(''));}
  out.push('<div class="sec">原始 JSON</div><pre>'+esc(JSON.stringify(s,null,2))+'</pre>');
  document.getElementById('out').innerHTML='<div class="card"><h2>结果</h2>'+out.join('')+'</div>';
}
function pushHist(p){
  const box=document.getElementById('hist');
  const line=[p.command||'stats',p.entity&&('E'+p.entity),p.chapter&&('C'+p.chapter),p.q&&('Q'+p.q),p.asOf&&('@'+p.asOf)].filter(Boolean).join(' ');
  const div=document.createElement('div');div.className='hist';div.textContent='› '+line;div.onclick=()=>{apply(p);run();};
  box.prepend(div);while(box.children.length>12)box.lastChild.remove();
}
async function run(){const p=V();pushHist(p);
  const r=await fetch('/api/run',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p)});
  const d=await r.json();
  if(!r.ok){document.getElementById('out').innerHTML='<div class="card"><h2>结果</h2><div class="err">'+esc(d.error||r.status)+'</div></div>';return;}
  render(d);
}
(async()=>{
  const box=document.getElementById('chips');
  for(const[name,p]of PRESETS){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{apply(p);run();};box.append(b);}
  // ?preset=N：服务端已经把第 N 条读数渲进 window.__BOOT__（首屏即出）；万一没拿到就自己跑一次。
  const raw=new URLSearchParams(location.search).get('preset');
  const idx=raw===null?NaN:Number(raw);
  if(window.__BOOT__&&PRESETS[window.__BOOT__.idx]){apply(PRESETS[window.__BOOT__.idx][1]);pushHist(V());render(window.__BOOT__.data);}
  else if(Number.isInteger(idx)&&PRESETS[idx]){apply(PRESETS[idx][1]);run();}
  const m=await fetch('/api/meta').then(x=>x.json());
  document.getElementById('meta').textContent='实体 '+m.entities.length+' 个 · 章 '+m.chapters.join('、');
})();
</script></body></html>`;

/** `?preset=N` 的读数在返回 HTML 时就渲进 `window.__BOOT__`：页面首屏直接画，不必先等一次 fetch
 *  （也是为了「贴条链接重现某个读数」与截图验收：无头浏览器不等异步的结果）。拿不到就交空页，不碍点预设。 */
async function pageWithBoot(page, rawPreset) {
    const idx = rawPreset === null ? Number.NaN : Number(rawPreset);
    const preset = Number.isInteger(idx) ? presets[idx] : undefined;
    if (preset === undefined) {
        return page;
    }
    try {
        const data = runQuery({ ...preset.params }, await loadEngine());
        const json = JSON.stringify({ idx, data }).replace(/</g, '\\u003c');
        return page.replace('/*BOOT*/', `window.__BOOT__=${json};`);
    } catch {
        /* 读数没拿到就退成空页（点预设照样能跑） */
        return page;
    }
}

const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const send = (code, body, type = 'application/json; charset=utf-8') => {
        res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
        res.end(body);
    };
    try {
        if (url.pathname === '/' || url.pathname === '/index.html') {
            return send(200, await pageWithBoot(PAGE, url.searchParams.get('preset')), 'text/html; charset=utf-8');
        }
        const engine = await loadEngine();
        if (url.pathname === '/api/meta') {
            const inputs = readInputs(engine, path.resolve(process.env.SG_PROJECT || 'D:/Work/Git/小说创作'));
            return send(
                200,
                JSON.stringify({
                    entities: inputs.facts.filter((f) => f.type !== 'ruleset').map((f) => f.id),
                    rulesets: inputs.facts.filter((f) => f.type === 'ruleset').map((f) => f.id),
                    chapters: inputs.chapters.map((c) => c.chapter),
                })
            );
        }
        if (url.pathname === '/api/run' && req.method === 'POST') {
            let text = '';
            req.on('data', (chunk) => {
                text += chunk;
                if (text.length > 64 * 1024) {
                    req.destroy();
                }
            });
            req.on('end', async () => {
                try {
                    const params = text === '' ? {} : JSON.parse(text);
                    return send(200, JSON.stringify(runQuery(params, engine)));
                } catch (error) {
                    return send(400, JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
                }
            });
            return undefined;
        }
        return send(404, JSON.stringify({ error: `没有这个路径：${url.pathname}` }));
    } catch (error) {
        return send(500, JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
    }
});

server.listen(port, '127.0.0.1', () => {
    console.log(`StoryGraph 测试台 → http://127.0.0.1:${port}`);
    console.log(`项目根：${process.env.SG_PROJECT || 'D:/Work/Git/小说创作'}（改：SG_PROJECT=… 或页面上填 --project）`);
});
