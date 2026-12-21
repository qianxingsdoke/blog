"use strict";
const el=id=>document.getElementById(id);
const session=document.querySelector('meta[name="local-session"]');
const form=el("edit");
let items=posts.slice(), selected=null, dirty=false, pending=false, busy=false;
let current=el("body"), english=false, poll=0;
const fields=["topic","date","slug","title","summary","body","enTitle","enSummary","enBody","ref","url"];
const draftKey=()=>"xiangshi:v2:"+(selected?.id||"_new");
const status=message=>el("status").textContent=message;
const note=message=>el("deploy").textContent=message;
const values=()=>Object.fromEntries(fields.map(id=>[id,el(id).value]));
for(const [key,topic] of Object.entries(topics))el("topic").add(new Option(topic.name[0],key));

async function api(action,data={}){
  const image=action==="image";
  const res=await fetch("/local/"+action,{
    method:"POST",headers:{"X-Session":session.content,"Content-Type":image?"application/octet-stream":"application/json"},
    body:image?data:JSON.stringify({...data,revision:session.dataset.version})
  });
  if(res.status===403)throw Error("编辑器服务已重启，请保留草稿后刷新页面。");
  const result=await res.json();
  if(!res.ok)throw Error(result.error||"本地操作失败。");
  return result;
}
function lock(value){
  busy=value;
  document.querySelectorAll("button,input,textarea,select").forEach(node=>node.disabled=value);
}
function showList(){
  el("list").replaceChildren();
  for(const article of [...items].sort((a,b)=>b.date.localeCompare(a.date))){
    const button=document.createElement("button");
    button.textContent=article.title[0];
    const info=document.createElement("small");
    info.textContent=article.date+" · "+topics[article.topic].name[0];
    button.prepend(info);
    button.setAttribute("aria-current",String(article===selected));
    button.onclick=()=>openArticle(article);
    el("list").append(button);
  }
}
function fill(data){
  for(const id of fields) el(id).value=data[id]||"";
  el("translation").open=!!(data.enTitle||data.enSummary||data.enBody);
}
function readDraft(){
  try{return JSON.parse(localStorage.getItem(draftKey()))}catch{return null}
}
function discardDraft(){
  try{localStorage.removeItem(draftKey())}catch{}
}
function openArticle(article,reset=false){
  if(dirty && !confirm(reset?"清除当前草稿并还原？":"切换文章？未保存的修改仅保留在当前浏览器的草稿中。"))return;
  if(reset)discardDraft();
  selected=article;
  const today=new Date();
  today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
  const data={
    topic:article?.topic||Object.keys(topics)[0],date:article?.date||today.toISOString().slice(0,10),
    slug:article?.id,title:article?.title[0],summary:article?.summary[0],body:article?.body[0].join("\n\n"),
    ref:article?.source?.[0],url:article?.source?.[1]
  };
  for(const key of ["title","summary","body"]){
    const field=article?.[key];
    const en=field && JSON.stringify(field[0])!==JSON.stringify(field[1])?field[1]:"";
    data["en"+key[0].toUpperCase()+key.slice(1)]=Array.isArray(en)?en.join("\n\n"):en;
  }
  fill(data);
  el("slug").readOnly=!!article;
  el("heading").textContent=article?"修改文章":"新建文章";
  el("show").open=false;
  el("remove").hidden=!article;
  current=el("body");dirty=false;english=false;
  el("draft").textContent="";
  el("recover").hidden=!readDraft();
  status("已载入 "+items.length+" 篇文章。"+(article?"修改标题不会影响原链接。":"链接标识可用 rfsoc-01。"));
  showList();
  window.scrollTo(0,0);
}
function preview(){
  el("toggle").textContent=english?"切换到中文预览":"切换到英文预览";
  el("preview").innerHTML=renderMarkdown(english && el("enBody").value.trim()?el("enBody").value:el("body").value);
}
function changed(){
  dirty=true;
  el("recover").hidden=true;
  try{
    localStorage.setItem(draftKey(),JSON.stringify(values()));
    el("draft").textContent="浏览器草稿已保存 · "+new Date().toLocaleTimeString();
  }catch{el("draft").textContent="无法写入浏览器草稿，请及时保存原稿。"}
  status(session?"草稿尚未写入 posts.js。按 Ctrl + S 保存到本地。":"点击「应用修改」后导出备份，替换本地 posts.js。");
  if(el("show").open)preview();
}
el("recover").onclick=()=>{
  const draft=readDraft();
  if(!draft)return;
  fill(draft);
  if(selected)el("slug").value=selected.id;
  changed();
};
el("show").ontoggle=preview;
el("toggle").onclick=()=>{english=!english;preview()};
form.oninput=e=>{if(e.target!==el("file"))changed()};
for(const field of [el("body"),el("enBody")]){
  field.onfocus=()=>{current=field};
  field.onpaste=e=>{
    const file=e.clipboardData.files[0];
    if(file && file.type.startsWith("image/") && session){e.preventDefault();insertImage(file)}
  };
}
function insert(before,after,placeholder){
  const start=current.selectionStart,end=current.selectionEnd;
  const value=current.value.slice(start,end)||placeholder;
  current.setRangeText(before+value+after,start,end,"end");
  current.focus();
  current.setSelectionRange(start+before.length,start+before.length+value.length);
  changed();
}
el("tools").onclick=e=>{
  const fence=String.fromCharCode(96).repeat(3);
  const formats={
    heading:["\n\n## ","\n\n","小标题"],bold:["**","**","重点"],
    code:["\n\n"+fence+"verilog\n","\n"+fence+"\n\n","assign ready = valid;"],
    math:["\n\n$$\n","\n$$\n\n","f_{clk} = \\frac{f_s}{D \\cdot N}"]
  };
  const args=formats[e.target.dataset.tool];
  if(args)insert(...args);
};
async function insertImage(file){
  if(!file||busy)return;
  if(!session)return alert("请双击 start-editor.cmd 使用插图功能。");
  try{
    lock(true);
    const result=await api("image",file);
    lock(false);
    insert("\n\n![","]("+result.path+")\n\n","图片说明");
  }catch(e){alert(e.message)}finally{lock(false);el("file").value=""}
}
el("image").onclick=()=>session?el("file").click():alert("请双击 start-editor.cmd 插入本地图片。");
el("file").onchange=()=>insertImage(el("file").files[0]);
function body(id){
  const text=el(id).value.replace(/^\n+|\s+$/g,"");
  return text.trim()?[text]:[];
}
function articleFromForm(){
  const val=id=>el(id).value.trim();
  const id=val("slug");
  if(items.some(p=>p!==selected&&p.id===id))throw Error("这个链接标识已经使用过，请换一个。");
  if(!val("title")||!val("summary")||!val("body"))throw Error("请填写标题、摘要和正文。");
  if(!!val("url")!==!!val("ref"))throw Error("参考资料名称和网址需要同时填写。");
  const cn=body("body"), en=body("enBody");
  const article={
    id,topic:val("topic"),date:val("date"),
    title:[val("title"),val("enTitle")||val("title")],
    summary:[val("summary"),val("enSummary")||val("summary")],
    body:[cn,en.length?en:cn]
  };
  if(val("url"))article.source=[val("ref"),new URL(val("url")).href];
  if(selected&&JSON.stringify([cn[0],(en[0]||cn[0])])===JSON.stringify(selected.body.map(b=>b.join("\n\n"))))
    article.body=selected.body;
  return article;
}
async function save(article){
  if(busy)return;
  const next=items.slice();
  if(!article)next.splice(next.indexOf(selected),1);
  else if(selected)next[next.indexOf(selected)]=article;
  else next.push(article);
  try{
    lock(true);
    if(session){
      const result=await api("save",{topics,posts:next});
      session.dataset.version=result.revision;
      discardDraft();
      poll++;
      note("本地已保存，尚未确认线上版本。");
    }else pending=true;
    items=next;dirty=false;
    openArticle(article);
    status(session?"已保存至 posts.js。请先本地预览，确认后再推送 GitHub。":"修改已应用。请导出备份并替换 posts.js。");
  }catch(e){alert(e.message)}finally{lock(false)}
}
form.onsubmit=e=>{
  e.preventDefault();
  try{save(articleFromForm())}catch(error){alert(error.message)}
};
form.onreset=e=>{e.preventDefault();openArticle(selected,true)};
el("add").onclick=()=>openArticle(null);
el("remove").onclick=()=>{
  if(selected&&confirm("从本地文章中删除《"+selected.title[0]+"》？推送后线上也会移除。"))save(null);
};
el("export").onclick=()=>{
  if(dirty && !confirm("只导出已保存文章，当前未保存草稿将不包括在内。继续？"))return;
  const source="const topics = "+JSON.stringify(topics,null,2)+";\n\nconst posts = "+JSON.stringify(items,null,2)+";\n";
  const link=document.createElement("a");
  link.download="posts.js";
  link.href=URL.createObjectURL(new Blob([source],{type:"text/javascript;charset=utf-8"}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  pending=false;
  status("已请求下载 "+items.length+" 篇文章。请检查下载结果。");
};
async function checkLive(retries=0,prefix=""){
  const token=++poll;
  for(let i=0;i<=retries;i++){
    if(token!==poll)return;
    try{
      const state=await api("check");
      if(token!==poll)return;
      if(state.live)return note(prefix+"公网 posts.js 已与本地一致。");
      note(prefix+"线上版本仍不同。"+(i<retries?"正在等待部署…":"请稍后再检查，或查看 Cloudflare 构建记录。"));
    }catch{
      if(token!==poll)return;
      note(prefix+"暂时无法核对线上文件，请稍后重试。");
    }
    if(i<retries)await new Promise(resolve=>setTimeout(resolve,8000));
  }
}
el("verify").onclick=()=>checkLive();
el("stats").onclick=async()=>{
  const out=el("numbers");
  out.textContent="正在获取数据…";
  try{
    const counts=await api("stats");
    out.replaceChildren();
    for(const [key,name] of [["site","全站"],...items.map(p=>["post/"+p.id,p.title[0]])]){
      const row=document.createElement("p"), value=document.createElement("small");
      const info=counts[key];
      row.textContent=name;
      value.textContent="累计 "+(info?.total??0)+"　·　今日 "+(info?.today??0);
      row.append(value);out.append(row);
    }
  }catch{out.textContent="统计暂不可用，请稍后再试。"}
};
el("publish").onclick=async()=>{
  if(dirty)return alert("请先保存本地文章。");
  if(!confirm("准备向 qianxingsdoke/blog 的 main 分支推送已保存的文章和相关插图。当前共 "+items.length+" 篇，确认公开发布？"))return;
  poll++;lock(true);
  const start=Date.now();
  const progress=()=>{
    const message="正在核对仓库并推送… 已用 "+Math.floor((Date.now()-start)/1000)+" 秒";
    note(message);
    status(message);
  };
  progress();
  const timer=setInterval(progress,1000);
  el("publish").textContent="推送中…";
  try{
    const result=await api("publish");
    const prefix="GitHub 已同步 "+result.commit+"。";
    status(prefix+"请在发布区查看线上版本检查结果。");
    note(prefix+"正在检查 Cloudflare…");
    checkLive(15,prefix);
  }catch(e){
    const reason=e instanceof TypeError?"无法连接本地编辑器，请检查启动窗口是否仍在运行。":e.message;
    note(reason);
    status(reason);
  }finally{
    clearInterval(timer);
    el("publish").textContent="推送 GitHub ↑";
    lock(false);
  }
};
if(session){
  el("online").hidden=false;
  el("help").textContent="Ctrl + S 保存到 posts.js。发布前先打开本地预览。";
}else document.querySelectorAll(".save").forEach(b=>b.textContent="应用修改");
window.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){
    e.preventDefault();if(!busy)form.requestSubmit();
  }
});
window.onbeforeunload=e=>{if(dirty||pending||busy){e.preventDefault();e.returnValue=true}};
openArticle(null);
el("export").disabled=false;
