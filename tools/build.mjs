/* 자동 발행: 공개용 시트의 글을 페이지 파일 안에 넣어 _site 폴더에 만든다.
   실행은 깃허브가 맡는다 (.github/workflows/publish.yml).
   만든 페이지는 저장소에 커밋하지 않는다. 커밋하면 나중에 비공개로 돌린 글도 기록에 남기 때문이다.
   화면은 각 HTML 파일의 코드가 그대로 그리므로, 모양은 index.html, books/, geulgam/ 에서만 고치면 된다.
   시트를 제대로 읽지 못하면 멈추고, 홈페이지는 지난번에 만든 그대로 남는다. */
import {cp,mkdir,readdir,readFile,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {JSDOM,VirtualConsole} from "jsdom";

const 저장소=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const 결과=path.join(저장소,"_site");
const 사이트="https://slowlyhere.github.io";
const 시트="https://docs.google.com/spreadsheets/d/1pyaDHonH16N6LN5lmj_tANtt77fCCxph_m65IWH3R8Y/gviz/tq?tqx=out:csv&headers=1&sheet=";
const 필요한칸={공개:["번호","날짜","책","저자","쪽","질문","글","종류"],책장:["연도","책","저자","사진"]};
const 빼는것=new Set(["_site","node_modules","tools","README.md"]);

/* ---------- 시트 읽기 ---------- */
const csv=text=>{
  const rows=[];let row=[],f="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===","){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
    else f+=c}
  if(f!==""||row.length){row.push(f);rows.push(row)}
  return rows};
const 한번읽기=async 탭=>{
  const r=await fetch(시트+encodeURIComponent(탭),{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw new Error(`「${탭}」 탭 응답 ${r.status}`);
  const [머리=[],...줄]=csv(await r.text());
  /* 없는 탭을 물으면 구글이 다른 탭을 돌려주고, 수식이 덜 풀리면 칸 이름이 비므로 칸 이름을 확인한다 */
  const 없는칸=필요한칸[탭].filter(k=>!머리.some(h=>h.trim()===k));
  if(없는칸.length)throw new Error(`「${탭}」 탭에 칸이 없음: ${없는칸.join(", ")}`);
  if(!줄.length)throw new Error(`「${탭}」 탭이 비어 있음`);
  return [머리,...줄]};
const 읽기=async 탭=>{
  for(let 번=1;;번++)try{return await 한번읽기(탭)}catch(e){
    if(번===4)throw e;
    console.log(`${e.message}. 다시 읽습니다 (${번}/3)`);await new Promise(ok=>setTimeout(ok,번*10000))}};

/* ---------- 페이지 만들기 ---------- */
/* 원본 HTML에 글을 심고, 그 안의 코드를 돌려 그려진 화면을 HTML로 받는다. 조회수와 댓글은 방문자의 화면에서 채워진다 */
const 그리기=async(원본,주소,기준,심을것)=>{
  const 자리=/(<script type="application\/json" id="seed-data">)[^<]*(<\/script>)/;
  if(!자리.test(원본))throw new Error(`${주소}: 글을 심을 자리가 없음`);
  const 글=JSON.stringify(심을것).replace(/</g,"\\u003c");
  let html=원본.replace(자리,(_,앞,뒤)=>앞+글+뒤);
  if(기준)html=html.replace('<meta charset="utf-8">',m=>`${m}\n<base href="${기준}">`);
  const 오류=[],콘솔=new VirtualConsole();
  콘솔.on("jsdomError",e=>{if(e.type==="unhandled-exception")오류.push(e.cause||e)});
  const dom=new JSDOM(html,{url:사이트+주소,runScripts:"dangerously",virtualConsole:콘솔,
    beforeParse(w){w.fetch=()=>new Promise(()=>{})}});
  if(오류.length)throw new Error(`${주소}: ${오류[0].message}`);
  const 다된것=dom.serialize();dom.window.close();
  return 다된것};
const 쓰기=async(주소,내용)=>{
  const 곳=path.join(결과,주소,"index.html");
  await mkdir(path.dirname(곳),{recursive:true});await writeFile(곳,내용)};

const [공개,책장]=await Promise.all([읽기("공개"),읽기("책장")]);
const [머리,...줄]=공개;
const 칸=(줄,이름)=>(줄[머리.findIndex(h=>h.trim()===이름)]||"").trim();
const 쓸줄=줄.filter(r=>칸(r,"책")&&칸(r,"글")&&/^\d+$/.test(칸(r,"번호")));
const 인생인가=r=>["일상","묵상"].includes(칸(r,"종류"));
const 번호들=L=>L.map(r=>칸(r,"번호"));
const 겹침=번호들(쓸줄).filter((n,i,L)=>L.indexOf(n)!==i);
if(겹침.length)throw new Error(`시트에 같은 번호가 두 번 있음: ${겹침.join(", ")}`);
const 만든글={daily:번호들(쓸줄.filter(인생인가)),memo:번호들(쓸줄.filter(r=>!인생인가(r)))};

await rm(결과,{recursive:true,force:true});await mkdir(결과);
for(const 이름 of await readdir(저장소))
  if(!이름.startsWith(".")&&!빼는것.has(이름))await cp(path.join(저장소,이름),path.join(결과,이름),{recursive:true});

const 원본=async p=>readFile(path.join(저장소,p),"utf8");
const [첫화면,책화면,글감화면]=await Promise.all(["index.html","books/index.html","geulgam/index.html"].map(원본));
await 쓰기("/",await 그리기(첫화면,"/","",{탭:{공개,책장},만든글}));
await 쓰기("/books/",await 그리기(책화면,"/books/","",{탭:{공개,책장},만든글}));
await 쓰기("/geulgam/",await 그리기(글감화면,"/geulgam/","",{탭:{공개}}));
/* 글 페이지에는 그 글만 심는다 */
for(const r of 쓸줄){
  const 인생=인생인가(r),n=칸(r,"번호"),주소=인생?`/daily/${n}/`:`/books/${n}/`;
  const html=await 그리기(인생?첫화면:책화면,주소,인생?"/":"/books/",{탭:{공개:[머리,r]},만든글});
  if(!html.includes(`<link rel="canonical" href="${사이트}${주소}">`))throw new Error(`${주소}: 글이 그려지지 않음`);
  await 쓰기(주소,html)}

const 주소들=["/","/books/","/geulgam/",...만든글.daily.map(n=>`/daily/${n}/`),...만든글.memo.map(n=>`/books/${n}/`)];
await writeFile(path.join(결과,"sitemap.xml"),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${주소들.map(a=>`  <url><loc>${사이트}${a}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`인생 글 ${만든글.daily.length}편, 책 메모 ${만든글.memo.length}개를 페이지로 만들었습니다.`);
