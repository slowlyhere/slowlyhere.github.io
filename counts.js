/* 글마다 조회수와 추천(♡) 세기. 숫자는 GoatCounter(goatcounter.com)에 쌓인다.
   아래 주소에 가입할 때 만든 이름을 적으면 켜지고, 비워 두면 화면에 아무것도 나오지 않는다.
   예: 이름.goatcounter.com 이면 "이름"
   GoatCounter 설정에서 "Allow adding visitor counts on your website"를 켜야 숫자가 보인다.
   숫자는 최대 4시간 늦게 바뀐다. 같은 사람이 8시간 안에 다시 열면 한 번으로 센다. */
{
const 주소="slowlyhere";
const 서버=주소&&`https://${주소}.goatcounter.com`;
/* 글 이름은 memo-번호(책 메모)나 daily-번호(인생 글) */
const 글주소=글=>글.startsWith("memo-")?`/books/?memo=${글.slice(5)}`:`/#${글}`;
const 추천이름=글=>`like-${글}`;
const 저장={읽기:k=>{try{return localStorage.getItem(k)}catch{return null}},쓰기:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const 숫자=n=>n.toLocaleString("ko-KR");

/* 보내기: GoatCounter 스크립트가 준비되면 보낸다. 광고 차단 등으로 못 보내면 false */
const 준비=서버?new Promise(ok=>{
  window.goatcounter={...window.goatcounter,no_onload:true};
  const s=document.createElement("script");s.async=true;s.src="https://gc.zgo.at/count.js";s.dataset.goatcounter=서버+"/count";
  s.onload=()=>ok(true);s.onerror=()=>ok(false);document.head.append(s)}):Promise.resolve(false);
const 보내기=async v=>{
  if(!await 준비||!window.goatcounter.count||window.goatcounter.filter())return false;
  window.goatcounter.count(v);return true};

/* 전체 방문: 어느 화면으로 들어와도 같은 이름으로 보내므로, 한 사람이 8시간 안에 여러 글을 봐도 한 번으로 센다 */
const 방문이름="site-visit";
if(서버)보내기({path:방문이름,title:"홈페이지 전체 방문",event:true});

/* 숫자 읽기: 아직 아무도 열지 않은 글은 404와 함께 0이 온다. 읽지 못하면 null */
const 읽은것=new Map();
const 읽기=이름=>{
  if(!읽은것.has(이름))읽은것.set(이름,fetch(`${서버}/counter/${encodeURIComponent(이름)}.json`)
    .then(r=>r.ok||r.status===404?r.json():null).then(d=>d?+String(d.count).replace(/\D/g,"")||0:null).catch(()=>null));
  return 읽은것.get(이름)};

const 연글=new Set();
const 채우기=async 줄=>{
  const 글=줄.dataset.counts,내추천=저장.읽기(추천이름(글));
  const [조회,추천]=await Promise.all([읽기(글주소(글)),읽기(추천이름(글))]);
  /* 방금 연 글과 방금 누른 추천은 집계가 늦어도 바로 보이게 한다 */
  if(조회!==null)줄.querySelector(".views").textContent=`조회 ${숫자(Math.max(조회,연글.has(글)?1:0))}`;
  if(추천!==null)줄.querySelector(".like b").textContent=숫자(Math.max(추천,+내추천||0));
};
const 눈=서버&&"IntersectionObserver" in window?new IntersectionObserver(L=>L.forEach(e=>{if(e.isIntersecting){눈.unobserve(e.target);채우기(e.target)}}),{rootMargin:"200px"}):null;

window.세기={
  /* 글 아래에 넣을 줄 */
  줄:(글,제목="")=>{
    if(!서버)return "";
    const 눌렀나=!!저장.읽기(추천이름(글));
    return `<span class="counts" data-counts="${글}" data-title="${제목}"><span class="views"></span><button class="like" type="button" aria-pressed="${눌렀나}" aria-label="추천"><i aria-hidden="true">${눌렀나?"♥":"♡"}</i> <b></b></button><span class="like-say" role="status"></span></span>`},
  /* 화면에 새로 그린 줄의 숫자를 채운다. 목록에서는 보이는 글만 읽는다 */
  채우기:곳=>{if(서버)곳.querySelectorAll("[data-counts]").forEach(줄=>눈?눈.observe(줄):채우기(줄))},
  /* 글을 열었을 때 한 번 센다 */
  조회:(글,제목)=>{if(!서버||연글.has(글))return;연글.add(글);보내기({path:글주소(글),title:제목})},
  /* 글이 아닌 화면(첫 화면, 책장, 글감) */
  화면:()=>{if(서버)보내기({path:location.pathname})},
  /* 전체 방문 수를 보여 줄 칸을 채운다. 읽지 못하면 비워 둔다 */
  방문:async 칸=>{const n=서버?await 읽기(방문이름):null;if(n!==null)칸.textContent=`지금까지 방문 ${숫자(Math.max(n,1))}번`}
};

if(서버){
  const 모양=document.createElement("style");
  모양.textContent=`.counts{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:14px;color:var(--soft)}
.like{font:inherit;font-weight:500;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:22px;background:none;color:inherit;cursor:pointer}
.like i{font-style:normal}.like b{font-weight:500}.like:hover{border-color:currentColor}.like:focus-visible{outline:3px solid var(--pen);outline-offset:2px}
.like[aria-pressed=true]{color:light-dark(#b3362a,#ff8a7a);cursor:default}.views:empty,.like-say:empty{display:none}
.foot:has(.counts) .tags{flex-basis:100%}.foot .counts{margin-right:auto}`;
  document.head.append(모양);
  document.addEventListener("click",async e=>{
    const b=e.target.closest(".like");if(!b||b.getAttribute("aria-pressed")==="true"||b.dataset.busy)return;
    const 줄=b.closest("[data-counts]"),글=줄.dataset.counts;b.dataset.busy="1";
    const 됨=await 보내기({path:추천이름(글),title:`추천: ${줄.dataset.title||글}`,event:true});
    delete b.dataset.busy;
    if(!됨){const 말=줄.querySelector(".like-say");말.textContent="이 기기에서는 추천을 보낼 수 없어요";setTimeout(()=>{말.textContent=""},3000);return}
    const n=(await 읽기(추천이름(글))||0)+1;저장.쓰기(추천이름(글),n);
    b.setAttribute("aria-pressed","true");b.querySelector("i").textContent="♥";b.querySelector("b").textContent=숫자(n)});
}
}
