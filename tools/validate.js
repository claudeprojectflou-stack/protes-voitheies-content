#!/usr/bin/env node
/* Checks content.json before it can reach the app (the WordPress plugin runs the same checks in PHP).
   Usage: node tools/validate.js content.json scenes.json  → exit code 0 when valid. */
"use strict";
function fapValidate(C,scenes){
  var E=[],sk={},gids={},ids={};
  function bad(m){if(E.length<30)E.push(m);}
  function str(x,max){return typeof x==="string"&&x.length>0&&x.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x)&&!/<[a-zA-Z\/!?]/.test(x);}
  function isObj(x){return !!x&&typeof x==="object"&&!Array.isArray(x);}
  (scenes||[]).forEach(function(s){sk[s]=1;});
  if(!isObj(C))return ["content is not a JSON object"];
  var I=C.info;
  if(!isObj(I))bad("info is missing");
  else{
    if(!Number.isInteger(I.v)||I.v<2026000000||I.v>2100000000)bad("info.v must be a whole number like 2026121801 (date + two-digit counter) and must grow with every change");
    if(typeof I.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(I.date))bad("info.date must be YYYY-MM-DD");
    if(I.changes!=null){if(!isObj(I.changes))bad("info.changes");else ["el","en"].forEach(function(L){var a=I.changes[L];if(!Array.isArray(a)||a.length>12||!a.every(function(x){return str(x,300);}))bad("info.changes."+L+" must be a list of up to 12 short texts");});}
    if(I.topics!=null&&(!Array.isArray(I.topics)||I.topics.length>60||!I.topics.every(function(x){return typeof x==="string"&&/^[a-z0-9-]{1,64}$/.test(x);})))bad("info.topics must be a list of topic ids");
  }
  var S=C.sources;
  if(!isObj(S)||!Object.keys(S).length)bad("sources is missing");
  else Object.keys(S).forEach(function(k){var s=S[k];if(!/^[a-z0-9_]{1,32}$/.test(k)||!isObj(s)||!str(s.t,200)||(s.t_en!=null&&!str(s.t_en,200))||typeof s.u!=="string"||!/^https:\/\/[^\s"'<>\\]{4,300}$/.test(s.u))bad("sources."+k+" needs t (title) and u (https link)");});
  var G=C.groups;
  if(!Array.isArray(G)||!G.length||G.length>20)bad("groups must be a list");
  else G.forEach(function(g,i){if(!isObj(g)||typeof g.id!=="string"||!/^[a-z0-9-]{1,40}$/.test(g.id)||gids[g.id]||!str(g.el,80)||!str(g.en,80))bad("groups["+i+"]");else gids[g.id]=1;});
  var T=C.topics;
  if(!Array.isArray(T)||!T.length||T.length>200){bad("topics must be a list");return E;}
  T.forEach(function(t,i){
    var at="topics["+i+"]"+(isObj(t)&&typeof t.id==="string"?" ("+t.id+")":"");
    if(!isObj(t)){bad(at+" is not an object");return;}
    if(typeof t.id!=="string"||!/^[a-z0-9-]{1,64}$/.test(t.id)||ids[t.id])bad(at+": id must be unique, lowercase letters, digits and -");
    ids[t.id]=1;
    if(!gids[t.g])bad(at+": g must be one of the group ids");
    if(!isObj(t.sc)){bad(at+": sc is missing");return;}
    ["adult","kid"].forEach(function(M){
      var sc=t.sc[M];
      if(!Array.isArray(sc)||!sc.length||sc.length>20){bad(at+": sc."+M+" must be a list of 1-20 scenes");return;}
      sc.forEach(function(k,j){var m=typeof k==="string"&&k.match(/^([a-z0-9]{1,24})(?::([^<>&"\\:]{1,24}))?$/);if(!m||!sk[m[1]])bad(at+": sc."+M+"["+j+"] '"+k+"' is not an illustration the app has (see scenes.json)");});
      ["el","en"].forEach(function(L){
        var c=isObj(t[L])?t[L][M]:null;
        if(!isObj(c)||!str(c.title,140)){bad(at+": "+L+"."+M+".title");return;}
        if(!Array.isArray(c.steps)||c.steps.length!==sc.length)bad(at+": "+L+"."+M+".steps must have exactly "+sc.length+" steps, one per scene in sc."+M);
        else c.steps.forEach(function(s,j){if(!str(s,700))bad(at+": "+L+"."+M+".steps["+j+"]");});
        if(c.note!=null&&c.note!==""&&!str(c.note,1500))bad(at+": "+L+"."+M+".note");
      });
    });
    if(t.th!=null&&(!Number.isInteger(t.th)||t.th<0||!Array.isArray(t.sc.adult)||t.th>=t.sc.adult.length))bad(at+": th must point at one of the adult scenes");
    if(t.src!=null&&(!Array.isArray(t.src)||t.src.length>12||!t.src.every(function(k){return isObj(S)&&isObj(S[k]);})))bad(at+": src must list keys of sources");
    if(t.list!=null){
      if(!isObj(t.list))bad(at+": list");
      else{
        ["el","en"].forEach(function(L){var a=t.list[L];if(!Array.isArray(a)||!a.length||a.length>20||!a.every(function(sec){return isObj(sec)&&str(sec.h,120)&&Array.isArray(sec.items)&&sec.items.length&&sec.items.length<=40&&sec.items.every(function(x){return str(x,200);});}))bad(at+": list."+L);});
        var a=t.list.el,b=t.list.en;
        if(Array.isArray(a)&&Array.isArray(b)&&(a.length!==b.length||a.some(function(s,j){return !isObj(s)||!isObj(b[j])||!Array.isArray(s.items)||!Array.isArray(b[j].items)||s.items.length!==b[j].items.length;})))bad(at+": list.el and list.en must have the same sections and item counts (ticks are saved by position)");
      }
    }
    if(t.ref!=null){
      if(!isObj(t.ref))bad(at+": ref");
      else ["el","en"].forEach(function(L){var a=t.ref[L];if(!Array.isArray(a)||!a.length||a.length>12||!a.every(function(sec){return isObj(sec)&&str(sec.h,140)&&Array.isArray(sec.rows)&&sec.rows.length&&sec.rows.length<=20&&sec.rows.every(function(r){return Array.isArray(r)&&r.length===3&&typeof r[0]==="string"&&/^[gyorb]$/.test(r[0])&&str(r[1],120)&&str(r[2],240);});}))bad(at+": ref."+L);});
    }
  });
  if(isObj(I)&&Array.isArray(I.topics))I.topics.forEach(function(x){if(!ids[x])bad("info.topics: unknown topic "+x);});
  return E;
}
/* Joins the repository files into the guidance object the app reads:
   info.json + groups.json (each group lists its topics in order) + topics/<id>.json + sources.json */
function fapAssemble(read){
  var E=[],seen={},topics=[],info,groups,sources;
  function get(p){try{return read(p);}catch(e){E.push(p+": "+(e&&e.message||e));return null;}}
  info=get("info.json");groups=get("groups.json");sources=get("sources.json");
  if(!Array.isArray(groups)){E.push("groups.json must be a list");groups=[];}
  var gs=groups.map(function(g){
    var ids=g&&g.topics,o={};
    if(!Array.isArray(ids)){E.push("groups.json: group "+(g&&g.id)+" needs a topics list");ids=[];}
    ids.forEach(function(id){
      if(typeof id!=="string"||!/^[a-z0-9-]{1,64}$/.test(id)){E.push("groups.json: bad topic id "+id);return;}
      if(seen[id]){E.push("groups.json: topic "+id+" is listed twice");return;}
      seen[id]=1;
      var t=get("topics/"+id+".json");if(!t)return;
      if(t.id!==id)E.push("topics/"+id+".json: its id must be "+id);
      else if(t.g!==g.id)E.push("topics/"+id+".json: its g must be "+g.id+" (the group that lists it)");
      topics.push(t);
    });
    Object.keys(g||{}).forEach(function(k){if(k!=="topics")o[k]=g[k];});
    return o;
  });
  return {content:{info:info,groups:gs,topics:topics,sources:sources},errors:E,listed:seen};
}
if(typeof module!=="undefined")module.exports={fapValidate:fapValidate,fapAssemble:fapAssemble};
/* node tools/validate.js [folder] [--out dist/content.json] */
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
  var fs=require("fs"),path=require("path"),args=process.argv.slice(2),oi=args.indexOf("--out"),out=oi>=0?args[oi+1]:null;
  if(oi>=0)args.splice(oi,2);
  var dir=args[0]||".",read=function(p){return JSON.parse(fs.readFileSync(path.join(dir,p),"utf8"));};
  var A=fapAssemble(read),E=A.errors.slice(),scenes=null;
  try{scenes=read("scenes.json");}catch(e){E.push("scenes.json: "+e.message);}
  try{fs.readdirSync(path.join(dir,"topics")).forEach(function(f){var id=f.replace(/\.json$/,"");if(/\.json$/.test(f)&&!A.listed[id])E.push("topics/"+f+" is not listed in any group of groups.json");});}catch(e){}
  if(!E.length)E=fapValidate(A.content,scenes);
  if(E.length){console.error("✗ "+E.length+(E.length>=30?"+":"")+" problem(s):\n - "+E.join("\n - "));process.exit(1);}
  var C=A.content;
  console.log("✓ valid: version "+C.info.v+" ("+C.info.date+"), "+C.topics.length+" topics in "+C.groups.length+" groups, "+Object.keys(C.sources).length+" sources");
  if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(C));console.log("✓ wrote "+out);}
}
