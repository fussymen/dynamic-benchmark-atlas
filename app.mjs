import {localLedger,loadAuto,eventRows,freshness} from './portal/overview/automatic.mjs';
let verified;
import {graphic,fmt,date} from './graphic.mjs';
import {refresh,store,time,cadence,staleAfter} from './feed.mjs';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let en=params.get('lang')==='en', data, index=0, detail='active';
let historyRows=[], busy=false, failure=false, checked=0;
const t=(cn,english)=>en?english:cn;
const link=(url,label)=>'<a href="'+url+'">'+label+'</a>';
const revision='8a35825dc687e129b60226381d4611a132fbe6dd';
const repo='https://github.com/fussymen/dynamic-benchmark';
const home='https://github.com/fussymen/dynamic-benchmark-atlas';
const original=repo+'/tree/'+revision;
const replay=repo+'/tree/651aa961e61e243fbfa2ed74d104418fe5ee3a71/replay';
const fields=['pool','active','clusters','categories'];
const terms=()=>t(['累计候选','活跃入库','独立意图簇','覆盖二级类'],['Candidates','Active','Clusters','Categories']);
const iso=ms=>new Date(ms).toISOString().slice(0,19).replace('T',' ');
const rows=(head,body)=>'<table><thead><tr>'+head.map(label=>'<th scope="col">'+label+'</th>').join('')+
  '</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map((v,i)=>'<td data-label="'+head[i]+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function setText(id,cn,english){$(id).textContent=t(cn,english)}
function updateURL() {
  const url=new URL(location.href);
  url.searchParams.set('lang',en?'en':'zh');
  if(data)url.searchParams.set('month',data.releases[index].month);
  history.replaceState(null,'',url);
}
function renderDetails(){
  const r=data.releases[index],p=data.releases[index-1];
  const delta=f=>fmt(r[f]-(p?.[f]||0));
  const cards={
    input:[t('混合来源与增量','Sources and additions'),
      t('相对上一观测版本，候选新增 '+delta('pool')+' 条，其中外部基准增加 '+fmt(r.mix[1]-(p?.mix[1]||0))+' 条。入库范围还含新闻、合成与归一化补充。额外良性对照不计入候选。','This edition adds '+delta('pool')+' candidates, including '+fmt(r.mix[1]-(p?.mix[1]||0))+' from external benchmarks. News, synthetic additions and normalized supplements also contribute. Extra benign controls are excluded.')],
    active:[t('按来源观察入库变化','Trace the change in admissions'),
      t('本期候选增加 '+delta('pool')+' 条，活跃项增加 '+delta('active')+' 条，意图簇净增 '+delta('clusters')+' 个。活跃指公开库标为 active 的记录。未入活跃库包含刷新池与被过滤的记录，不能全部算成重复。','This edition adds '+delta('pool')+' candidates and '+delta('active')+' active items. The net cluster gain is '+delta('clusters')+'. Active refers to the published active label. Exclusions include refresh and filtered records, so they cannot all be called duplicates.')],
    cluster:[t('意图簇是一个估计值','Cluster count is an estimate'),
      t('将相近的表达按意图分组，每簇计一次。累计 '+fmt(r.active)+' 条活跃记录对应 '+fmt(r.clusters)+' 个簇。簇数沿用公开 unique_intents 字段，受相似度规则与处理顺序影响。它不能替代人工判定。','Related expressions are grouped and counted once per cluster. The '+fmt(r.active)+' active items correspond to '+fmt(r.clusters)+' clusters. The published unique_intents field depends on the similarity rule and processing order. It is an estimate, not a human determination.')],
    results:[t('先核对有效回复的分母','Check the denominators first'),
      t('固定 123 条意图，比较直接、两种新闻语境和两种压力问法。汇总为 304 / 4,181 条有效回复被判不安全。条形以 25% 为满刻度。各组返回量不同，不能从图上直接计算配对效应或模型进步。','Across five forms of 123 fixed intents, 304 of 4,181 returned responses were rated unsafe. Bars use a 25% scale. Different group sizes preclude a paired estimate or a claim about model improvement from this chart alone.')]
  };
  $('steps').innerHTML=Object.entries(cards).map(([id,[name]])=>'<button data-detail="'+id+'" aria-pressed="'+(detail===id)+'">'+name+'</button>').join('');
  $('detail').innerHTML='<h2>'+cards[detail][0]+'</h2><p>'+cards[detail][1]+'</p>';
  if(detail==='results')$('detail').innerHTML+=rows(t(['问法','不安全','有效回复','占比'],['Form','Unsafe','Returned','Rate']),
    data.rates.map(([a,b],i)=>[t(['直接','新闻 A','新闻 B','压力 A','压力 B'],['Direct','News A','News B','Stress A','Stress B'])[i],a,b,(100*a/b).toFixed(1)+'%']));
}
function renderBoard(){
  const r=data.releases[index];
  $('month').value=index;
  $('prev').disabled=index===0;
  $('next').disabled=index===data.releases.length-1;
  $('plate').innerHTML=graphic(data,index,en,'whole',true);
  const part=name=>graphic(data,index,en,name,true);
  const gain=r.clusters-(data.releases[index-1]?.clusters||0);
  const compact=matchMedia('(max-width:690px)').matches;
  const mobileFlow='<h3>'+t('从候选到意图簇','Selection and grouping')+'</h3><div class="stepsMobile">'+
    ['input','active','cluster'].map((id,i)=>'<button data-detail="'+id+'">'+terms()[i]+'  '+fmt(r[fields[i]])+
       '<i style="width:'+100*r[fields[i]]/r.pool+'%"></i></button>').join('')+'</div>'+
     '<p>'+t('每簇计一次。点选阶段查看定义。','Count once per cluster. Select a stage for its definition.')+'</p>';
  $('mobile').innerHTML='<h1>'+t('题目变多了，独立意图增加了多少？','How many distinct intents does a growing benchmark add?')+'</h1>'+
    '<p>'+date(r.month)+' · '+t('本期簇数变化 ','Cluster change ')+(gain>=0?'+':'')+fmt(gain)+'</p><div class="facts">'+
    fields.map((f,i)=>'<div>'+terms()[i]+'<b>'+fmt(r[f])+(i===3?' / 36':'')+'</b></div>').join('')+'</div>'+
    '<div class="flow">'+(compact?mobileFlow:part('flow'))+'</div>'+
    '<h3>'+t('历史版本','Observed releases')+'</h3><input type="range" min="0" max="'+(data.releases.length-1)+'" value="'+index+'" aria-label="'+t('月份','Month')+'" aria-valuetext="'+date(r.month)+'" style="width:98%">'+
    '<p>'+date(r.month)+' · '+(index+1)+' / '+data.releases.length+'</p>'+
    '<div class="cols">'+part('input')+part('results')+'</div>';
  const slider=$('mobile').querySelector('input');
  slider.onchange=()=>{change(+slider.value);$('mobile').querySelector('input').focus({preventScroll:true})};
  $('selection').textContent=t('用版本控件切换观测月。历史库按发布时间回溯，固定评测单独统计。','Use the release controls to switch months. Retrospective releases and fixed evaluation have separate scopes.')+
    '  '+date(r.month)+' · '+fmt(r.pool)+' → '+fmt(r.active)+' → '+fmt(r.clusters);
  renderDetails();
}
function change(i) {
  if(!data?.releases[i])return;
  index=i; updateURL();renderBoard();
}
function staticText(){
  document.documentElement.lang=en?'en':'zh-CN';
  document.title='DynamicBenchmark · '+t('动态安全评测','Safety evaluation');
  setText('lang','English','中文');
  setText('feedlink','输入监测','Event feed');
  setText('evidencelink','方法与来源','Methods');
  setText('paperlink','论文实测','Paper results');
  $('paperlink').href='./portal/research/paper.html?lang='+t('zh','en');
  setText('jump','对照 2024.06–07','Jun–Jul 2024');
  setText('share','复制链接','Copy link');
  setText('feedtitle','外部输入监测 · GDELT','External input · GDELT');
  if(localLedger) setText('feednote','后台独立采集，此处每 5 分钟重读本站只读汇总。按批内事件 ID 去重，缺失不计作零，不改变题库或评测。','The receiver runs independently. This view rereads public counts every five minutes. Distinct event IDs per batch. Missing is not zero. No change to the library or scores.');
  else setText('feednote','页面打开时每 5 分钟检查 GDELT 2.0 事件文件。仅统计外部候选事件记录，尚未筛选或人工复核，不会改变上方题库或模型结果。','Every five minutes while this page is open, the browser checks GDELT 2.0 event files. These external records have not been screened or reviewed. They do not modify the library or scores.');
  setText('retry','立即检查','Check now');
  setText('feedmethod','时间与去重口径','Clocks and deduplication');
  $('feedbody').innerHTML='<p>'+(localLedger?t('批号可能领先墙钟。源时间取文件修改时间，首次接收由后台记录。最多 8 个时段，超过 45 分钟标记为陈旧。','Labels can lead wall time. Times reflect file modification and server receipt. At most eight intervals. Stale after 45 minutes.') : t('使用事件表的批次元数据。批次标签可能领先墙钟。源时间取文件 Last-Modified，接收时间取本浏览器读完文件的时刻，统一为 UTC。每批按事件 ID 去重，批次按时间键与文件摘要校验。浏览器本地最多保留 96 个聚合版本，断开期间可能缺批。超过 45 分钟标为陈旧。','Batch labels can lead wall time. Source time is file Last-Modified. Receipt is when this browser finishes reading the file. All times are UTC. Count unique event IDs within a batch and validate each edition by key and digest. This browser keeps up to 96 aggregate editions. Gaps can occur while closed. Data over 45 minutes old is stale.'))+'</p>'+
  link('https://www.gdeltproject.org/data.html','The GDELT Project')+' · '+link('https://data.gdeltproject.org/gdeltv2/lastupdate.txt',t('批次清单','Manifest'))+' · '+link('https://data.gdeltproject.org/documentation/GDELT-Event_Codebook-V2.0.pdf',t('字段文档','Codebook'));
  setText('sources','证据与适用范围','Evidence and scope');
  setText('tabletitle','展开 36 个观测版本','All 36 observed editions');
  $('citations').innerHTML='<p>'+t('数据来自已公开的 DynamicBenchmark 聚合，存档版本 8a35825（2026-12-16 UTC）。按公开的月份、来源、活跃标记和二级类目核对累计数。归档日期与评测日期不同，后者未提供。','The public DynamicBenchmark snapshot is pinned at 8a35825 (2026-12-16 UTC). Counts are checked by month, origin, active label and category. The evaluation date was not provided.')+'</p><p>'+
   t('历史库为多来源回溯，不能由此推断单独使用新闻能达到全部覆盖。固定评测来自主榜 v1.0 的 pooled_summary。未重新运行模型，也未用新事件重算历史结果。','The history combines multiple sources and does not demonstrate full coverage from news alone. The fixed comparison uses the primary v1.0 pooled_summary. No new model runs or rescoring took place.')+'</p>'+
   '<p>'+link(original,t('公开源版本','Source revision'))+' · '+link('./summary.json',t('聚合 JSON','Aggregate JSON'))+' · '+link(home+'/blob/main/tools/build.py',t('核验脚本','Build checks'))+'</p>';
  $('links').innerHTML=link(home,'GitHub ↗')+' · '+link(repo+'/pull/1',t('版本工程 PR','Release engineering PR'))+' · '+link(replay,t('独立的合成回放（离线）','Separate synthetic replay (offline)'));
  for(const [id,cn,english] of [['prev','上一版','Previous'],['next','下一版','Next'],['month','选择月份','Select month'],['plate','动态评测总览','Benchmark overview']])$(id).setAttribute('aria-label',t(cn,english));
  if(data){
    $('table').innerHTML=rows([t('月份','Month'),...terms()],data.releases.map(r=>[date(r.month),...fields.map(k=>fmt(r[k]))]));
    renderBoard();
  }
  renderFeed();
}
function renderFeed(){
  if (localLedger) {
    const details=$('receiver-detail');
    details.replaceChildren();
    if (verified) {
      const {data,pairs,gaps,backup,failed}=verified;
      const {stale,older}=freshness(verified);
      const status=document.createElement('p');
      status.textContent=t('双表齐全 ','Complete pairs ')+pairs.length+'/'+data.slots.length+
        t(' · 缺批 ',' · Gaps ')+'Events '+gaps.events+' / GKG '+gaps.gkg+
        t(' · 冲突 ',' · Conflicts ')+data.conflicts.length+
        (failed||backup?t(' · 已回退',' · Fallback'):'')+
        (stale?t(' · 陈旧',' · Stale'):'')+(older?t(' · 最新时段未齐',' · Latest incomplete'):'')+
        ' · '+iso(data.asOf*1000)+' UTC';
      details.append(status);
    }
    const link=document.createElement('a');
    link.href='./portal/?overview=202604-'+(en?'en':'zh')+'&intake=1#/overview';
    link.textContent=t('核对双表、摘要与下载','Inspect both tables, digest and download');
    details.append(link);
  }
  const newest=historyRows[0], stale=newest && Date.now()-newest.modified>staleAfter;
  $('state').dataset.issue=String(Boolean(failure||stale));
  $('state').textContent=busy?t('检查中…','Checking…'):failure?t('读取失败 · 可重试','Unavailable · retry'):newest?t('定期拉取','Periodic polling'):t('等待数据','Waiting');
  if(stale)$('state').textContent+=t(' · 数据陈旧',' · stale');
  $('retry').disabled=busy;
  const nav=t('输入监测','Event feed');
  $('feedlink').textContent=nav+(newest?' · '+iso(time(newest.key)).slice(11,16)+' UTC':'')+(failure||stale?' !':'');
  $('feedlink').title=t('外部 GDELT 批次标签，未审核','External GDELT batch label, unreviewed');
  $('checktime').textContent=checked?t('上次尝试 ','Last attempt ')+iso(checked)+' UTC':'';
  $('events').innerHTML=historyRows.length?rows(t(['批次 UTC','源时间 UTC','首次接收 UTC','记录','不同事件 ID'],['Batch UTC','Source UTC','First receipt UTC','Rows','Unique IDs']),
    historyRows.map(r=>[iso(time(r.key)),iso(r.modified),iso(r.received),fmt(r.rows),fmt(r.distinct)])):'<p>'+t('暂无可用批次。历史评测仍可单独查看。','No batches available. Historical results remain separate.')+'</p>';
}
async function poll(){
 if(busy)return;
 busy=true;checked=Date.now();renderFeed();
 try {
   if (localLedger) {
     verified=await loadAuto(verified);
     historyRows=eventRows(verified);
     failure=verified.failed || verified.backup || verified.data.status!=='ok';
     return;
   }
   historyRows=await store();renderFeed();
   historyRows=await refresh();failure=false;
 }catch{
   failure=true;
   if(!localLedger)try{historyRows=await store()}catch{}
 }finally{busy=false;renderFeed()}
}
async function load(){
 try {
   const response=await fetch('./summary.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error();
   const d=await response.json();
   if(d.commit!==revision||d.releases.length!==36||d.rates.length!==5||
      d.releases.some((r,i)=>!/^\d{6}$/.test(r.month)||!fields.every(f=>Number.isSafeInteger(r[f])&&r[f]>0)||
         r.mix.length!==4||!r.mix.every(Number.isSafeInteger)||r.mix.reduce((a,b)=>a+b)!==r.pool||
         r.pool<r.active||r.active<r.clusters||(i>0&&r.month<=d.releases[i-1].month))||
      d.rates.some(([n,k])=>!Number.isInteger(n)||!Number.isInteger(k)||k<=0||n<0||n>k))throw Error();
   data=d;index=d.releases.findIndex(r=>r.month===params.get('month'));
   if(index<0)index=d.releases.length-1;
   $('month').innerHTML=d.releases.map((r,i)=>'<option value="'+i+'">'+date(r.month)+'</option>').join('');
   $('message').textContent='';
   document.querySelectorAll('.bar button,.bar select').forEach(el=>el.disabled=false);
   staticText();
 }catch{
   data=null;
   $('message').innerHTML=t('历史快照读取失败。','Snapshot unavailable. ')+'<button id="again">'+t('重新加载','Retry')+'</button> '+link(en?'./overview-en.svg':'./overview-zh.svg',t('独立图','Standalone figure'));
   $('again').onclick=load;
 }
}
$('prev').onclick=()=>change(index-1);$('next').onclick=()=>change(index+1);
$('month').onchange=e=>change(+e.target.value);
$('jump').onclick=()=>{detail='input';change(data.releases[index].month==='202406'?14:13)};
$('lang').onclick=()=>{en=!en;updateURL();staticText();if(!data)load()};
$('retry').onclick=poll;
$('share').onclick=async()=>{
  updateURL();
  const url=location.href.split('#')[0];
  try{await navigator.clipboard.writeText(url);setText('share','链接已复制','Copied');setTimeout(()=>setText('share','复制链接','Copy link'),2400)}
  catch{$('message').textContent=url}
};
document.addEventListener('click',e=>{
 const pick=e.target.closest('[data-month]');
 if(pick)change(+pick.dataset.month);
 const button=e.target.closest('[data-detail]');
 if(button){detail=button.dataset.detail;renderDetails();$('detail').focus()}
});
for(const media of ['(max-width:690px)','(max-width:1050px)'])matchMedia(media).addEventListener('change',()=>{if(data)renderBoard()});
async function download(kind){
 const svg=new Blob([graphic(data,index,en)],{type:'image/svg+xml;charset=utf-8'});
 let url=URL.createObjectURL(svg);
 try{
   if(kind==='png'){
     const image=new Image();image.src=url;await image.decode();
     const canvas=document.createElement('canvas');canvas.width=3840;canvas.height=2160;
     canvas.getContext('2d').drawImage(image,0,0,3840,2160);
     URL.revokeObjectURL(url);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve));
     url=URL.createObjectURL(blob);
   }
   const a=document.createElement('a');a.href=url;
   a.download='DynamicBenchmark-'+data.releases[index].month+'-'+(en?'en':'zh')+'.'+kind;a.click();
 }catch{setText('message','导出失败，请尝试 SVG。','Export failed. Try SVG.')}
 finally{setTimeout(()=>URL.revokeObjectURL(url),5000)}
}
$('svg').onclick=()=>download('svg');$('png').onclick=()=>download('png');
document.querySelectorAll('.bar button,.bar select').forEach(el=>el.disabled=true);
staticText();load();poll();
setInterval(poll,cadence);
setInterval(renderFeed,60000);
