/* Muse-first Personal Agent runtime for Lego OS (Kai).
 * Routes all voice conversation, text turns, and local OS service connectors
 * directly through the paired Muse Gadget bridge.
 */
(function(){
 const call=(path,p)=>ModelCenter.call(path,p),baseAPI=api;
 api=async function(path,p){
  if(path==='voice-config')return call('voice/config',p);
  if(path==='speech-asr'||path==='speech-tts'){
   const r=await call('voice/'+path.slice(7),p);
   for(const field of ['url','urls'])if(r[field])r[field]=Array.isArray(r[field])?r[field].map(u=>u.startsWith('/api/models/')?ModelCenter.assetURL(u):u):r[field].startsWith('/api/models/')?ModelCenter.assetURL(r[field]):r[field];
   return r;
  }
  return baseAPI(path,p);
 };

 let museStatus=null, statusPollTimer=null;
 const museAutoSpeak=()=>localStorage.getItem('lego-muse-autospeak')!=='0';

 async function refreshMuseStatus(redraw=false){
  try{
   const r=await fetch('/api/personal-agent/status',{cache:'no-store'});
   if(r.ok)museStatus=await r.json();
  }catch{}
  if(redraw&&typeof renderOS==='function'&&osData)renderOS();
  return museStatus;
 }
 function statusLabel(){
  if(!museStatus)return 'Muse 连接设置';
  if(museStatus.connected)return 'Muse 已连接'+(museStatus.museName?' · '+museStatus.museName:'');
  if(museStatus.bridgeRunning&&!museStatus.paired)return 'Muse 配对中…';
  if(museStatus.bridgeRunning)return 'Muse 连接中…';
  if(museStatus.paired&&museStatus.tokenConfigured)return 'Muse 待启动';
  return 'Muse 待配对';
 }

 function connectorChips(tools){
  const names={
   'lego.get_weather':'实时天气','lego.get_news':'实时新闻','lego.read_news':'新闻正文',
   'lego.search_videos':'视频搜索','lego.play_video':'视频播放','lego.youtube_status':'观看进度',
   'lego.get_calendar':'本地日程','lego.pomodoro':'番茄时钟','lego.budget':'旅行预算',
   'lego.os_control':'OS 控制','lego.list_services':'服务清单',
  };
  const list=(tools?.length?tools:Object.keys(names)).filter(k=>names[k]);
  return list.map(k=>`<span style="display:inline-block;padding:2px 8px;margin:2px 4px 2px 0;border-radius:999px;background:rgba(255,255,255,.12);font-size:12px">${esc(names[k])}</span>`).join('');
 }

 async function openMuseSetup(){
  clearInterval(statusPollTimer);statusPollTimer=null;
  modal('Muse 语音助手与本地连接器','<p>正在读取 Muse 本地桥接状态…</p>');
  const st=await refreshMuseStatus(false);
  if(!$('#modal')?.open)return;
  const stateBadge=st?.connected
   ?'<strong style="color:#7ef2a6">● 已连接 Muse 云端（语音对话 + 本地 OS 连接器全部接管）</strong>'
   :st?.bridgeRunning&&!st?.paired
    ?`<strong style="color:#ffd166">● 蓝牙配对窗口已开启</strong>${st.pairingDeviceName?`<br>请在手机 Muse App 选择设备：<code>${esc(st.pairingDeviceName)}</code>`:'<br>正在启动蓝牙广播…'}`
    :st?.bridgeRunning
     ?'<strong style="color:#ffd166">● Muse 桥接运行中，正在连接云端…</strong>'
     :st?.paired&&st?.tokenConfigured
      ?'<span>○ 已配对，点击下方启动桥接</span>'
      :'<span>○ 尚未完成 Muse SDK Token 配置或手机配对</span>';

  modal('Muse 语音助手与本地连接器',`
   <div class="notice" id="muse-live-status">${stateBadge}</div>
   <ul style="margin:8px 0;padding-left:18px;font-size:13px;line-height:1.6">
    <li>macOS 适配器：${st?.adapterInstalled?'已安装':'未安装'} · 原生蓝牙驱动：${st?.nativeBuilt?'已编译':'未编译'}</li>
    <li>SDK Token：${st?.tokenConfigured?'已安全保存 (.env 0600)':'未填写'} · 手机配对：${st?.paired?'已配对':'未配对'}</li>
    <li>语音模式：Muse 原生语音（WAV → Muse → 原声 MP3）</li>
   </ul>
   <div style="margin:8px 0"><small>已对接本地 OS 连接器：</small><div style="margin-top:4px">${connectorChips(st?.tools)}</div></div>
   <form id="muse-setup-form">
    <label>Muse SDK Token（在 <a href="https://gadgets.muse.ai/settings/sdk-tokens" target="_blank" rel="noopener">gadgets.muse.ai/settings/sdk-tokens</a> 获取）
     <input name="token" type="password" autocomplete="off" placeholder="${st?.tokenConfigured?'已保存（留空保留现有 Token）':'粘贴你的 Muse SDK Token'}">
    </label>
    <label><input name="autoSpeak" type="checkbox" ${museAutoSpeak()?'checked':''}>自动播放 Muse 原声回复</label>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
     <button type="submit" class="primary">保存 Token</button>
     <button type="button" id="muse-btn-pair">${st?.paired?'重新连接 Muse':'开始蓝牙配对 (10 分钟)'}</button>
     ${st?.bridgeRunning?'<button type="button" id="muse-btn-stop">停止桥接</button>':''}
     ${st?.connected?'<button type="button" id="muse-btn-test">发送联调测试给 Muse</button>':''}
    </div>
    <p id="muse-setup-msg" role="status" style="margin-top:8px"></p>
   </form>
   <details style="margin-top:10px"><summary>手机配对步骤</summary>
    <ol style="font-size:13px;line-height:1.6;padding-left:18px">
     <li>在上方填入你的 Muse SDK Token 并点击「保存 Token」。</li>
     <li>点击「开始蓝牙配对」，允许 macOS 蓝牙权限，等待下方出现 <code>MuseGadgetXXXXXX</code> 设备名。</li>
     <li>打开手机 Muse App → Settings → Devices → Add Device，选择对应的 <code>MuseGadgetXXXXXX</code>，同意提示后选 <strong>Use current connection</strong>。</li>
     <li>配对完成后状态会自动变为「已连接 Muse 云端」，即可直接语音/文字对话并操控天气、新闻、视频与全部本地服务。</li>
    </ol>
   </details>
  `);

  const form=$('#muse-setup-form'), out=$('#muse-setup-msg');
  const postSetup=async payload=>{
   const r=await fetch('/api/personal-agent/muse-setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const d=await r.json();
   if(!r.ok)throw Error(d.error||'操作失败');
   museStatus=d;
   if(typeof renderOS==='function'&&osData)renderOS();
   return d;
  };
  form.elements.autoSpeak.onchange=()=>{localStorage.setItem('lego-muse-autospeak',form.elements.autoSpeak.checked?'1':'0');out.textContent='已更新自动播报设置。';};
  form.onsubmit=async e=>{
   e.preventDefault();
   localStorage.setItem('lego-muse-autospeak',form.elements.autoSpeak.checked?'1':'0');
   const val=form.elements.token.value.trim();
   if(!val){out.textContent='设置已保存。';return;}
   out.textContent='正在安全保存 Token…';
   try{
    await postSetup({action:'save-token',token:val});
    form.elements.token.value='';
    await openMuseSetup();
   }catch(err){out.textContent='保存失败：'+err.message;}
  };
  const pairBtn=$('#muse-btn-pair');
  if(pairBtn)pairBtn.onclick=async()=>{
   pairBtn.disabled=true;
   out.textContent=st?.paired?'正在启动 Muse 桥接…':'正在启动蓝牙配对窗口…';
   try{
    const val=form.elements.token.value.trim();
    if(val)await postSetup({action:'save-token',token:val});
    await postSetup({action:st?.paired?'start':'pair'});
    await openMuseSetup();
   }catch(err){out.textContent=err.message;pairBtn.disabled=false;}
  };
  const stopBtn=$('#muse-btn-stop');
  if(stopBtn)stopBtn.onclick=async()=>{
   stopBtn.disabled=true;
   try{await postSetup({action:'stop'});await openMuseSetup();}
   catch(err){out.textContent=err.message;stopBtn.disabled=false;}
  };
  const testBtn=$('#muse-btn-test');
  if(testBtn)testBtn.onclick=async()=>{
   closeModal();
   if(typeof osAskModel==='function')await osAskModel('帮我查一下今天的天气和最新科技新闻');
  };
  if(st?.bridgeRunning&&!st?.connected){
   statusPollTimer=setInterval(async()=>{
    if(!$('#modal')?.open){clearInterval(statusPollTimer);statusPollTimer=null;return;}
    const next=await refreshMuseStatus(false);
    const box=$('#muse-live-status');
    if(!box||!next)return;
    if(next.connected){clearInterval(statusPollTimer);statusPollTimer=null;await openMuseSetup();}
    else if(next.pairingDeviceName){box.innerHTML=`<strong style="color:#ffd166">● 蓝牙配对窗口已开启</strong><br>请在手机 Muse App 选择设备：<code>${esc(next.pairingDeviceName)}</code>`;}
   },2000);
  }
 }
 configureVoice=openMuseSetup;

 if(typeof osAskModel!=='function')return;
 void refreshMuseStatus(true);
 setInterval(()=>{if(!document.hidden&&osData)void refreshMuseStatus(false);},12000);

 let token=0, shown=null, trace=[], controller=null, notice='';
 let externalHistory=[], pendingReset=false, liveDraft='', liveAsrRec=null;
 const USAGE_KEY='lego-os-usage-log';
 let usageLog=[];
 try{usageLog=JSON.parse(localStorage.getItem(USAGE_KEY)||'[]');if(!Array.isArray(usageLog))usageLog=[];}catch{usageLog=[];}

 function recordUsage(action,target,detail=''){
  const t=String(target||'').trim().slice(0,60);
  if(!action||!t)return;
  usageLog.push({at:new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'}),action:String(action).slice(0,24),target:t,...(detail?{detail:String(detail).slice(0,80)}:{})});
  usageLog=usageLog.slice(-24);
  try{localStorage.setItem(USAGE_KEY,JSON.stringify(usageLog));}catch{}
 }

 const trackedNav=osNavigate;
 osNavigate=function(page,keepVoice){
  if(page&&page!=='voice')recordUsage('navigate',page);
  return trackedNav(page,keepVoice);
 };
 const trackedLaunch=osLaunch;
 osLaunch=async function(id){
  const inst=osInstance(id);
  if(inst)recordUsage('open_service',inst.doc.name,inst.doc.template);
  return trackedLaunch(id);
 };

 function collectOSContext(){
  const activeInst=osPage==='app'&&osActive?osInstance(osActive):null;
  const newsInst=osInstalled().map(x=>osInstance(x.id)).find(i=>i&&['news','reddit'].includes(i.doc.template));
  const readIds=newsInst?.doc?.redditState?.read||[];
  const newsItems=newsInst?.s?.news?.items||[];
  const recentNewsRead=readIds.slice(-5).map(id=>newsItems.find(x=>x.id===id)?.title).filter(Boolean);
  const videoInst=osInstalled().map(x=>osInstance(x.id)).find(i=>i&&i.doc.template==='video');
  const recentVideoQueries=videoInst?.s?.videoQuery?[videoInst.s.videoQuery]:[];
  return {
   page:osPage||'home',
   orientation:document.body?.dataset?.osOrientation||'portrait',
   activeService:activeInst?{id:activeInst.release.sourceId,name:activeInst.doc.name,template:activeInst.doc.template}:null,
   recentUsage:usageLog.slice(-10),
   recentNewsRead,
   recentVideoQueries,
  };
 }

 function clearPreviousTurn(inputText='',{redraw=false}={}){
  shown=null;trace=[];notice='';
  liveDraft=String(inputText||'');
  window.LegoBudget?.clearCard();
  window.LegoSessionSurfaces?.reset();
  osVoiceState.answer='';
  osVoiceState.error='';
  osVoiceState.audio=null;
  osVoiceState.audioParts=[];
  osVoiceState.transcript=liveDraft;
  window.KaiFocus?.resetScroll();
  if(redraw)renderOS();
 }

 function syncLiveInput(text){
  const trimmed=String(text||'');
  liveDraft=trimmed;
  const hadPrior=Boolean(osVoiceState.answer||osVoiceState.error||shown||trace.length||notice||window.LegoBudget?.agentCard()||window.LegoSessionSurfaces?.agentCard());
  if(trimmed.trim()&&hadPrior){
   clearPreviousTurn(trimmed,{redraw:true});
   return;
  }
  if(!osVoiceState.busy&&!osVoiceState.answer){
   osVoiceState.transcript=trimmed;
   const el=$('.kai-hud .kai-user');
   if(el){
    el.textContent=trimmed;
    el.hidden=!trimmed.trim();
   }
  }
 }

 function stopBrowserAsr(){
  if(liveAsrRec){try{liveAsrRec.onresult=null;liveAsrRec.onerror=null;liveAsrRec.stop();}catch{}liveAsrRec=null;}
 }
 function startBrowserAsr(){
  stopBrowserAsr();
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return;
  try{
   const rec=new SR();
   rec.lang='zh-CN';rec.continuous=true;rec.interimResults=true;
   rec.onresult=ev=>{
    if(osVoiceState.answer)return;
    let combined='';
    for(let i=ev.resultIndex;i<ev.results.length;i++)combined+=ev.results[i][0]?.transcript||'';
    const heard=combined.trim();
    if(heard){
     osVoiceState.transcript=heard;
     const el=$('.kai-hud .kai-user');
     if(el){el.textContent=heard;el.hidden=false;}
    }
   };
   rec.onerror=()=>{};
   rec.start();
   liveAsrRec=rec;
  }catch{}
 }

 async function externalTurn(text,signal,{onPartial,voiceWav,onTranscript,onTool,onUI,resetSession}={}){
  const messages=[...externalHistory,{role:'user',content:text}];
  const response=await fetch('/api/personal-agent/turn',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({messages,stream:true,osContext:collectOSContext(),...(voiceWav?{voiceWav}:{}),...(resetSession?{resetSession:true}:{})}),
   signal
  });
  if(response.status===404)return {state:'unavailable',provider:'Muse'};
  if(!response.ok)throw Error('Muse 连接未能确认，请重试。');
  if(!response.headers.get('Content-Type')?.includes('application/x-ndjson'))return response.json();
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer='';
  try{
   for(;;){
    const part=await reader.read();
    if(part.done)break;
    buffer+=part.value;
    let i;
    while((i=buffer.indexOf('\n'))>=0){
     const line=buffer.slice(0,i).trim();
     buffer=buffer.slice(i+1);
     if(!line)continue;
     const record=JSON.parse(line);
     if(record.state==='transcript'){onTranscript?.(record.transcript);continue;}
     if(record.state==='tool'){onTool?.(record);continue;}
     if(record.state==='ui'){onUI?.(record.action);continue;}
     if(record.state==='partial'){onPartial?.(record);continue;}
     return record;
    }
   }
  }finally{await reader.cancel().catch(()=>{});}
  return {state:'uncertain',provider:'Muse'};
 }

 function videoList(feed,platform='youtube'){
  const isBili=platform==='bilibili'||feed.platform==='bilibili';
  const icon=isBili?'/app-icons/bilibili.svg':'/app-icons/youtube-mark.svg';
  const heading=isBili?'Bilibili 视频':(feed.ranking==='recent_popular'?'近 7 天热门':'GlassTube 视频');
  const items=(feed.items||[]);
  return `<section class="kai-a2ui-card agent-video-list" data-kai-card="interactive" aria-label="${esc(heading)}">
   <header class="kai-card-head"><span class="kai-card-brand"><img src="${icon}" alt="" width="24" height="24"><b>${esc(heading)}</b></span><small>${items.length} 条</small></header>
   <div class="kai-video-items">
   ${items.map(item=>`<button type="button" class="kai-video-row" data-agent-video="${esc(item.id)}" data-agent-platform="${esc(isBili?'bilibili':'youtube')}" aria-label="开始观看 ${esc(item.title)}">
    ${item.media?.images?.[0]?`<img src="${safeUrl(item.media.images[0])}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<span class="kai-thumb-empty">▶</span>'}
    <span class="kai-video-meta"><strong>${esc(item.title)}</strong><small>${esc(item.author||'')}</small></span></button>`).join('')||'<p class="kai-card-empty">这次没有匹配的视频。</p>'}
   </div></section>`;
 }

 function weatherCard(data,serviceId){
  const cur=data.current||{}, loc=data.location?.name||'天气', days=data.forecastDays||[];
  const cond=String(cur.condition||'多云');
  const hr=Number(String(cur.time||'').slice(11,13));
  const mood=/雷|暴雨|大雨|雨/.test(cond)?'storm':(Number.isFinite(hr)&&(hr>=19||hr<6))?'night':(Number.isFinite(hr)&&hr>=16)?'evening':'day';
  return `<section class="kai-a2ui-card kai-a2ui-weather s1-sky" data-mood="${mood}" data-kai-card="${serviceId?'interactive':'static'}" ${serviceId?'':'tabindex="0"'} aria-label="${esc(loc)} 实时天气">
   ${mood!=='night'?'<div class="s1-cloud-mist"></div>':''}
   <header class="kai-card-head">
    <div><b>${esc(loc)}</b><small>${esc(cond)}</small></div>
    ${serviceId?`<button type="button" class="kai-card-pill" data-agent-open-service="${esc(serviceId)}">打开天气 ›</button>`:`<small>${esc(data.source||'Open-Meteo')}</small>`}
   </header>
   <div class="kai-weather-hero">
    <strong class="kai-weather-temp">${cur.tempC!=null?esc(Math.round(Number(cur.tempC))):'—'}<sup>°C</sup></strong>
    <div class="kai-weather-meta">
     <span>体感 ${cur.feelsLikeC!=null?esc(Math.round(Number(cur.feelsLikeC)))+'°':'—'} · 湿度 ${cur.humidityPct!=null?esc(cur.humidityPct)+'%':'—'}</span>
     <span>风速 ${cur.windKmh!=null?esc(cur.windKmh)+' km/h':'—'} · 紫外线 ${esc(cur.uvMax??'—')}</span>
    </div>
   </div>
   ${days.length?`<div class="kai-weather-days">${days.slice(0,3).map((d,idx)=>`<div class="kai-weather-day"><span>${idx===0?'今天':idx===1?'明天':esc(d.date.slice(5))}</span><span>${esc(d.condition)}</span><b>${d.minC!=null?esc(Math.round(d.minC)):'—'}° / ${d.maxC!=null?esc(Math.round(d.maxC)):'—'}°</b></div>`).join('')}</div>`:''}
  </section>`;
 }

 function calendarCard(cal,serviceId){
  const items=cal?.todayCourses||[], tasks=cal?.pendingTasks||[];
  const wk=['','周一','周二','周三','周四','周五','周六','周日'][cal?.weekday||0]||'';
  return `<section class="kai-a2ui-card kai-a2ui-calendar" data-kai-card="${serviceId?'interactive':'static'}" ${serviceId?'':'tabindex="0"'} aria-label="今日日程">
   <header class="kai-card-head">
    <div><b>${esc((cal?.date||'').slice(5)||'今日')} ${esc(wk)} · 日程</b><small>${esc(cal?.source||'本地日程')}</small></div>
    ${serviceId?`<button type="button" class="kai-card-pill" data-agent-open-service="${esc(serviceId)}">打开日程 ›</button>`:''}
   </header>
   <div class="kai-cal-list">
    ${items.length?items.map(r=>`<div class="kai-cal-row"><span class="kai-cal-time"><b>${esc(r.start||'—')}</b>${r.end?`<small>${esc(r.end)}</small>`:''}</span><div class="kai-cal-info"><strong>${esc(r.title)}</strong>${r.location?`<small>${esc(r.location)}</small>`:''}</div></div>`).join(''):'<p class="kai-card-empty">今天没有安排的课程或日程</p>'}
   </div>
   ${tasks.length?`<div class="kai-cal-tasks"><small>待办事项（${tasks.length}）</small>${tasks.slice(0,3).map(t=>`<div class="kai-cal-task"><span>${esc(t.title)}</span><small>${esc(String(t.due||'').replace('T',' ').slice(5,16))}</small></div>`).join('')}</div>`:''}
  </section>`;
 }

 function newsCard(feed,serviceId){
  const items=(feed.items||[]).slice(0,6);
  return `<section class="kai-a2ui-card kai-a2ui-news" data-kai-card="interactive" aria-label="实时新闻">
   <header class="kai-card-head">
    <div><b>${esc(feed.source||'实时新闻')}</b><small>${items.length} 条精选</small></div>
    ${serviceId?`<button type="button" class="kai-card-pill" data-agent-open-service="${esc(serviceId)}">打开新闻 ›</button>`:''}
   </header>
   <div class="kai-news-list">
    ${items.map(item=>`<button type="button" class="kai-news-row" data-agent-news="${esc(item.id)}" data-agent-news-service="${esc(serviceId||'')}">
     <small>${esc(item.sourceName||item.subreddit||'新闻')}</small>
     <strong>${esc(item.title)}</strong>
    </button>`).join('')||'<p class="kai-card-empty">暂无新闻</p>'}
   </div>
  </section>`;
 }

 function contextCard(ctx){
  const ds=ctx?.datasources||[], usage=ctx?.client?.recentUsage||[];
  return `<section class="kai-a2ui-card kai-a2ui-context" data-kai-card="static" tabindex="0" aria-label="本地连接器与上下文">
   <header class="kai-card-head"><div><b>本地服务上下文</b><small>${esc(ctx?.now||'')}</small></div><small>${ds.length} 个数据源</small></header>
   <div class="kai-ds-list">
    ${ds.map(d=>`<div class="kai-ds-row"><strong>${esc(d.name)}</strong><small>${esc(d.source||d.template)}</small></div>`).join('')}
   </div>
   ${usage.length?`<div class="kai-cal-tasks"><small>最近使用记录</small>${usage.slice(-4).reverse().map(u=>`<div class="kai-cal-task"><span>${esc(u.target)}</span><small>${esc(u.at||u.action)}</small></div>`).join('')}</div>`:''}
  </section>`;
 }

 function datasourceCard(title,subtitle,items){
  return `<section class="kai-a2ui-card kai-a2ui-context" data-kai-card="static" tabindex="0" aria-label="${esc(title||'本地数据源')}">
   <header class="kai-card-head"><div><b>${esc(title||'本地数据源')}</b>${subtitle?`<small>${esc(subtitle)}</small>`:''}</div></header>
   <div class="kai-ds-list">
    ${(items||[]).map(x=>`<div class="kai-ds-row"><strong>${esc(x.title)}</strong>${x.meta?`<small>${esc(x.meta)}</small>`:''}</div>`).join('')||'<p class="kai-card-empty">暂无记录</p>'}
   </div>
  </section>`;
 }

 async function watchVideo(videoId,platform='youtube'){
  const item=shown?.video?.items?.find(x=>x.id===videoId);
  try{
   LegoHomeUI.closeVoice(false);
   if(platform==='bilibili'){
    await window.BilibiliService?.playById(videoId,item?.title||'');
    return;
   }
   if(shown?.id&&shown?.video&&item){
    await VideoHub.playFromAssistant(shown.id,shown.video,videoId);
   }else{
    await VideoHub.playDirect(videoId,item?.title||'');
   }
  }catch(e){notice=e.message;LegoHomeUI.showVoice();}
 }

 async function applyUIAction(action,runToken){
  if(!action||runToken!==token)return;
  const kind=action.type;
  if(kind==='weather_card'){
   shown={weather:action.weather,id:action.serviceId};
   if(action.serviceId&&action.raw?.result){
    const i=osInstance(action.serviceId);
    if(i){
     i.s.weather={...action.raw.result,location:action.raw.location};
     i.s.weatherSource=action.raw.source;
     i.s.status='ready';i.s.updatedAt=Date.now();
     if(action.setDefault&&action.raw.location){
      i.doc.runtimeConfig={...(i.doc.runtimeConfig||{}),lat:action.raw.location.lat,lon:action.raw.location.lon,locationName:action.raw.location.name,weatherMode:'live'};
      osData.userdata[action.serviceId]={...(osData.userdata[action.serviceId]||{}),weatherLocation:action.raw.location};
      persistOS();
     }
    }
   }
   renderOS();return;
  }
  if(kind==='calendar_card'){
   shown={calendar:action.calendar,id:action.serviceId};
   renderOS();return;
  }
  if(kind==='context_card'){
   shown={context:action.context};
   renderOS();return;
  }
  if(kind==='datasource_card'){
   shown={datasource:{title:action.title,subtitle:action.subtitle,items:action.items}};
   renderOS();return;
  }
  if(kind==='news_list'){
   shown={news:action.feed,id:action.serviceId};
   if(action.serviceId&&action.feed){
    const i=osInstance(action.serviceId);
    if(i){i.s.news=action.feed;i.s.status='ready';i.s.updatedAt=Date.now();}
   }
   renderOS();return;
  }
  if(kind==='video_list'){
   shown={id:action.serviceId,video:action.feed,platform:action.platform||'youtube'};
   renderOS();return;
  }
  if(kind==='play_video'){
   await watchVideo(action.videoId,action.platform||'youtube');
   return;
  }
  if(kind==='skill_surface'){
   shown={skillSurface:action.surface};
   renderOS();return;
  }
  if(kind==='budget_card'){
   shown={skillSurface:action.session?.surface||null};
   renderOS();return;
  }
  if(kind==='navigate'){
   if(action.page==='bilibili'){LegoHomeUI.closeVoice(false);window.BilibiliService?.open();return;}
   osNavigate(action.page,false);return;
  }
  if(kind==='open_service'&&action.serviceId){
   LegoHomeUI.closeVoice(false);await osLaunch(action.serviceId);return;
  }
  if(kind==='present_service'&&action.serviceId){
   const i=osInstance(action.serviceId);
   if(i&&i.s.status!=='ready')await osRun(action.serviceId);
   if(runToken!==token)return;
   shown={id:action.serviceId,surface:action.surface||'window'};
   renderOS();return;
  }
  if(kind==='present_entry'&&action.page){
   if(action.page==='travel'&&action.fields)window.LegoHandoffs?.updateTrip(action.fields);
   shown={page:action.page};renderOS();return;
  }
 }

 function friendlyError(e){return /handshake|urlopen|_ssl/.test(String(e))?'上游连接超时，未获取到真实数据':String(e)}

 function renderSurface(){
  if(!shown)return '';
  if(shown.weather)return weatherCard(shown.weather,shown.id);
  if(shown.calendar)return calendarCard(shown.calendar,shown.id);
  if(shown.news)return newsCard(shown.news,shown.id);
  if(shown.video)return videoList(shown.video,shown.platform);
  if(shown.context)return contextCard(shown.context);
  if(shown.datasource)return datasourceCard(shown.datasource.title,shown.datasource.subtitle,shown.datasource.items);
  if(shown.skillSurface)return window.LegoSkills?.card(shown.skillSurface)||'';
  if(shown.page){
   const entry=window.LegoHandoffs?.entry(shown.page);
   if(!entry)return '';
   return `<section class="kai-a2ui-card agent-handoff" data-kai-card="interactive">${window.LegoHandoffs.render(entry,true)}</section>`;
  }
  const i=osInstance(shown.id);if(!i)return '';
  let html=i.release.mode==='prototype'?PrototypeRuntime.render(i.doc,i.proto):i.s.status==='ready'?osSurface(i,shown.surface==='widget'?1:2):`<p>${esc(friendlyError(i.s.error)||i.s.status==='running'&&'正在读取真实数据…'||'尚未读取数据')}</p>`;
  return `<section class="kai-a2ui-card agent-service" data-kai-card="interactive" data-agent-owner="${esc(shown.id)}"><header class="kai-card-head"><b>${esc(i.doc.name)}</b><div class="kai-card-head-btns"><button type="button" class="kai-card-pill" data-agent="fullscreen">全屏</button><button type="button" class="kai-card-pill" data-agent="hide-surface" aria-label="收起服务界面">×</button></div></header><div class="agent-service-body sv-screen" data-owner="${esc(shown.id)}">${html}</div></section>`;
 }

 function fragment(){
  const setupHint=museStatus&&!museStatus.connected?`<p class="agent-notice" role="status">${museStatus.bridgeRunning&&!museStatus.paired&&museStatus.pairingDeviceName?`请在手机 Muse 选择 <b>${esc(museStatus.pairingDeviceName)}</b> 完成配对`:museStatus.bridgeRunning?'Muse 正在连接云端…':'Muse 尚未连接，请完成 SDK Token 与手机配对。'} <button type="button" data-os="voice-config">配置 / 配对 Muse</button></p>`:'';
  return `${setupHint}${notice?'<p class="agent-notice" role="status">'+esc(notice)+'</p>':''}<div class="agent-tools">${trace.slice(-4).map(t=>`<small class="agent-tool-${t.status}">${esc(t.label||t.tool||t.type)} · ${esc(t.status==='running'?'执行中':t.status==='succeeded'?'已完成':t.status==='cancelled'?'已取消':'未成功')}${t.error?' · '+esc(friendlyError(t.error)):''}</small>`).join('')}</div>${renderSurface()}${window.LegoBudget?.agentCard()||''}${window.LegoSessionSurfaces?.agentCard()||''}`;
 }

 function controls(){
  return `${osVoiceState.audio?'<button data-agent="play" type="button">播放 Muse 原声</button>':''}<div class="agent-session-controls"><button data-agent="new">新对话</button>${osVoiceState.busy||osVoiceState.synthesizing?'<button data-agent="cancel">取消</button>':''}</div>`;
 }

 async function ask(text,{keepBackground=false,voiceWav,stopped}={}){
  if(osVoiceState.busy)return;
  const watch=text.trim().match(/^(?:开始观看|开始播放|播放|观看)(?:第?([1-8一二三四五六七八])(?:条|个)?)?[。！!]?$/);
  if(watch&&shown?.video?.items?.length){
   const index=watch[1]?Number(watch[1])||'一二三四五六七八'.indexOf(watch[1])+1:1;
   const video=shown.video.items[index-1];
   if(video)return watchVideo(video.id,shown.platform||video.sourcePlatform||'youtube');
  }
  const v=osVoiceState, runToken=++token;
  stopBrowserAsr();
  if(osRecorder)osRecorder.stop();
  const initialTranscript=text||(voiceWav?(v.transcript&&v.transcript!=='正在聆听…'?v.transcript:'正在识别语音…'):'');
  clearPreviousTurn(initialTranscript);
  if(text)recordUsage('ask',text);
  v.busy=true;v.synthesizing=false;v.timing={started:performance.now()};v.stage=voiceWav?'正在发送语音给 Muse':'正在联系 Muse';
  osAudioPlayer?.pause();
  if(keepBackground)renderOS();else LegoHomeUI.showVoice();
  requestAnimationFrame(()=>{if(runToken===token){v.timing.feedbackMs=Math.round(performance.now()-v.timing.started);$('.lego-voice-panel')?.setAttribute('data-feedback-ms',v.timing.feedbackMs)}});
  controller?.abort();controller=new AbortController();
  try{
   window.LegoBudget?.clearCard();
   window.LegoSessionSurfaces?.reset();
   const museStarted=performance.now();
   const appliedUI=[];
   const resetNow=pendingReset;
   pendingReset=false;
   const external=await externalTurn(text,controller.signal,{
    voiceWav,
    resetSession:resetNow,
    onTranscript:transcript=>{
     if(runToken!==token)return;
     text=transcript;v.transcript=transcript;
     if(stopped!=null){v.timing.voiceStoppedAt=stopped;v.timing.asrMs=Math.round(performance.now()-stopped);}
     v.timing.asrTransport='Muse';renderOS();
    },
    onTool:ev=>{
     if(runToken!==token)return;
     const existing=trace.findLast(x=>x.tool===ev.tool&&x.status==='running');
     if(existing){existing.status=ev.status;existing.error=ev.error||'';}
     else trace.push({tool:ev.tool,label:ev.label||ev.tool,status:ev.status,error:ev.error||''});
     v.stage='Muse · '+(ev.label||ev.tool);
     renderOS();
    },
    onUI:action=>{
     if(runToken!==token)return;
     appliedUI.push(action);
     void applyUIAction(action,runToken);
    },
    onPartial:part=>{
     if(runToken!==token)return;
     const txt=String(part.answer||'');
     if(!txt.trim())return;
     v.timing.firstTextMs??=Math.round(performance.now()-museStarted);
     v.timing.firstTextProvider='Muse';v.timing.textTransport='流式正文';
     v.answer=txt;v.stage='正在回答 · Muse';renderOS();
    },
   });
   if(voiceWav&&stopped!=null)v.timing.voiceStoppedAt=stopped;
   if(runToken!==token)return;
   if(external.state==='answered'){
    v.timing.firstTextMs??=Math.round(performance.now()-museStarted);
    v.timing.firstTextProvider='Muse';v.timing.textTransport??='完整回复';
    externalHistory=[...externalHistory,{role:'user',content:text||'[voice]'},{role:'assistant',content:external.answer.slice(0,8000)}].slice(-12);
    if(!appliedUI.length&&Array.isArray(external.actions)&&external.actions.length){
     for(const act of external.actions)await applyUIAction(act,runToken);
    }else if(!appliedUI.length){
     shown=null;
    }
    if(runToken!==token)return;
    v.answer=external.answer;v.agentModel='Muse';v.stage='已回答 · Muse';
    v.history.push({role:'user',content:text||'[语音]'},{role:'assistant',content:v.answer});
    v.history=v.history.slice(-12);
    v.timing.answerMs=Math.round(performance.now()-v.timing.started);
    interrupted=false;
    v.busy=false;
    if(continuous&&!liveCapture&&!micOpening)void osToggleRecord(null,true);
    if(external.audio&&museAutoSpeak()){
     const player=new Audio('data:audio/mpeg;base64,'+external.audio);
     osAudioPlayer=player;v.audio=player.src;
     player.volume=(osData.settings.volume??60)/100;
     renderOS();
     try{
      await player.play();
      if(runToken===token){v.timing.audioMs=Math.round(performance.now()-v.timing.started);v.timing.ttsTransport='Muse';v.stage='正在播报 · Muse';}
      else player.pause();
     }catch{
      if(runToken===token)v.stage='Muse 原声已就绪，请点击播放';
     }
    }else if(external.audio){
     v.audio='data:audio/mpeg;base64,'+external.audio;
     v.stage='已回答 · Muse（点击播报收听原声）';
    }else if(museAutoSpeak()){
     notice=external.audioError||'Muse 文字回答已完成（未返回原声音频）。';
    }
   }else if(external.state==='uncertain'){
    throw Error('Muse 可能已收到本次请求，但未在超时前返回结果，请检查状态后重试。');
   }else{
    await refreshMuseStatus(false);
    throw Error('Muse 尚未连接。请点击「Muse 连接设置」保存 SDK Token 并完成手机配对，之后即可由 Muse 接管全部语音与本地服务。');
   }
  }catch(e){
   if(runToken===token){v.error=e.message;v.stage='未完成';}
  }finally{
   if(runToken===token){v.busy=false;v.synthesizing=false;renderOS();}
  }
 }

 let recordingEpoch=0, liveCapture, recordStoppedAt;
 let duplex=localStorage.getItem('lego-voice-duplex')||'full', continuous=false, duplexStream=null, lastVoice=0, voiceFrames=0, micOpening=false, interrupted=false;

 function stopContinuous(){
  continuous=false;
  duplexStream?.getTracks().forEach(t=>t.stop());duplexStream=null;
  if(liveCapture){const rec=liveCapture;liveCapture=null;void rec.stop(true);}
 }
 const modeControls=()=>'<label>语音模式 <select id="kai-duplex" aria-label="语音模式">'+[['full','全双工'],['half','半双工'],['manual','单工']].map(([id,name])=>`<option value="${id}" ${duplex===id?'selected':''}>${name}</option>`).join('')+'</select></label>';
 const oldChange=osChange;
 osChange=function(e){if(e.target.id==='kai-duplex'){stopContinuous();duplex=e.target.value;localStorage.setItem('lego-voice-duplex',duplex);renderOS();return;}return oldChange(e);};

 function voiceFrame(pcm){
  if(!continuous)return true;
  const playing=Boolean(osAudioPlayer&&!osAudioPlayer.paused);
  if(duplex==='half'&&(playing||osVoiceState.busy||osVoiceState.synthesizing)){voiceFrames=0;lastVoice=0;return false;}
  if(osVoiceState.busy)return false;
  let energy=0;for(const x of pcm)energy+=x*x;
  const now=performance.now();
  if(Math.sqrt(energy/Math.max(1,pcm.length))>620){
   voiceFrames++;lastVoice=now;
   if(voiceFrames===1&&(osVoiceState.answer||shown||osVoiceState.error)){
    clearPreviousTurn('正在聆听…',{redraw:true});
   }
   if(duplex==='full'&&(playing||osVoiceState.synthesizing)&&voiceFrames>=2){interrupted=true;window.KaiLiveSpeech?.cancelPlayback();osAudioPlayer?.pause();}
  }else if(voiceFrames>=2&&now-lastVoice>=680&&liveCapture){
   const rec=liveCapture;liveCapture=null;voiceFrames=0;
   queueMicrotask(()=>void finishLive(osVoiceState,rec,token,lastVoice).finally(()=>{
    if(continuous&&!liveCapture&&!micOpening)void osToggleRecord(null,true);
   }));
  }
  return true;
 }

 function cancelCapture(){
  stopBrowserAsr();
  stopContinuous();
  recordingEpoch++;
  if(liveCapture){void liveCapture.stop(true);liveCapture=null;}
  if(osRecorder){osRecorder.onstop=null;if(osRecorder.state!=='inactive')osRecorder.stop();}
  osRecordingStream?.getTracks().forEach(track=>track.stop());
  osRecorder=null;osRecordingStream=null;clearTimeout(osRecordTimer);
 }

 async function askFromMic(blob,request,stopped){
  const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
  if(request!==token)return;
  osVoiceState.busy=false;
  await ask('',{keepBackground:true,voiceWav:String(url).split(',')[1],stopped});
 }

 async function askFromAudio(blob){
  const req=++token;
  const wav=await wavFromRecording(blob);
  await askFromMic(wav,req,performance.now());
 }

 osTranscribe=async function(blob,captureToken,stopped=performance.now()){
  const req=captureToken??++token;
  await askFromMic(blob,req,stopped);
 };

 async function finishLive(v,recording,request,stopped=performance.now()){
  v.busy=true;v.stage='正在发送语音给 Muse';renderOS();
  try{
   const receipt=await recording.stop();
   if(request!==token)return;
   await askFromMic(receipt.blob,request,stopped);
  }catch(e){if(request===token){v.busy=false;v.error=e.message;v.stage='录音处理失败';renderOS();}}
 }

 osToggleRecord=async function(hooks,resume=false){
  if(micOpening)return;
  if(!hooks&&!resume&&continuous){stopContinuous();renderOS();return;}
  if(liveCapture){const rec=liveCapture;liveCapture=null;clearTimeout(osRecordTimer);void finishLive(osVoiceState,rec,token);return;}
  if(osRecorder){if(osRecorder.state!=='inactive'){recordStoppedAt=performance.now();osRecorder.stop();}return;}
  if(osVoiceState.busy&&!hooks)return;
  const capture=++recordingEpoch;
  const request=hooks ? null : resume ? token : ++token;
  const valid=()=>recordingEpoch===capture&&(hooks||request===token);
  const fail=message=>{
   if(!valid())return;
   if(hooks)hooks.error(message);
   else {osVoiceState.busy=false;osVoiceState.error=message;renderOS();}
  };
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){fail('此设备未提供麦克风录音接口');return;}
  let stream;micOpening=true;
  try{
   osAudioPlayer?.pause();
   stream=resume&&duplexStream||await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(!valid()){stream.getTracks().forEach(track=>track.stop());return;}
   osRecordingStream=stream;
   if(!hooks&&window.KaiLiveSpeech&&window.AudioWorkletNode&&duplex!=='manual'){
    try{
     continuous=true;duplexStream=stream;
     lastVoice=0;voiceFrames=0;
     const live=await KaiLiveSpeech.capture(stream,{onFrame:voiceFrame,nativeOnly:true});
     if(!valid()){await live.stop(true);stream.getTracks().forEach(track=>track.stop());return;}
     liveCapture={async stop(cancel){stopBrowserAsr();try{return await live.stop(cancel);}finally{if(!continuous)stream.getTracks().forEach(track=>track.stop());if(osRecordingStream===stream)osRecordingStream=null;}}};
     clearPreviousTurn('正在聆听…');
     osVoiceState.stage='正在听（Muse 语音对话）';osVoiceState.error='';LegoHomeUI.showVoice();
     startBrowserAsr();
     osRecordTimer=setTimeout(()=>{if(continuous){stopContinuous();renderOS();}else osToggleRecord();},120000);
     return;
    }catch{continuous=false;duplexStream=null;}
   }
   const recorder=new MediaRecorder(stream),chunks=[];recordStoppedAt=null;
   osRecorder=recorder;
   recorder.ondataavailable=e=>chunks.push(e.data);
   recorder.onstop=async()=>{
    const stopped=recordStoppedAt??performance.now();
    clearTimeout(osRecordTimer);
    stream.getTracks().forEach(track=>track.stop());
    if(osRecorder===recorder){osRecorder=null;osRecordingStream=null;}
    if(!valid())return;
    if(hooks)hooks.state('processing');
    else {osVoiceState.busy=true;osVoiceState.stage='正在压缩 16kHz 语音并发送给 Muse';renderOS();}
    try{
     const wav=await wavFromRecording(new Blob(chunks,{type:recorder.mimeType}));
     if(valid())await (hooks ? hooks.done(wav) : askFromMic(wav,request,stopped));
    }catch(e){fail('录音处理失败：'+e.message);}
   };
   recorder.start();
   osRecordTimer=setTimeout(()=>{if(osRecorder===recorder&&recorder.state!=='inactive')recorder.stop();},60000);
   if(hooks)hooks.state('listening');
   else {clearPreviousTurn('正在聆听…');osVoiceState.stage='录音中（点击停止后发送给 Muse）';osVoiceState.error='';LegoHomeUI.showVoice();startBrowserAsr();}
  }catch(e){
   stream?.getTracks().forEach(track=>track.stop());
   if(valid()){osRecorder=null;osRecordingStream=null;fail('麦克风不可用：'+e.message);}
  }finally{micOpening=false;}
 };

 const oldClick=osClick;
 osClick=async function(e){
  const video=e.target.closest('[data-agent-video]');
  if(video){if(!osVoiceState.busy)await watchVideo(video.dataset.agentVideo,video.dataset.agentPlatform||'youtube');return;}
  const newsBtn=e.target.closest('[data-agent-news]');
  if(newsBtn){
   const svcId=newsBtn.dataset.agentNewsService||osInstalled().find(({release})=>release.snapshot.template==='news')?.id;
   if(svcId){
    const i=osInstance(svcId);
    if(i){i.s.postId=newsBtn.dataset.agentNews;ServiceRuntime.navigate(i.s,'news-detail');}
    LegoHomeUI.closeVoice(false);
    await osLaunch(svcId);
   }
   return;
  }
  const openSvc=e.target.closest('[data-agent-open-service]');
  if(openSvc){LegoHomeUI.closeVoice(false);await osLaunch(openSvc.dataset.agentOpenService);return;}
  if(e.target.closest('[data-os=stop-audio]')){token++;vCancel();return;}
  const b=e.target.closest('[data-agent]');
  if(b){
   const kind=b.dataset.agent;
   if(kind==='play'){try{await osAudioPlayer?.play();}catch(err){toast('音频未能播放：'+err.message);}return;}
   if(kind==='cancel'){token++;vCancel();return;}
   if(kind==='hide-surface'){shown=null;renderOS();return;}
   if(kind==='fullscreen'&&shown?.id){const id=shown.id;LegoHomeUI.closeVoice(false);await osLaunch(id);return;}
   if(kind==='new'){window.LegoBudget?.reset();window.LegoSessionSurfaces?.reset();token++;vCancel();externalHistory=[];pendingReset=true;shown=null;trace=[];osVoiceState.answer='';osVoiceState.transcript='';osVoiceState.history=[];notice='已开启新的 Muse 对话。';renderOS();return;}
  }
  const proto=e.target.closest('[data-proto]'),owner=e.target.closest('[data-agent-owner]');
  if(proto&&owner){const i=osInstance(owner.dataset.agentOwner);PrototypeRuntime.activate(i.doc,i.proto,proto.dataset.proto);renderOS();return;}
  await oldClick(e);
 };

 function vCancel(){
  window.KaiLiveSpeech?.cancelPlayback();
  controller?.abort();
  osVoiceState.synthesizing=false;
  cancelCapture();
  osAudioPlayer?.pause();
  osVoiceState.busy=false;
  osVoiceState.stage='已取消';
  osVoiceState.error='';
  for(const t of trace)if(t.status==='running')t.status='cancelled';
  renderOS();
 }

 const KaiFocus=(()=>{
  let savedScroll=0;
  const scroller=()=>document.querySelector('.lego-voice-panel .kai-content');
  const saveScroll=()=>{const s=scroller();if(s)savedScroll=s.scrollTop;};
  const restoreScroll=()=>{const s=scroller();if(s)s.scrollTop=savedScroll;};
  const resetScroll=()=>{savedScroll=0;const s=scroller();if(s)s.scrollTop=0;};
  const stepLineHeight=el=>{const cs=getComputedStyle(el),lh=parseFloat(cs.lineHeight);if(Number.isFinite(lh)&&lh>10)return Math.round(lh);return Math.round((parseFloat(cs.fontSize)||21)*1.55);};
  const scaleOf=el=>{const r=el.getBoundingClientRect();return el.offsetHeight>0?(r.height/el.offsetHeight)||1:1;};
  function blockOrder(panel){
   const content=panel.querySelector('.kai-content');
   if(!content)return [];
   const raw=[...content.querySelectorAll('[data-kai-text]:not([hidden]), [data-kai-card], .lego-a2ui, .budget-agent')];
   return raw.filter(el=>{
    if(raw.some(other=>other!==el&&other.contains(el)))return false;
    const b=el.getBoundingClientRect();
    return b.width>1&&b.height>1;
   });
  }
  const cardButtons=(block,list)=>list.filter(x=>block.contains(x.el)&&x.el!==block&&x.el.matches('button,a[href],input,select,textarea'));
  const firstTargetInBlock=(block,list,fromBottom=false)=>{
   const btns=cardButtons(block,list);
   if(btns.length)return fromBottom?btns[btns.length-1]:btns[0];
   return list.find(x=>x.el===block)||null;
  };
  function move(item,list,direction){
   const panel=item?.el?.closest('.lego-voice-panel');
   if(!panel)return null;
   const content=panel.querySelector('.kai-content');
   if(!content)return null;
   const blocks=blockOrder(panel);
   if(!blocks.length)return {};
   const viewRect=content.getBoundingClientRect(), scale=scaleOf(content);
   const curBlockIdx=blocks.findIndex(b=>b===item.el||b.contains(item.el));
   if(curBlockIdx<0)return null;
   const curBlock=blocks[curBlockIdx];
   const isText=curBlock.matches('[data-kai-text]');
   const btns=isText?[]:cardButtons(curBlock,list);

   if(isText){
    if(direction==='left'||direction==='right')return {};
    const rect=curBlock.getBoundingClientRect();
    const lineStep=stepLineHeight(curBlock);
    if(direction==='down'){
     if(rect.bottom>viewRect.bottom+4&&content.scrollTop<content.scrollHeight-content.clientHeight-2){
      content.scrollTop=Math.min(content.scrollHeight-content.clientHeight,content.scrollTop+lineStep);
      savedScroll=content.scrollTop;
      return {handled:true};
     }
     const nextBlock=blocks[curBlockIdx+1];
     return nextBlock?{target:firstTargetInBlock(nextBlock,list,false)}:{};
    }
    if(direction==='up'){
     if(rect.top<viewRect.top-4&&content.scrollTop>2){
      content.scrollTop=Math.max(0,content.scrollTop-lineStep);
      savedScroll=content.scrollTop;
      return {handled:true};
     }
     return {};
    }
   }

   if(btns.length){
    if(direction==='left'||direction==='right'){
     const nextId=DeviceNavigation.next(btns,item.id,direction);
     return nextId?{target:btns.find(x=>x.id===nextId)}:{};
    }
    const idx=btns.findIndex(x=>x.id===item.id);
    if(direction==='down'){
     const geoId=DeviceNavigation.next(btns,item.id,'down');
     const nextBtn=(geoId&&btns.find(x=>x.id===geoId))||(idx>=0&&idx+1<btns.length?btns[idx+1]:null);
     if(nextBtn)return {target:nextBtn};
     const rect=curBlock.getBoundingClientRect();
     if(rect.bottom>viewRect.bottom+8&&content.scrollTop<content.scrollHeight-content.clientHeight-2){
      content.scrollTop=Math.min(content.scrollHeight-content.clientHeight,content.scrollTop+Math.round(content.clientHeight*0.5));
      savedScroll=content.scrollTop;
      return {handled:true};
     }
     const nextBlock=blocks[curBlockIdx+1];
     return nextBlock?{target:firstTargetInBlock(nextBlock,list,false)}:{};
    }
    if(direction==='up'){
     const geoId=DeviceNavigation.next(btns,item.id,'up');
     const prevBtn=(geoId&&btns.find(x=>x.id===geoId))||(idx>0?btns[idx-1]:null);
     if(prevBtn)return {target:prevBtn};
     const rect=curBlock.getBoundingClientRect();
     if(rect.top<viewRect.top-8&&content.scrollTop>2){
      content.scrollTop=Math.max(0,content.scrollTop-Math.round(content.clientHeight*0.5));
      savedScroll=content.scrollTop;
      return {handled:true};
     }
     const prevBlock=blocks[curBlockIdx-1];
     return prevBlock?{target:firstTargetInBlock(prevBlock,list,true)}:{};
    }
   }

   if(direction==='left'||direction==='right')return {};
   const rect=curBlock.getBoundingClientRect();
   const tallerThanPage=(rect.height/scale)>content.clientHeight+8;
   const halfPage=Math.max(80,Math.round(content.clientHeight*0.5));
   if(direction==='down'){
    if(tallerThanPage&&rect.bottom>viewRect.bottom+8&&content.scrollTop<content.scrollHeight-content.clientHeight-2){
     content.scrollTop=Math.min(content.scrollHeight-content.clientHeight,content.scrollTop+halfPage);
     savedScroll=content.scrollTop;
     return {handled:true};
    }
    const nextBlock=blocks[curBlockIdx+1];
    return nextBlock?{target:firstTargetInBlock(nextBlock,list,false)}:{};
   }
   if(direction==='up'){
    if(tallerThanPage&&rect.top<viewRect.top-8&&content.scrollTop>2){
     content.scrollTop=Math.max(0,content.scrollTop-halfPage);
     savedScroll=content.scrollTop;
     return {handled:true};
    }
    const prevBlock=blocks[curBlockIdx-1];
    return prevBlock?{target:firstTargetInBlock(prevBlock,list,true)}:{};
   }
   return {};
  }
  return {move,saveScroll,restoreScroll,resetScroll};
 })();
 window.KaiFocus=KaiFocus;

 osAskModel=ask;
 window.PersonalAgent={
  isRecording:()=>!!liveCapture,
  continuous:()=>continuous,
  modeControls,
  ask,
  askFromAudio,
  fragment,
  videoVisible:()=>!!shown?.video?.items?.length,
  controls,
  clearPreviousTurn,
  syncLiveInput,
  recordUsage,
  collectOSContext,
  recognizeSpeech:async blob=>{
   const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
   let heard='';
   const res=await externalTurn('请只输出这段语音的原始文字转写，不要回答问题，不要附加解释。',undefined,{
    voiceWav:String(url).split(',')[1],
    onTranscript:t=>{heard=t;}
   });
   if(res.state==='answered')return {text:(heard||res.answer||'').trim()};
   throw Error('Muse 尚未连接，无法执行语音转写。请先完成 Muse 配对。');
  },
  cancelCapture,
  generation:()=>token,
  statusLabel,
  refreshMuseStatus,
 };
})();
