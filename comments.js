/* 글마다 댓글. 방문자가 남긴 댓글은 구글 설문으로 들어가 원본 시트에 쌓이고,
   시트에서 「홈페이지」 칸을 「예」로 바꾼 것만 공개용 시트 「댓글」 탭을 거쳐 여기에 보인다.
   아래 설문 주소와 칸 번호를 비워 두면 화면에 아무것도 나오지 않는다.
   설문: 주소의 /d/e/ 와 /viewform 사이 글자. 칸: 설문 질문마다 붙은 번호(entry.숫자) */
{
const 설문="1FAIpQLSf0Cp3p8znPe83d6fkd2Iq2GpRB9rD1qlv7vCsKPJZ63sua6g";
const 칸={글:"entry.1617816934",이름:"entry.182450776",댓글:"entry.1765967664"};
const 탭="https://docs.google.com/spreadsheets/d/1pyaDHonH16N6LN5lmj_tANtt77fCCxph_m65IWH3R8Y/gviz/tq?tqx=out:csv&headers=1&sheet="+encodeURIComponent("댓글");
const 켜짐=설문&&칸.글&&칸.이름&&칸.댓글;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const csv=text=>{
  const rows=[];let row=[],f="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===","){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
    else f+=c}
  if(f!==""||row.length){row.push(f);rows.push(row)}
  return rows};
/* 「2026. 12. 24 오후 9:36:50」에서 날짜만 */
const 날=t=>{const m=t.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);return m?`${m[1]}.${m[2].padStart(2,"0")}.${m[3].padStart(2,"0")}`:""};

/* 공개된 댓글 읽기. 「글」 칸은 "memo-12 글 제목"처럼 앞에 글 이름이 온다. 읽지 못하면 null.
   없는 탭을 물으면 구글이 다른 탭을 돌려주므로 칸 이름을 확인한다 */
let 읽은것;
const 읽기=()=>읽은것??=fetch(탭,{cache:"no-store"}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{
  const [머리=[],...줄]=csv(t),h=머리.map(x=>x.trim()),[때,글,이름,말]=["타임스탬프","글","이름","댓글"].map(k=>h.indexOf(k));
  if(글<0||이름<0||말<0)return null;
  return 줄.filter(c=>(c[말]||"").trim()).map(c=>({글:(c[글]||"").trim().split(/\s/)[0],이름:(c[이름]||"").trim()||"손님",말:c[말].trim(),날:날(c[때]||"")}))}).catch(()=>null);

const 채우기=async 곳=>{
  const 상자=곳.querySelector("[data-comments]");if(!상자)return;
  const 모두=await 읽기(),L=(모두||[]).filter(x=>x.글===상자.dataset.comments);
  상자.querySelector("h3 span").textContent=L.length||"";
  상자.querySelector(".said").innerHTML=L.map(x=>`<li><b>${esc(x.이름)}</b>${x.날?` <small>${x.날}</small>`:""}<p>${esc(x.말)}</p></li>`).join("");
  상자.querySelector(".none").textContent=!모두?"댓글을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.":L.length?"":"아직 댓글이 없어요. 첫 댓글을 남겨 주세요.";
};

window.댓글={
  /* 글 하나를 연 화면의 맨 아래에 넣을 댓글 칸 */
  칸:(글,제목="")=>켜짐?`<section class="talk" data-comments="${esc(글)}" data-title="${esc(제목)}" aria-label="댓글">
    <h3>댓글 <span></span></h3><ul class="said"></ul><p class="none"></p>
    <form><label>이름<input name="이름" maxlength="20" required autocomplete="off" placeholder="별명도 좋아요"></label>
    <label>댓글<textarea name="댓글" maxlength="1000" rows="4" required></textarea></label>
    <p class="note">로그인 없이 남길 수 있어요. 글쓴이가 확인한 뒤 이곳에 보입니다.</p>
    <button type="submit">댓글 남기기</button><p class="done" role="status"></p></form></section>`:"",
  채우기:곳=>{if(켜짐)채우기(곳)},
  /* 메모 목록에서 그 글의 댓글로 가는 링크 */
  링크:(글,주소)=>켜짐?`<a class="tolk" href="${esc(주소)}" data-talk="${esc(글)}">댓글</a>`:"",
  수:async 곳=>{if(!켜짐)return;const 모두=await 읽기();if(모두)곳.querySelectorAll("[data-talk]").forEach(a=>{const n=모두.filter(x=>x.글===a.dataset.talk).length;a.textContent=n?`댓글 ${n}`:"댓글"})}
};

if(켜짐){
  const 모양=document.createElement("style");
  모양.textContent=`.talk{margin-top:36px;padding-top:24px;border-top:1px solid var(--line)}
.talk h3{font:700 21px/1.4 "Gowun Batang",serif;margin:0 0 12px}.talk h3 span{font-weight:400;color:var(--soft)}
.said{list-style:none;margin:0;padding:0}.said li{padding:14px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.said small{font-size:14px;color:var(--soft);margin-left:6px}
.talk .said p{margin:4px 0 0;font-size:16px;line-height:1.75;white-space:pre-line}
.talk .none,.talk .note,.talk .done{margin:0;font-size:15px;line-height:1.6;color:var(--soft)}.talk .none:empty,.talk .done:empty{display:none}
.talk form{display:grid;gap:14px;margin-top:22px}.talk label{display:grid;gap:6px;font-size:15px;font-weight:500}
.talk input,.talk textarea{font:inherit;font-size:16px;font-weight:400;line-height:1.6;width:100%;padding:10px 14px;border:1px solid var(--line);border-radius:10px;background:none;color:var(--ink)}.talk input{max-width:16em}.talk textarea{resize:vertical}
.talk ::placeholder{color:var(--soft);opacity:1}
.talk button{font:inherit;font-weight:500;justify-self:start;min-height:44px;padding:0 20px;border:1px solid currentColor;border-radius:22px;background:none;color:light-dark(#3f5a46,#c9dccd);cursor:pointer}.talk button:disabled{opacity:.6;cursor:default}
.talk :is(input,textarea,button):focus-visible,.tolk:focus-visible{outline:3px solid light-dark(#22408a,#9db4ef);outline-offset:2px}
.tolk{display:inline-flex;align-items:center;min-height:40px;font-size:14px;color:var(--soft);text-underline-offset:4px}`;
  document.head.append(모양);
  document.addEventListener("submit",async e=>{
    const f=e.target;if(!f.matches(".talk form"))return;e.preventDefault();
    const 상자=f.closest(".talk"),b=f.querySelector("button"),말=f.querySelector(".done");
    const 이름=f.elements.이름.value.trim(),글=f.elements.댓글.value.trim();
    if(!이름||!글){말.textContent="이름과 댓글을 모두 적어 주세요.";return}
    b.disabled=true;말.textContent="보내는 중입니다.";
    /* 구글은 다른 사이트에 결과를 알려 주지 않는다. 연결이 끊긴 때만 알 수 있다 */
    try{
      await fetch(`https://docs.google.com/forms/d/e/${설문}/formResponse`,{method:"POST",mode:"no-cors",
        body:new URLSearchParams({[칸.글]:`${상자.dataset.comments} ${상자.dataset.title}`.trim(),[칸.이름]:이름,[칸.댓글]:글})});
      f.reset();말.textContent="댓글을 보냈어요. 글쓴이가 확인한 뒤 이곳에 보입니다.";
    }catch{말.textContent="보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."}
    b.disabled=false});
}
}
