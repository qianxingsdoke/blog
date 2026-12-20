// Both the editor and the public reader use the same parser. Raw HTML stays disabled.
const renderMarkdown = (() => {
  const md = window.markdownit({
    html:false, linkify:false, typographer:false,
    highlight(code, language) {
      const name = /^(sv|systemverilog)$/i.test(language) ? "verilog" : language;
      if(!name || !hljs.getLanguage(name)) return "";
      return hljs.highlight(code,{language:name,ignoreIllegals:true}).value;
    }
  });
  const math = (tex,displayMode) => katex.renderToString(tex,{
    displayMode,throwOnError:false,trust:false,maxSize:12,maxExpand:500,strict:"ignore"
  });
  md.inline.ruler.before("escape","tex",(state,silent)=>{
    const begin=state.pos;
    if(state.src[begin]!=="$")return false;
    const delimiter = state.src.startsWith("$$",begin)?"$$":"$";
    const start=begin+delimiter.length;
    const end=state.src.indexOf(delimiter,start);
    if(end<=start || end>=state.posMax)return false;
    const text=state.src.slice(start,end);
    if(!silent){
      const token=state.push("tex","",0);
      token.content=text;
      token.block=delimiter.length===2;
    }
    state.pos=end+delimiter.length;
    return true;
  });
  md.renderer.rules.tex=(tokens,i)=>math(tokens[i].content,tokens[i].block);
  const image=md.renderer.rules.image;
  md.renderer.rules.image=(tokens,i,...args)=>{
    const path=tokens[i].attrGet("src");
    if(!/^(?:assets\/[a-z0-9_./-]+|https:\/\/\S+)$/i.test(path) || path.includes(".."))
      return md.utils.escapeHtml(tokens[i].content);
    tokens[i].attrSet("loading","lazy");
    tokens[i].attrSet("referrerpolicy","no-referrer");
    return image(tokens,i,...args);
  };
  return text=>md.render(text);
})();
