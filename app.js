/* ---------------- Data ---------------- */
const SALON = { name: "Aster", tag: "Salon" };
const EARN_RATE = 0.05;          // 5 points per ₹100 paid
const MAX_REDEEM = 0.30;         // points can cover up to 30% of an order
const WELCOME_POINTS = 100;
const FREE_DELIVERY_ABOVE = 999, DELIVERY_FEE = 49;
const DEMO_OTP = "1234";

const PRODUCTS = [
  {id:"p1",name:"Argan Repair Shampoo",size:"300 ml",price:549,cat:"Hair",color:"#7FA486",shape:"pump"},
  {id:"p2",name:"Silk Protein Conditioner",size:"300 ml",price:599,cat:"Hair",color:"#C9A26B",shape:"pump"},
  {id:"p3",name:"Onion & Rosemary Hair Oil",size:"100 ml",price:449,cat:"Hair",color:"#8C5A3C",shape:"dropper"},
  {id:"p4",name:"Keratin Smooth Hair Mask",size:"200 g",price:799,cat:"Hair",color:"#9C86C2",shape:"jar"},
  {id:"p5",name:"Frizz-Control Serum",size:"50 ml",price:699,cat:"Styling",color:"#C48BA3",shape:"dropper"},
  {id:"p6",name:"Matte Clay Wax",size:"75 g",price:499,cat:"Styling",color:"#5A6672",shape:"jar"},
  {id:"p7",name:"Vitamin C Face Wash",size:"100 ml",price:399,cat:"Skin",color:"#E2A646",shape:"tube"},
  {id:"p8",name:"Hydra Gel Moisturiser",size:"50 g",price:649,cat:"Skin",color:"#6FA3B5",shape:"jar"},
  {id:"p9",name:"Daily Sunscreen SPF 50",size:"60 ml",price:549,cat:"Skin",color:"#E8C07A",shape:"tube"},
  {id:"p10",name:"Sandalwood Beard Oil",size:"30 ml",price:399,cat:"Beard",color:"#6B4E3D",shape:"dropper"}
];

const PASSES = [
  {id:"silver",name:"Silver",months:3,price:999,servicePct:10,productPct:5,mult:1.25,cls:"",
    perks:["10% off every salon service","5% off store products","1.25× points on every purchase","Birthday month: free hair wash & blow-dry"]},
  {id:"gold",name:"Gold",months:6,price:2499,servicePct:15,productPct:10,mult:1.5,cls:"gold",popular:true,
    perks:["15% off every salon service","10% off store products","1.5× points on every purchase","One free hair spa during the pass","Priority weekend booking"]},
  {id:"platinum",name:"Platinum",months:12,price:4499,servicePct:20,productPct:15,mult:2,cls:"plat",
    perks:["20% off every salon service","15% off store products","2× points on every purchase","Free head massage every month","Two free hair spas a year","Priority booking, any day"]}
];

// scope: salon = redeemed at the counter, store = usable at checkout, points = credited instantly
const WHEEL = [
  {label:["10% OFF","service"],title:"10% off any salon service",kind:"percent",value:10,scope:"salon",weight:16},
  {label:["50","points"],title:"50 bonus points",kind:"points",value:50,scope:"points",weight:18},
  {label:["₹150 OFF","store"],title:"₹150 off store orders above ₹799",kind:"flat",value:150,min:799,scope:"store",weight:14},
  {label:["FREE","massage"],title:"Free 15-min head massage",kind:"free",scope:"salon",weight:10},
  {label:["TRY","tomorrow"],title:"No prize this time",kind:"none",weight:20},
  {label:["20% OFF","products"],title:"20% off store products",kind:"percent",value:20,scope:"store",weight:10},
  {label:["FREE","blow-dry"],title:"Free hair wash & blow-dry",kind:"free",scope:"salon",weight:8},
  {label:["100","points"],title:"100 bonus points",kind:"points",value:100,scope:"points",weight:4}
];

const MONTHLY = [
  {id:"m-bridal",big:"20%",small:"bridal",title:"Wedding season glow",desc:"20% off pre-bridal and bridal packages. Book at least 7 days ahead.",kind:"percent",value:20,scope:"salon"},
  {id:"m-store15",big:"15%",small:"store",title:"Hair-care restock",desc:"15% off store orders of ₹999 or more.",kind:"percent",value:15,min:999,scope:"store"},
  {id:"m-double",big:"2×",small:"points",title:"Double points",desc:"Earn twice the points on one store order this month.",kind:"pointsx",value:2,scope:"store"},
  {id:"m-weekday",big:"25%",small:"haircut",title:"Weekday happy hours",desc:"25% off haircuts, Monday to Thursday, 11 am – 4 pm.",kind:"percent",value:25,scope:"salon"},
  {id:"m-friend",big:"₹200",small:"each",title:"Bring a friend",desc:"You and a first-time friend each get ₹200 off services above ₹1,000.",kind:"flat",value:200,min:1000,scope:"salon"}
];

/* ---------------- State ---------------- */
const KEY = "aster-salon-demo-v1";
let DB = { users:{}, current:null };
try { const raw = localStorage.getItem(KEY); if (raw) DB = JSON.parse(raw) || DB; } catch(e) {}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e) {} }
const U = () => DB.current ? DB.users[DB.current] : null;

let LOGIN = { step:"phone", phone:"", err:"" };
let SHOPCAT = "All";
let OFFERTAB = "month";
let CO = freshCheckout();
let PAYNOTICE = false;
let LASTORDER = null;
let SPINNING = false, SPINRESULT = null, WHEELROT = 0, WHEELSHOWN = 0;
let RESETARMED = false;

function freshCheckout(){ return { delivery:"pickup", addr:{name:"",line:"",city:"",pin:""}, couponId:null, points:0, method:"upi", codeErr:"" }; }

/* ---------------- Helpers ---------------- */
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const todayKey = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const monthKey = () => todayKey().slice(0,7);
const monthName = () => new Date().toLocaleString("en-IN",{month:"long"});
const endOfMonth = () => { const d=new Date(); return new Date(d.getFullYear(), d.getMonth()+1, 0, 23,59,59).toISOString(); };
const daysLeftInMonth = () => { const d=new Date(); return new Date(d.getFullYear(), d.getMonth()+1, 0).getDate() - d.getDate(); };
const addDays = n => new Date(Date.now()+n*864e5).toISOString();
const fmtDate = iso => new Date(iso).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const rand = n => Array.from({length:n},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)]).join("");
const uid = () => Math.random().toString(36).slice(2,10);
function toast(msg){ const t=document.getElementById("toast"); t.textContent=msg; t.classList.remove("hide"); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.add("hide"),2600); }
function go(r){ if (location.hash === "#"+r) render(); else location.hash = r; }
function route(){ return (location.hash || "#home").slice(1) || "home"; }

function activePass(u){
  if (!u.membership) return null;
  if (new Date(u.membership.end) < new Date()) return null;
  return PASSES.find(p => p.id === u.membership.tier) || null;
}
function addHistory(u, text, pts){ u.history.unshift({ text, pts, date:new Date().toISOString() }); }
function cartCount(u){ return u.cart.reduce((s,c)=>s+c.qty,0); }
function offerValid(o){ return !o.used && new Date(o.expires) >= new Date(); }

const I = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  bag:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.3a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>',
  crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 4s0 4 4 4zm0 0s1.5-5 4-4 0 4-4 4z"/>',
  ticket:'<path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
const ico = (n, cls="ico") => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${I[n]}</svg>`;

function art(p){
  const c=p.color, cap="#2E3532";
  if (p.shape==="pump") return `<svg viewBox="0 0 80 100" aria-hidden="true"><rect x="34" y="5" width="24" height="5" rx="2.5" fill="${cap}"/><rect x="37" y="9" width="5" height="11" fill="${cap}"/><rect x="32" y="18" width="16" height="11" rx="2" fill="${cap}"/><rect x="21" y="28" width="38" height="66" rx="11" fill="${c}"/><rect x="27" y="50" width="26" height="24" rx="3" fill="#fff" opacity=".88"/><text x="40" y="65" text-anchor="middle" font-family="Georgia,serif" font-size="7" fill="#333" letter-spacing="1">ASTER</text></svg>`;
  if (p.shape==="dropper") return `<svg viewBox="0 0 80 100" aria-hidden="true"><rect x="35" y="4" width="10" height="16" rx="5" fill="${cap}"/><rect x="31" y="18" width="18" height="12" rx="2" fill="${cap}"/><rect x="22" y="30" width="36" height="64" rx="8" fill="${c}"/><rect x="28" y="50" width="24" height="24" rx="3" fill="#fff" opacity=".88"/><text x="40" y="65" text-anchor="middle" font-family="Georgia,serif" font-size="7" fill="#333" letter-spacing="1">ASTER</text></svg>`;
  if (p.shape==="tube") return `<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M20 8h40l-4 70H24z" fill="${c}"/><rect x="18" y="4" width="44" height="7" rx="2" fill="${c}" opacity=".7"/><rect x="30" y="78" width="20" height="16" rx="3" fill="${cap}"/><rect x="28" y="30" width="24" height="26" rx="3" fill="#fff" opacity=".88"/><text x="40" y="46" text-anchor="middle" font-family="Georgia,serif" font-size="7" fill="#333" letter-spacing="1">ASTER</text></svg>`;
  return `<svg viewBox="0 0 80 100" aria-hidden="true"><rect x="14" y="30" width="52" height="16" rx="4" fill="${cap}"/><rect x="12" y="44" width="56" height="44" rx="10" fill="${c}"/><rect x="24" y="54" width="32" height="22" rx="3" fill="#fff" opacity=".88"/><text x="40" y="68" text-anchor="middle" font-family="Georgia,serif" font-size="7" fill="#333" letter-spacing="1">ASTER</text></svg>`;
}
const tint = c => `background:color-mix(in srgb, ${c} 20%, var(--surface))`;

/* ---------------- Shell ---------------- */
function shell(content, active){
  const u=U(), n=cartCount(u);
  const tabs=[["home","Home","home"],["offers","Offers","tag"],["shop","Shop","bag"],["cart","Cart","cart"],["profile","Me","user"]];
  return `<div class="shell">
    <header class="topbar"><div class="topbar-in gutter">
      <a class="wordmark" href="#home"><b>${SALON.name}</b><small>${SALON.tag}</small></a>
      <a class="pts-chip" href="#profile" aria-label="Your points"><i></i><span class="num">${u.points.toLocaleString("en-IN")}</span> pts</a>
    </div></header>
    <main class="gutter">${content}</main>
    <nav class="tabbar" aria-label="Main"><div class="tabbar-in">
      ${tabs.map(([r,l,i])=>`<a class="tab ${active===r?"on":""}" href="#${r}">${ico(i)}<span>${l}</span>${r==="cart"&&n?`<em class="badge">${n}</em>`:""}</a>`).join("")}
    </div></nav>
  </div>`;
}
const backLink = (to,label) => `<a class="back" href="#${to}">${ico("back")}${label}</a>`;

/* ---------------- Login ---------------- */
function viewLogin(){
  const L=LOGIN;
  let form="";
  if (L.step==="phone") form = `
      <div class="page-title"><h1 style="font-size:26px">Sign in or join</h1><p class="muted small">Use your mobile number. New members get ${WELCOME_POINTS} welcome points.</p></div>
      <div class="field"><label for="ph">Mobile number</label>
        <div class="phone-wrap"><span class="cc">+91</span><input id="ph" class="input" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="98765 43210" value="${esc(L.phone)}"></div></div>
      ${L.err?`<p class="err">${L.err}</p>`:""}
      <button class="btn btn-primary btn-block" data-act="sendOtp">Send OTP</button>`;
  if (L.step==="otp") form = `
      <div class="page-title"><h1 style="font-size:26px">Enter the OTP</h1><p class="muted small">Sent to +91 ${esc(L.phone)} · <button class="link" data-act="editPhone">Change</button></p></div>
      <div class="field"><label for="otp">4-digit code</label><input id="otp" class="input num" inputmode="numeric" maxlength="4" autocomplete="one-time-code" placeholder="••••" style="letter-spacing:.5em;font-size:22px;text-align:center"></div>
      <p class="demo-note">Demo mode: no SMS is sent. Use code <b>${DEMO_OTP}</b>.</p>
      ${L.err?`<p class="err">${L.err}</p>`:""}
      <button class="btn btn-primary btn-block" data-act="verifyOtp">Verify &amp; continue</button>`;
  if (L.step==="name") form = `
      <div class="page-title"><h1 style="font-size:26px">Welcome to ${SALON.name}</h1><p class="muted small">One last thing. What should we call you?</p></div>
      <div class="field"><label for="nm">Your name</label><input id="nm" class="input" autocomplete="name" placeholder="Priya Sharma"></div>
      <div class="field"><label for="bd">Birthday (optional)</label><input id="bd" class="input" type="date"></div>
      ${L.err?`<p class="err">${L.err}</p>`:""}
      <button class="btn btn-gold btn-block" data-act="createAccount">Create my account</button>`;
  return `<div class="shell login">
    <section class="login-hero"><div class="gutter" style="position:relative;z-index:1">
      <p class="eyebrow" style="color:var(--on-brand-muted)">${SALON.name} ${SALON.tag} · Rewards</p>
      <h1 style="margin-top:10px">Every visit<br>earns you more.</h1>
      <p>Spin for a treat, claim this month's offers, and turn every purchase into points off your next bill.</p>
      <div class="login-perks"><span>Daily spin</span><span>Membership passes</span><span>Monthly offers</span><span>5% back in points</span></div>
    </div><div class="rings"></div></section>
    <section class="login-card gutter">${form}</section>
  </div>`;
}

/* ---------------- Home ---------------- */
function viewHome(){
  const u=U(), pass=activePass(u), spun=u.lastSpin===todayKey();
  const live=u.offers.filter(offerValid).length;
  return shell(`
    <div class="page-title"><p class="eyebrow">Hello</p><h1>${esc(u.name.split(" ")[0])}, welcome${u.orders.length||u.history.length>1?" back":""}</h1></div>

    <section class="loyal" aria-label="Your loyalty card">
      <div class="row between" style="position:relative;z-index:1">
        <span class="lbl">Points balance</span>
        <span class="tier">${pass?pass.name+" member":"Aster member"}</span>
      </div>
      <div style="position:relative;z-index:1"><div class="pts">${u.points.toLocaleString("en-IN")}</div><p class="small" style="color:var(--on-brand-muted);margin-top:6px">Worth ${inr(u.points)} off · 1 point = ₹1</p></div>
      <div class="loyal-foot">
        <div><span class="lbl">Member ID</span><div class="mid">${u.memberId}</div></div>
        <button class="btn btn-sm btn-onbrand" data-act="showCard">Show at counter</button>
      </div>
    </section>

    <a class="spin-promo" href="#spin">
      <span class="mini" aria-hidden="true"></span>
      <span style="flex:1"><b>${spun?"You've spun today":"Your daily spin is ready"}</b><span>${spun?"Come back tomorrow for another try":"Spin the wheel to win a salon treat"}</span></span>
      <span class="btn btn-sm btn-primary">${spun?"View":"Spin"}</span>
    </a>

    <section class="tiles">
      <a class="tile" href="#offers"><span class="t-ico">${ico("tag")}</span><b>${monthName()} offers</b><span>${MONTHLY.length} offers · ${daysLeftInMonth()} days left</span></a>
      <a class="tile" href="#passes"><span class="t-ico">${ico("crown")}</span><b>Membership</b><span>${pass?"Active till "+fmtDate(u.membership.end):"Passes from "+inr(PASSES[0].price)}</span></a>
      <a class="tile" href="#shop"><span class="t-ico">${ico("bag")}</span><b>Shop products</b><span>Our own hair &amp; skin range</span></a>
      <a class="tile" href="#mine" data-act="myOffers"><span class="t-ico">${ico("ticket")}</span><b>My offers</b><span>${live} ready to use</span></a>
    </section>

    <section class="section">
      <div class="section-head"><h2>How points work</h2></div>
      <div class="how">
        <div><b>5%</b><span>back in points on every purchase</span></div>
        <div><b>₹1</b><span>off for each point you redeem</span></div>
        <div><b>30%</b><span>of any bill can be paid with points</span></div>
      </div>
      <p class="small muted">Shop online or pay at the salon counter. Show your member ID and staff will add the points to your account.</p>
    </section>
  `,"home");
}

/* ---------------- Offers ---------------- */
function offerCard(o, actionHtml){
  return `<article class="offer">
    <div class="stub"><b>${o.big}</b><small>${o.small}</small></div>
    <div class="body"><b>${esc(o.title)}</b><p class="small muted">${esc(o.desc)}</p>
      <div class="meta">${actionHtml}</div></div>
  </article>`;
}
function stubFor(o){
  if (o.kind==="percent") return {big:o.value+"%",small:"off"};
  if (o.kind==="flat") return {big:"₹"+o.value,small:"off"};
  if (o.kind==="pointsx") return {big:o.value+"×",small:"points"};
  return {big:"Free",small:"treat"};
}
function viewOffers(){
  const u=U();
  const mine=u.offers.slice().sort((a,b)=>(offerValid(b)-offerValid(a)) || (new Date(b.got)-new Date(a.got)));
  let body;
  if (OFFERTAB==="month"){
    body = `<p class="small muted">${monthName()} offers end in ${daysLeftInMonth()} day${daysLeftInMonth()===1?"":"s"}. Claim one to add it to My offers.</p>
      <div class="stack">${MONTHLY.map(m=>{
        const claimed=u.offers.some(o=>o.src===m.id+"@"+monthKey());
        const where = m.scope==="store"?'<span class="pill pill-gold">Online store</span>':'<span class="pill pill-mute">At the salon</span>';
        return offerCard(m, `${where}<span style="flex:1"></span>${claimed?'<span class="pill pill-ok">Claimed</span>':`<button class="btn btn-sm btn-primary" data-act="claim" data-id="${m.id}">Claim</button>`}`);
      }).join("")}</div>`;
  } else {
    body = mine.length ? `<div class="stack">${mine.map(o=>{
      const s=stubFor(o), valid=offerValid(o);
      const status = o.used?'<span class="pill pill-mute">Used</span>':(!valid?'<span class="pill pill-danger">Expired</span>':(o.scope==="store"?'<span class="pill pill-gold">Use at checkout</span>':'<span class="pill pill-ok">Show at counter</span>'));
      return offerCard({...o,...s}, `<span class="code">${o.code}</span>${status}<span class="small muted" style="width:100%">${o.used?"Used":"Valid till"} ${fmtDate(o.used?o.usedOn:o.expires)} · from ${o.from}</span>`);
    }).join("")}</div>` : `<div class="empty"><b style="color:var(--ink)">No offers yet</b><span class="small">Spin the wheel or claim a monthly offer to get started.</span><a class="btn btn-sm btn-primary" href="#spin">Spin the wheel</a></div>`;
  }
  return shell(`
    <div class="page-title"><p class="eyebrow">Offers</p><h1>Treats for you</h1></div>
    <a class="spin-promo" href="#spin"><span class="mini" aria-hidden="true"></span><span style="flex:1"><b>Spin the wheel</b><span>${u.lastSpin===todayKey()?"Next spin tomorrow":"One free spin every day"}</span></span><span class="btn btn-sm btn-primary">Go</span></a>
    <div class="seg" role="tablist"><button class="${OFFERTAB==="month"?"on":""}" data-act="offerTab" data-id="month">This month</button><button class="${OFFERTAB==="mine"?"on":""}" data-act="offerTab" data-id="mine">My offers (${u.offers.filter(offerValid).length})</button></div>
    ${body}
  `,"offers");
}

/* ---------------- Spin ---------------- */
function viewSpin(){
  const u=U(), spun=u.lastSpin===todayKey();
  let res="";
  if (SPINRESULT){
    const w=SPINRESULT;
    if (w.kind==="none") res=`<div class="result"><h3>So close!</h3><p class="small">No prize this time. Your next spin unlocks tomorrow.</p></div>`;
    else if (w.kind==="points") res=`<div class="result"><p class="eyebrow" style="color:var(--gold-ink)">You won</p><h3>${w.title}</h3><p class="small">Added to your balance. You now have <b>${u.points}</b> points.</p></div>`;
    else res=`<div class="result"><p class="eyebrow" style="color:var(--gold-ink)">You won</p><h3>${w.title}</h3><p class="small">${w.scope==="store"?"Saved to My offers. Apply it at checkout.":"Saved to My offers. Show the code at the counter on your next visit."} Valid 14 days.</p><a class="btn btn-sm btn-primary" href="#mine" data-act="myOffers">See my offers</a></div>`;
  }
  return shell(`
    ${backLink("home","Home")}
    <div class="page-title"><p class="eyebrow">Daily spin</p><h1>Spin to win a treat</h1><p class="small muted">One spin per day for every member. Prizes are saved to your account.</p></div>
    <div class="wheel-stage"><div class="pointer"></div><canvas id="wheel" width="640" height="640" aria-label="Prize wheel"></canvas><div class="hub">${SALON.name[0]}</div></div>
    <button class="btn btn-gold btn-block" data-act="spin" ${spun||SPINNING?"disabled":""}>${SPINNING?"Spinning…":(spun?"Next spin unlocks tomorrow":"Spin the wheel")}</button>
    ${res}
    <section class="section"><div class="section-head"><h2 style="font-size:18px">Prizes on the wheel</h2></div>
      <div class="prize-list">${WHEEL.filter(w=>w.kind!=="none").map(w=>`<div>${w.title}</div>`).join("")}</div>
      ${spun?`<button class="link" data-act="resetSpin" style="align-self:flex-start">Demo only: allow another spin today</button>`:""}
    </section>
  `,"offers");
}
function cssVar(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function drawWheel(){
  const c=document.getElementById("wheel"); if(!c) return;
  const ctx=c.getContext("2d"), S=c.width, r=S/2, n=WHEEL.length, seg=Math.PI*2/n;
  const fills=[cssVar("--brand"),cssVar("--gold-soft"),cssVar("--brand-2"),cssVar("--surface")];
  const inks=[cssVar("--on-brand"),cssVar("--gold-ink"),cssVar("--on-brand"),cssVar("--ink")];
  ctx.clearRect(0,0,S,S);
  for(let i=0;i<n;i++){
    const a0=-Math.PI/2 - seg/2 + i*seg;
    ctx.beginPath(); ctx.moveTo(r,r); ctx.arc(r,r,r,a0,a0+seg); ctx.closePath();
    ctx.fillStyle=fills[i%4]; ctx.fill();
    ctx.strokeStyle=cssVar("--gold"); ctx.lineWidth=2; ctx.stroke();
    ctx.save(); ctx.translate(r,r); ctx.rotate(a0+seg/2);
    ctx.fillStyle=inks[i%4]; ctx.textAlign="right"; ctx.textBaseline="middle";
    ctx.font="800 30px Manrope, system-ui, sans-serif"; ctx.fillText(WHEEL[i].label[0], r-34, -14);
    ctx.font="600 22px Manrope, system-ui, sans-serif"; ctx.fillText(WHEEL[i].label[1], r-34, 18);
    ctx.restore();
  }
  c.style.transition="none"; c.style.transform=`rotate(${WHEELSHOWN}deg)`;
}
function doSpin(){
  const u=U(); if (u.lastSpin===todayKey()||SPINNING) return;
  const total=WHEEL.reduce((s,w)=>s+w.weight,0); let x=Math.random()*total, idx=0;
  for(let i=0;i<WHEEL.length;i++){ x-=WHEEL[i].weight; if(x<0){idx=i;break;} }
  const segDeg=360/WHEEL.length;
  const target=(360 - idx*segDeg) % 360, jitter=(Math.random()-.5)*segDeg*0.6;
  const base=Math.ceil(WHEELROT/360)*360;
  WHEELROT = base + 360*6 + target + jitter;
  SPINNING=true; SPINRESULT=null; render();
  const c=document.getElementById("wheel");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches, dur=reduce?600:4600;
  requestAnimationFrame(()=>{ c.style.transition=`transform ${dur}ms cubic-bezier(.12,.7,.12,1)`; c.style.transform=`rotate(${WHEELROT}deg)`; });
  setTimeout(()=>finishSpin(idx), dur+80);
}
function finishSpin(idx){
  const u=U(), w=WHEEL[idx];
  WHEELSHOWN=WHEELROT;
  u.lastSpin=todayKey();
  if (w.kind==="points"){ u.points+=w.value; addHistory(u,"Spin the wheel prize",w.value); }
  else if (w.kind!=="none"){
    u.offers.unshift({id:uid(),title:w.title,desc:w.scope==="store"?(w.min?`On store orders above ${inr(w.min)}.`:"On any store order."):"Redeem at the salon on your next visit.",kind:w.kind,value:w.value,min:w.min,scope:w.scope,code:"SPN-"+rand(5),got:new Date().toISOString(),expires:addDays(14),from:"Daily spin",used:false});
  }
  save(); SPINNING=false; SPINRESULT=w; render();
  toast(w.kind==="none"?"No prize this time":"You won: "+w.title);
}

/* ---------------- Passes ---------------- */
function viewPasses(){
  const u=U(), pass=activePass(u), inCart=u.cart.find(c=>c.kind==="pass");
  return shell(`
    ${backLink("home","Home")}
    <div class="page-title"><p class="eyebrow">Membership passes</p><h1>Save on every visit</h1>
      <p class="small muted">${pass?`You're a <b>${pass.name}</b> member until ${fmtDate(u.membership.end)}. Buying again extends your pass.`:"Buy a pass once and the discounts apply on every visit and order until it ends."}</p></div>
    <div class="stack" style="gap:14px">${PASSES.map(p=>`
      <article class="pass ${p.cls}">
        <div class="pass-head">
          <div><p class="eyebrow" ${p.cls==="plat"?'style="color:var(--on-brand-muted)"':""}>${p.months} months</p><h3>${p.name}</h3></div>
          <div style="text-align:right"><div class="price">${inr(p.price)}</div><small class="muted small">${inr(p.price/p.months)}/month</small></div>
        </div>
        ${p.popular?'<span class="pill pill-gold" style="align-self:flex-start">Most chosen</span>':""}
        ${pass&&pass.id===p.id?'<span class="pill pill-ok" style="align-self:flex-start">Your current pass</span>':""}
        <ul class="perks">${p.perks.map(x=>`<li>${x}</li>`).join("")}</ul>
        ${inCart&&inCart.id===p.id?`<a class="btn ${p.cls==="plat"?"btn-gold":"btn-primary"} btn-block" href="#cart">In your cart · View cart</a>`
          :`<button class="btn ${p.cls==="plat"?"btn-gold":"btn-primary"} btn-block" data-act="addPass" data-id="${p.id}">${pass&&pass.id===p.id?"Extend":"Get"} ${p.name} · ${inr(p.price)}</button>`}
      </article>`).join("")}</div>
    <p class="small muted">Passes are personal and linked to your mobile number. Service discounts apply at the salon counter when you show your member ID.</p>
  `,"home");
}

/* ---------------- Shop ---------------- */
function qtyOf(u,id){ const c=u.cart.find(c=>c.kind==="product"&&c.id===id); return c?c.qty:0; }
function viewShop(){
  const u=U(), pass=activePass(u);
  const cats=["All",...new Set(PRODUCTS.map(p=>p.cat))];
  const list=PRODUCTS.filter(p=>SHOPCAT==="All"||p.cat===SHOPCAT);
  return shell(`
    <div class="page-title"><p class="eyebrow">${SALON.name} own range</p><h1>Shop products</h1>
      <p class="small muted">Earn ${Math.round(EARN_RATE*100*(pass?pass.mult:1)*10)/10}% back in points${pass?` and ${pass.productPct}% member discount`:""} on every order. Free delivery above ${inr(FREE_DELIVERY_ABOVE)}, or pick up at the salon.</p></div>
    <div class="chips" role="tablist">${cats.map(c=>`<button class="chip ${SHOPCAT===c?"on":""}" data-act="cat" data-id="${c}">${c}</button>`).join("")}</div>
    <div class="grid">${list.map(p=>{ const q=qtyOf(u,p.id); return `
      <article class="prod">
        <div class="art" style="${tint(p.color)}">${art(p)}</div>
        <div class="info"><span class="name">${p.name}</span><span class="size">${p.size}</span>
          <div class="buy"><span class="p">${inr(p.price)}</span>
            ${q?`<span class="stepper"><button data-act="dec" data-id="${p.id}" aria-label="Remove one">−</button><span>${q}</span><button data-act="inc" data-id="${p.id}" aria-label="Add one">+</button></span>`
               :`<button class="add" data-act="inc" data-id="${p.id}" aria-label="Add ${p.name} to cart">+</button>`}
          </div></div>
      </article>`; }).join("")}</div>
    ${cartCount(u)?`<div class="sticky-cta"><div class="in gutter"><a class="btn btn-primary btn-block" href="#cart">View cart · ${cartCount(u)} item${cartCount(u)>1?"s":""} · ${inr(bill(u).sub)}</a></div></div>`:""}
  `,"shop");
}

/* ---------------- Cart & bill ---------------- */
function cartItems(u){
  return u.cart.map(c=>({...c, item: c.kind==="product"?PRODUCTS.find(p=>p.id===c.id):PASSES.find(p=>p.id===c.id)})).filter(c=>c.item);
}
function couponCheck(o, prodBase){
  if (!offerValid(o)) return {ok:false,msg:"This offer has expired or was already used."};
  if (o.scope!=="store") return {ok:false,msg:"This offer is redeemed at the salon, not online."};
  if (o.kind!=="pointsx" && prodBase<=0) return {ok:false,msg:"This offer applies to products only. Add a product to use it."};
  if (o.min && prodBase<o.min) return {ok:false,msg:`Add ${inr(o.min-prodBase)} more in products to use this offer.`};
  return {ok:true};
}
function bill(u){
  const items=cartItems(u);
  const prodSub=items.filter(i=>i.kind==="product").reduce((s,i)=>s+i.item.price*i.qty,0);
  const passSub=items.filter(i=>i.kind==="pass").reduce((s,i)=>s+i.item.price*i.qty,0);
  const sub=prodSub+passSub, pass=activePass(u);
  const memberDisc=pass?Math.round(prodSub*pass.productPct/100):0;
  const prodBase=prodSub-memberDisc;
  let coupon=null, couponDisc=0, couponErr="", couponOk=false;
  if (CO.couponId){
    coupon=u.offers.find(o=>o.id===CO.couponId);
    if (coupon){ const ch=couponCheck(coupon,prodBase); couponOk=ch.ok; couponErr=ch.ok?"":ch.msg;
      if (ch.ok){ if(coupon.kind==="percent") couponDisc=Math.round(prodBase*coupon.value/100); if(coupon.kind==="flat") couponDisc=Math.min(coupon.value,prodBase); } }
  }
  const afterDisc=sub-memberDisc-couponDisc;
  const hasProducts=prodSub>0;
  const delivery=(CO.delivery==="home"&&hasProducts)?(afterDisc>=FREE_DELIVERY_ABOVE?0:DELIVERY_FEE):0;
  const maxPts=Math.max(0,Math.min(u.points,Math.floor(afterDisc*MAX_REDEEM)));
  const pts=Math.min(CO.points,maxPts);
  let mult=pass?pass.mult:1; if(coupon&&couponOk&&coupon.kind==="pointsx") mult*=coupon.value;
  const total=afterDisc-pts+delivery;
  const earn=Math.floor((afterDisc-pts)*EARN_RATE*mult);
  return {items,prodSub,passSub,sub,pass,memberDisc,coupon,couponOk,couponErr,couponDisc,afterDisc,delivery,maxPts,pts,total,earn,mult,hasProducts};
}
function lineHtml(i, editable){
  const p=i.item;
  if (i.kind==="pass") return `<div class="line"><div class="thumb passthumb">${p.name[0]}</div><div class="mid"><b>${p.name} membership pass</b><span class="small muted">${p.months} months · starts on payment</span></div>
    <div class="right"><b class="num">${inr(p.price)}</b>${editable?`<button class="link" data-act="removePass" data-id="${p.id}">Remove</button>`:""}</div></div>`;
  return `<div class="line"><div class="thumb" style="${tint(p.color)}">${art(p)}</div><div class="mid"><b>${p.name}</b><span class="small muted">${p.size} · ${inr(p.price)} each</span></div>
    <div class="right"><b class="num">${inr(p.price*i.qty)}</b>${editable?`<span class="stepper"><button data-act="dec" data-id="${p.id}" aria-label="Remove one">−</button><span>${i.qty}</span><button data-act="inc" data-id="${p.id}" aria-label="Add one">+</button></span>`:`<span class="small muted">Qty ${i.qty}</span>`}</div></div>`;
}
function billRows(b, full){
  return `<div class="bill">
    <div class="r"><span>Subtotal</span><span>${inr(b.sub)}</span></div>
    ${b.memberDisc?`<div class="r save"><span>${b.pass.name} member discount (${b.pass.productPct}% on products)</span><span>−${inr(b.memberDisc)}</span></div>`:""}
    ${full&&b.couponDisc?`<div class="r save"><span>Offer ${b.coupon.code}</span><span>−${inr(b.couponDisc)}</span></div>`:""}
    ${full&&b.pts?`<div class="r save"><span>Points redeemed (${b.pts})</span><span>−${inr(b.pts)}</span></div>`:""}
    ${full&&b.hasProducts?`<div class="r"><span>${CO.delivery==="home"?"Home delivery":"Pick up at salon"}</span><span>${b.delivery?inr(b.delivery):"Free"}</span></div>`:""}
    <div class="r total"><span>${full?"To pay":"Total"}</span><span>${inr(full?b.total:b.sub-b.memberDisc)}</span></div>
    <p class="small muted">Prices include all taxes.</p>
  </div>`;
}
function viewCart(){
  const u=U(), b=bill(u);
  if (!b.items.length) return shell(`
    <div class="page-title"><p class="eyebrow">Cart</p><h1>Your cart</h1></div>
    <div class="empty"><b style="color:var(--ink)">Your cart is empty</b><span class="small">Add products from our range or pick a membership pass.</span>
      <div class="row"><a class="btn btn-sm btn-primary" href="#shop">Shop products</a><a class="btn btn-sm btn-line" href="#passes">See passes</a></div></div>`,"cart");
  const earnPreview=Math.floor((b.sub-b.memberDisc)*EARN_RATE*b.mult);
  return shell(`
    <div class="page-title"><p class="eyebrow">Cart</p><h1>Your cart</h1></div>
    <section class="card" style="padding-block:4px">${b.items.map(i=>lineHtml(i,true)).join("")}</section>
    <section class="card">${billRows(b,false)}</section>
    <div class="earn-note"><span class="pts-chip" style="background:none;border:0;padding:0;color:inherit"><i></i></span>You'll earn about ${earnPreview} points on this order</div>
    <p class="small muted">You can apply offers and redeem your ${u.points} points on the next step.</p>
    <div class="sticky-cta"><div class="in gutter"><a class="btn btn-primary btn-block" href="#checkout">Checkout · ${inr(b.sub-b.memberDisc)}</a></div></div>
  `,"cart");
}

/* ---------------- Checkout ---------------- */
function steps(n){
  const s=["Cart","Details","Payment"];
  return `<div class="steps">${s.map((t,i)=>`<span class="${i<n?"on":""}"><span class="dot">${i+1}</span>${t}</span>${i<2?'<span class="bar"></span>':""}`).join("")}</div>`;
}
function viewCheckout(){
  const u=U(), b=bill(u);
  if (!b.items.length) { setTimeout(()=>go("cart")); return shell("","cart"); }
  const storeOffers=u.offers.filter(o=>o.scope==="store"&&offerValid(o));
  const A=CO.addr;
  return shell(`
    ${backLink("cart","Cart")}
    ${steps(2)}
    <div class="page-title"><h1>Checkout</h1></div>

    ${b.hasProducts?`<section class="section"><h2 style="font-size:19px">How do you want your products?</h2>
      <label class="opt ${CO.delivery==="pickup"?"on":""}"><input type="radio" name="dl" value="pickup" data-bind="delivery" ${CO.delivery==="pickup"?"checked":""}><span class="o-body"><b>Pick up at the salon</b><span class="small muted">Free · ready in 2 hours during salon hours</span></span></label>
      <label class="opt ${CO.delivery==="home"?"on":""}"><input type="radio" name="dl" value="home" data-bind="delivery" ${CO.delivery==="home"?"checked":""}><span class="o-body"><b>Home delivery</b><span class="small muted">${inr(DELIVERY_FEE)}, free above ${inr(FREE_DELIVERY_ABOVE)} · 2–4 days</span></span></label>
      ${CO.delivery==="home"?`<div class="card stack">
        <div class="field"><label for="a-name">Full name</label><input id="a-name" class="input" data-addr="name" value="${esc(A.name||u.name)}" autocomplete="name"></div>
        <div class="field"><label for="a-line">Address</label><input id="a-line" class="input" data-addr="line" value="${esc(A.line)}" placeholder="Flat, building, street, area" autocomplete="street-address"></div>
        <div class="two"><div class="field"><label for="a-city">City</label><input id="a-city" class="input" data-addr="city" value="${esc(A.city)}" autocomplete="address-level2"></div>
        <div class="field"><label for="a-pin">PIN code</label><input id="a-pin" class="input num" data-addr="pin" inputmode="numeric" maxlength="6" value="${esc(A.pin)}" autocomplete="postal-code"></div></div>
        <p class="err" id="addrErr" hidden></p>
      </div>`:""}
    </section>`:""}

    <section class="section"><h2 style="font-size:19px">Apply an offer</h2>
      ${storeOffers.length?storeOffers.map(o=>{ const ch=couponCheck(o,b.prodSub-b.memberDisc); return `
        <label class="opt ${CO.couponId===o.id?"on":""} ${ch.ok?"":"disabled"}"><input type="radio" name="cp" value="${o.id}" data-bind="coupon" ${CO.couponId===o.id?"checked":""} ${ch.ok?"":"disabled"}>
          <span class="o-body"><b>${esc(o.title)}</b><span class="small muted">${ch.ok?`<span class="code">${o.code}</span> · valid till ${fmtDate(o.expires)}`:ch.msg}</span></span></label>`; }).join("")
        + (CO.couponId?`<button class="link" data-act="clearCoupon" style="align-self:flex-start">Remove offer</button>`:"")
        :`<p class="small muted">No store offers in your account yet. Win one on the <a class="link" href="#spin">daily spin</a> or claim one from <a class="link" href="#offers">${monthName()} offers</a>.</p>`}
      <div class="row" style="align-items:stretch"><input id="codeIn" class="input" placeholder="Have a code? e.g. SPN-AB12C" style="flex:1;min-width:0;text-transform:uppercase"><button class="btn btn-line" data-act="applyCode">Apply</button></div>
      ${CO.codeErr?`<p class="err">${CO.codeErr}</p>`:""}
    </section>

    <section class="section"><h2 style="font-size:19px">Use your points</h2>
      <div class="card pts-box" id="ptsBox">${ptsBoxHtml(u,b)}</div>
    </section>

    <section class="card" id="billBox">${billRows(b,true)}</section>
    <div class="earn-note" id="earnBox">You'll earn ${b.earn} points on this order${b.mult>1?` (${b.mult}× bonus)`:""}</div>
    <button class="btn btn-primary btn-block" data-act="toPayment">Continue to payment · <span id="ctaAmt">${inr(b.total)}</span></button>
  `,"cart");
}
function ptsBoxHtml(u,b){
  if (!u.points) return `<p class="small muted">You have no points yet. You'll earn your first points with this order.</p>`;
  return `<div class="row between"><div><div class="pts-val">${b.pts}</div><span class="small muted">of ${u.points} points · saves ${inr(b.pts)}</span></div>
      <button class="btn btn-sm btn-ghost" data-act="maxPts">${b.pts===b.maxPts&&b.maxPts>0?"Using max":"Use max ("+b.maxPts+")"}</button></div>
    <input type="range" class="range" id="ptsRange" min="0" max="${b.maxPts}" step="1" value="${b.pts}" ${b.maxPts?"":"disabled"} aria-label="Points to redeem">
    <p class="small muted">Points can cover up to 30% of this order (max ${b.maxPts} here).</p>`;
}
function refreshBill(full){
  const u=U(), b=bill(u);
  const bb=document.getElementById("billBox"); if(bb) bb.innerHTML=billRows(b,true);
  const eb=document.getElementById("earnBox"); if(eb) eb.textContent=`You'll earn ${b.earn} points on this order${b.mult>1?` (${b.mult}× bonus)`:""}`;
  const ca=document.getElementById("ctaAmt"); if(ca) ca.textContent=inr(b.total);
  if (full){ const pb=document.getElementById("ptsBox"); if(pb) pb.innerHTML=ptsBoxHtml(u,b); }
  else { const pb=document.getElementById("ptsBox"); if(pb){ pb.querySelector(".pts-val").textContent=b.pts; pb.querySelector(".pts-val + span").textContent=`of ${u.points} points · saves ${inr(b.pts)}`; const mb=pb.querySelector('[data-act="maxPts"]'); if(mb) mb.textContent=(b.pts===b.maxPts&&b.maxPts>0)?"Using max":"Use max ("+b.maxPts+")"; } }
}

/* ---------------- Payment ---------------- */
function viewPayment(){
  const u=U(), b=bill(u);
  if (!b.items.length) { setTimeout(()=>go("cart")); return shell("","cart"); }
  const methods=[["upi","UPI","Google Pay, PhonePe, Paytm or any UPI app"],["card","Credit or debit card","Visa, Mastercard, RuPay"],["netbanking","Net banking","All major Indian banks"],["counter","Pay at the salon",b.hasProducts&&CO.delivery==="pickup"||!b.hasProducts?"Pay when you pick up or visit":"Only for salon pickup"]];
  const counterOk = !(b.hasProducts && CO.delivery==="home");
  return shell(`
    ${backLink("checkout","Checkout")}
    ${steps(3)}
    <div class="page-title"><h1>Payment</h1><p class="small muted">${b.items.length} item${b.items.length>1?"s":""} · ${CO.delivery==="home"&&b.hasProducts?"Home delivery":"Salon pickup"}</p></div>
    <section class="card" style="padding-block:4px">${b.items.map(i=>lineHtml(i,false)).join("")}</section>
    <section class="card">${billRows(b,true)}</section>
    <section class="section"><h2 style="font-size:19px">Choose a payment method</h2>
      ${methods.map(([id,t,d])=>{ const dis=id==="counter"&&!counterOk; return `<label class="opt ${CO.method===id?"on":""} ${dis?"disabled":""}"><input type="radio" name="pm" value="${id}" data-bind="method" ${CO.method===id?"checked":""} ${dis?"disabled":""}><span class="o-body"><b>${t}</b><span class="small muted">${d}</span></span></label>`; }).join("")}
    </section>
    ${PAYNOTICE?`<div class="notice"><b>Payment gateway not connected yet</b><p class="small">This is where the payment window (for example Razorpay, PayU or Cashfree) will open once it's linked. No money has been charged.</p>
      <button class="btn btn-ghost btn-block" data-act="simulatePay">Demo: mark as paid to see points credited</button></div>`:""}
    <button class="btn btn-gold btn-block" data-act="pay">Pay ${inr(b.total)}</button>
    <p class="small muted" style="text-align:center">You'll earn ${b.earn} points once payment succeeds.</p>
  `,"cart");
}
function simulatePay(){
  const u=U(), b=bill(u);
  const order={ id:"AS"+Date.now().toString().slice(-6), date:new Date().toISOString(),
    items:b.items.map(i=>({kind:i.kind,name:i.kind==="pass"?i.item.name+" membership pass":i.item.name,qty:i.qty,price:i.item.price})),
    total:b.total, pts:b.pts, earn:b.earn, delivery:b.hasProducts?CO.delivery:"none", method:CO.method, coupon:b.couponOk?b.coupon.code:null };
  if (b.pts){ u.points-=b.pts; addHistory(u,`Redeemed on order #${order.id}`,-b.pts); }
  if (b.couponOk){ b.coupon.used=true; b.coupon.usedOn=new Date().toISOString(); }
  b.items.filter(i=>i.kind==="pass").forEach(i=>{
    const cur=u.membership&&new Date(u.membership.end)>new Date()?new Date(u.membership.end):new Date();
    const end=new Date(cur); end.setMonth(end.getMonth()+i.item.months);
    u.membership={tier:i.item.id,start:new Date().toISOString(),end:end.toISOString()};
  });
  if (b.earn){ u.points+=b.earn; addHistory(u,`Earned on order #${order.id}`,b.earn); }
  u.orders.unshift(order); u.cart=[]; save();
  LASTORDER=order; CO=freshCheckout(); PAYNOTICE=false; go("success");
}
function viewSuccess(){
  const u=U(), o=LASTORDER;
  if(!o){ setTimeout(()=>go("home")); return shell("","home"); }
  return shell(`
    <div class="success"><div class="tick">${ico("check")}</div>
      <p class="eyebrow">Order #${o.id} · demo</p><h1 style="font-size:30px">Order placed</h1>
      <p class="muted small">${o.delivery==="home"?"We'll deliver in 2–4 days.":o.delivery==="pickup"?"Pick it up at the salon after 2 hours.":"Your pass is active now."}</p></div>
    <section class="loyal"><div style="position:relative;z-index:1"><span class="lbl">Points earned</span><div class="pts">+${o.earn}</div>
      <p class="small" style="color:var(--on-brand-muted);margin-top:6px">${o.pts?`You used ${o.pts} points. `:""}New balance: <b style="color:var(--on-brand)">${u.points} points</b></p></div></section>
    <section class="card">${o.items.map(i=>`<div class="row between small" style="padding:4px 0"><span>${i.name} × ${i.qty}</span><span class="num">${inr(i.price*i.qty)}</span></div>`).join("")}
      <div class="row between" style="border-top:1px solid var(--line);margin-top:8px;padding-top:8px;font-weight:800"><span>Paid</span><span class="num">${inr(o.total)}</span></div></section>
    <div class="two"><a class="btn btn-line" href="#shop">Keep shopping</a><a class="btn btn-primary" href="#home">Home</a></div>
  `,"cart");
}

/* ---------------- Profile ---------------- */
function viewProfile(){
  const u=U(), pass=activePass(u);
  return shell(`
    <div class="page-title"><p class="eyebrow">Your account</p><h1>${esc(u.name)}</h1><p class="small muted">+91 ${u.phone} · member since ${fmtDate(u.joined)}</p></div>
    <section class="loyal">
      <div class="row between" style="position:relative;z-index:1"><span class="lbl">Points balance</span><span class="tier">${pass?pass.name+" member":"Aster member"}</span></div>
      <div class="pts" style="position:relative;z-index:1">${u.points.toLocaleString("en-IN")}</div>
      <div class="loyal-foot"><div><span class="lbl">Member ID</span><div class="mid">${u.memberId}</div></div><button class="btn btn-sm btn-onbrand" data-act="showCard">Show at counter</button></div>
    </section>
    <section class="card stack">
      <div class="row between"><b>Membership</b>${pass?`<span class="pill pill-ok">Active</span>`:`<span class="pill pill-mute">None</span>`}</div>
      <p class="small muted">${pass?`${pass.name} pass · ${pass.servicePct}% off services, ${pass.productPct}% off products, ${pass.mult}× points · ends ${fmtDate(u.membership.end)}`:"Get a pass to save on every visit and earn points faster."}</p>
      <a class="btn btn-sm btn-line" href="#passes" style="align-self:flex-start">${pass?"Extend pass":"See passes"}</a>
    </section>
    <section class="section"><div class="section-head"><h2>Points history</h2></div>
      <div class="card hist" style="padding-block:4px">${u.history.length?u.history.slice(0,12).map(h=>`<div class="h"><span><span style="display:block">${esc(h.text)}</span><span class="small muted">${fmtDate(h.date)}</span></span><span class="${h.pts>0?"plus":"minus"}">${h.pts>0?"+":"−"}${Math.abs(h.pts)}</span></div>`).join(""):'<p class="small muted" style="padding:12px 0">No activity yet.</p>'}</div>
    </section>
    <section class="section"><div class="section-head"><h2>Orders</h2></div>
      ${u.orders.length?`<div class="card hist" style="padding-block:4px">${u.orders.map(o=>`<div class="h"><span><span style="display:block">#${o.id} · ${o.items.length} item${o.items.length>1?"s":""}</span><span class="small muted">${fmtDate(o.date)} · +${o.earn} pts</span></span><b class="num">${inr(o.total)}</b></div>`).join("")}</div>`
        :'<div class="empty"><span class="small">No orders yet.</span><a class="btn btn-sm btn-primary" href="#shop">Shop products</a></div>'}
    </section>
    <div class="two"><button class="btn btn-line" data-act="logout">Log out</button><button class="btn btn-ghost" data-act="resetAll" style="color:var(--danger)">${RESETARMED?"Tap again to erase":"Reset demo data"}</button></div>
  `,"profile");
}
function showCard(){
  const u=U();
  const ov=document.createElement("div"); ov.className="overlay"; ov.innerHTML=`<div class="sheet" role="dialog" aria-label="Member card">
    <p class="eyebrow">${SALON.name} ${SALON.tag} member</p><h2 style="font-size:24px">${esc(u.name)}</h2>
    <canvas id="bar" width="600" height="152"></canvas><div class="bigid">${u.memberId}</div>
    <p class="small muted">Show this at the counter. Staff will apply your offers and add points for your visit.</p>
    <button class="btn btn-primary btn-block" data-close>Done</button></div>`;
  document.body.appendChild(ov);
  ov.addEventListener("click",e=>{ if(e.target===ov||e.target.hasAttribute("data-close")) ov.remove(); });
  const c=ov.querySelector("#bar"), ctx=c.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,600,152); ctx.fillStyle="#111";
  let x=24, seed=[...u.memberId].reduce((s,ch)=>s*31+ch.charCodeAt(0),7);
  while(x<576){ seed=(seed*1103515245+12345)&0x7fffffff; const w=2+(seed%4)*2; if((seed>>3)%2) ctx.fillRect(x,16,w,120); x+=w+2+((seed>>5)%3)*2; }
}

/* ---------------- Render ---------------- */
function render(){
  const app=document.getElementById("app");
  if (!U()){ app.innerHTML=viewLogin(); return; }
  const r=route();
  const views={home:viewHome,offers:viewOffers,mine:()=>{OFFERTAB="mine";return viewOffers();},spin:viewSpin,passes:viewPasses,shop:viewShop,cart:viewCart,checkout:viewCheckout,payment:viewPayment,success:viewSuccess,profile:viewProfile};
  if (r!=="profile") RESETARMED=false;
  if (r!=="payment") PAYNOTICE=false;
  app.innerHTML=(views[r]||viewHome)();
  if (r==="spin") drawWheel();
  if (!SPINNING) window.scrollTo({top:0});
}
let lastRoute=route();
window.addEventListener("hashchange",()=>{ const r=route(); if(r==="offers"&&lastRoute!=="mine") {} lastRoute=r; if(r!=="spin") SPINRESULT=null; render(); });

/* ---------------- Actions ---------------- */
const A = {
  sendOtp(){ const v=(document.getElementById("ph").value||"").replace(/\D/g,""); if(!/^[6-9]\d{9}$/.test(v)){ LOGIN.err="Enter a valid 10-digit Indian mobile number."; LOGIN.phone=v; render(); return; } LOGIN={step:"otp",phone:v,err:""}; render(); setTimeout(()=>document.getElementById("otp")?.focus(),50); },
  editPhone(){ LOGIN.step="phone"; LOGIN.err=""; render(); },
  verifyOtp(){ const v=(document.getElementById("otp").value||"").trim(); if(v!==DEMO_OTP){ LOGIN.err="That code doesn't match. In this demo the code is "+DEMO_OTP+"."; render(); return; }
    if (DB.users[LOGIN.phone]){ DB.current=LOGIN.phone; save(); LOGIN={step:"phone",phone:"",err:""}; location.hash="home"; render(); toast("Welcome back"); }
    else { LOGIN.step="name"; LOGIN.err=""; render(); } },
  createAccount(){ const n=(document.getElementById("nm").value||"").trim(); if(n.length<2){ LOGIN.err="Please enter your name."; render(); return; }
    const p=LOGIN.phone, now=new Date().toISOString();
    DB.users[p]={phone:p,name:n,birthday:document.getElementById("bd").value||null,memberId:"AST"+String(Math.floor(100000+Math.random()*900000)),points:WELCOME_POINTS,
      history:[{text:"Welcome bonus",pts:WELCOME_POINTS,date:now}],offers:[],cart:[],orders:[],membership:null,lastSpin:null,joined:now};
    DB.current=p; save(); LOGIN={step:"phone",phone:"",err:""}; location.hash="home"; render(); toast(`Account created · ${WELCOME_POINTS} points added`); },
  logout(){ DB.current=null; save(); CO=freshCheckout(); location.hash=""; render(); },
  resetAll(){ if(!RESETARMED){ RESETARMED=true; render(); return; } DB={users:{},current:null}; save(); RESETARMED=false; CO=freshCheckout(); location.hash=""; render(); },
  showCard,
  myOffers(_,el,e){ e.preventDefault(); OFFERTAB="mine"; go("offers"); },
  offerTab(id){ OFFERTAB=id; render(); },
  claim(id){ const u=U(), m=MONTHLY.find(x=>x.id===id); if(!m) return;
    u.offers.unshift({id:uid(),title:m.title,desc:m.desc,kind:m.kind,value:m.value,min:m.min,scope:m.scope,code:"M"+rand(2)+"-"+rand(4),got:new Date().toISOString(),expires:endOfMonth(),from:monthName()+" offers",src:m.id+"@"+monthKey(),used:false});
    save(); render(); toast("Saved to My offers"); },
  spin(){ doSpin(); },
  resetSpin(){ const u=U(); u.lastSpin=null; save(); SPINRESULT=null; render(); },
  cat(id){ SHOPCAT=id; render(); },
  inc(id){ const u=U(); const c=u.cart.find(c=>c.kind==="product"&&c.id===id); if(c) c.qty++; else { u.cart.push({kind:"product",id,qty:1}); toast("Added to cart"); } save(); keepScroll(); },
  dec(id){ const u=U(); const c=u.cart.find(c=>c.kind==="product"&&c.id===id); if(!c) return; c.qty--; if(c.qty<=0) u.cart=u.cart.filter(x=>x!==c); save(); keepScroll(); },
  addPass(id){ const u=U(); u.cart=u.cart.filter(c=>c.kind!=="pass"); u.cart.push({kind:"pass",id,qty:1}); save(); toast("Pass added to cart"); go("cart"); },
  removePass(id){ const u=U(); u.cart=u.cart.filter(c=>!(c.kind==="pass"&&c.id===id)); save(); keepScroll(); },
  clearCoupon(){ CO.couponId=null; keepScroll(); },
  applyCode(){ const u=U(), v=(document.getElementById("codeIn").value||"").trim().toUpperCase(); const o=u.offers.find(x=>x.code===v);
    if(!v){ CO.codeErr="Type a code first."; }
    else if(!o){ CO.codeErr="We couldn't find that code in your account."; }
    else { const b=bill(u), ch=couponCheck(o,b.prodSub-b.memberDisc); if(ch.ok){ CO.couponId=o.id; CO.codeErr=""; toast("Offer applied"); } else CO.codeErr=ch.msg; }
    keepScroll(); },
  maxPts(){ const b=bill(U()); CO.points=b.maxPts; const r=document.getElementById("ptsRange"); if(r) r.value=b.maxPts; refreshBill(false); },
  toPayment(){ const u=U(), b=bill(u);
    if (b.hasProducts && CO.delivery==="home"){ const a=CO.addr; if(!a.name) a.name=u.name; const errEl=document.getElementById("addrErr");
      let msg=""; if(!a.line||a.line.length<6) msg="Enter your full address."; else if(!a.city) msg="Enter your city."; else if(!/^\d{6}$/.test(a.pin)) msg="Enter a 6-digit PIN code.";
      if(msg){ errEl.textContent=msg; errEl.hidden=false; errEl.scrollIntoView({block:"center",behavior:"smooth"}); return; } }
    if (CO.method==="counter" && b.hasProducts && CO.delivery==="home") CO.method="upi";
    CO.points=b.pts; go("payment"); },
  pay(){ PAYNOTICE=true; keepScroll(); setTimeout(()=>document.querySelector(".notice")?.scrollIntoView({block:"center",behavior:"smooth"}),30); },
  simulatePay
};
function keepScroll(){ const y=window.scrollY; const s=SPINNING; SPINNING=true; render(); SPINNING=s; window.scrollTo({top:y}); }

document.addEventListener("click",e=>{
  const el=e.target.closest("[data-act]"); if(!el) return;
  const fn=A[el.dataset.act]; if(!fn) return;
  if (el.tagName==="BUTTON") e.preventDefault();
  fn(el.dataset.id, el, e);
});
document.addEventListener("change",e=>{
  const t=e.target, k=t.dataset&&t.dataset.bind; if(!k) return;
  if (k==="delivery"){ CO.delivery=t.value; if(t.value==="home"&&CO.method==="counter") CO.method="upi"; keepScroll(); }
  if (k==="coupon"){ CO.couponId=t.value; CO.codeErr=""; keepScroll(); }
  if (k==="method"){ CO.method=t.value; PAYNOTICE=false; keepScroll(); }
});
document.addEventListener("input",e=>{
  const t=e.target;
  if (t.id==="ptsRange"){ CO.points=+t.value; refreshBill(false); }
  if (t.dataset&&t.dataset.addr){ CO.addr[t.dataset.addr]=t.value; const er=document.getElementById("addrErr"); if(er) er.hidden=true; }
  if (t.id==="ph"||t.id==="otp"||(t.dataset&&t.dataset.addr==="pin")) t.value=t.value.replace(/\D/g,"");
});
document.addEventListener("keydown",e=>{
  if (e.key!=="Enter") return;
  if (e.target.id==="ph") A.sendOtp(); else if (e.target.id==="otp") A.verifyOtp(); else if (e.target.id==="nm") A.createAccount(); else if (e.target.id==="codeIn") A.applyCode();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{ if(route()==="spin") drawWheel(); });
new MutationObserver(()=>{ if(route()==="spin"&&U()&&!SPINNING) drawWheel(); }).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

render();
