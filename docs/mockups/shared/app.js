// Shared sample data, figures and charts for the mockups. Every figure is worked out from DEALS.
const TODAY='2026-12-21', STAGES=['New','Qualified','Proposal','Negotiation','Won','Lost'], OPEN=STAGES.slice(0,4);
const PROB={New:10,Qualified:25,Proposal:50,Negotiation:75,Won:100,Lost:0};
const C={New:{base:'#06D6A0',dark:'#067A5D',tint:'#DAF9F1',on:'#073B4C'},Qualified:{base:'#FFC145',dark:'#8A5A00',tint:'#FFF6E3',on:'#073B4C'},
 Proposal:{base:'#F78C6B',dark:'#B0431F',tint:'#FEEEE9',on:'#073B4C'},Negotiation:{base:'#118AB2',dark:'#0D6E8F',tint:'#DBEDF3',on:'#fff'},
 Won:{base:'#073B4C',dark:'#073B4C',tint:'#E1E9EB',on:'#fff'},Lost:{base:'#9FB1B8',dark:'#4A6B78',tint:'#F0F4F5',on:'#073B4C'}};
// name | organization | value | stage | close date | probability set by hand, or the stage a lost deal came from
const DEALS=`Route planning rollout|Halden Freight|42000|New|2027-03-12
Clinic booking system|Marlow Dental Group|18500|New|2027-02-26
Store analytics pilot|Penhale & Co|9800|New|2026-12-16
Campus energy audit|Orrin College|27000|New|2027-04-09
Tenant portal|Castell Property|31000|New|2027-03-30
Warehouse scanners|Brightmoor Foods|36400|Qualified|2027-02-12
Fleet maintenance plan|Halden Freight|58000|Qualified|2027-03-05|35
Patient reminders|Corbel Health|22500|Qualified|2027-01-29
Loyalty program|Penhale & Co|16800|Qualified|2027-02-19
Yield monitoring|Tarn Valley Farms|44000|Qualified|2027-03-19
Cold chain tracking|Brightmoor Foods|74000|Proposal|2027-01-22
Site safety training|Rowan Construction|19500|Proposal|2026-12-09
Claims workflow|Lindqvist Insurance|62000|Proposal|2027-02-05|60
Solar monitoring|Aldous Energy|48500|Proposal|2027-01-15
Ward scheduling|Corbel Health|86000|Negotiation|2027-01-08
Annual support renewal|Rowan Construction|28000|Negotiation|2026-12-18|90
Grid reporting suite|Aldous Energy|95000|Negotiation|2027-01-20
Packing line sensors|Brightmoor Foods|46400|Won|2026-12-18
Policy document archive|Lindqvist Insurance|31000|Won|2026-12-10
Lettings website|Castell Property|19000|Won|2026-12-03
Depot network upgrade|Halden Freight|61000|Won|2026-11-26
Lab equipment tracking|Orrin College|28500|Won|2026-11-17
Practice phone system|Marlow Dental Group|22500|Won|2026-11-05
Battery storage study|Aldous Energy|52000|Won|2026-10-22
Site access control|Rowan Construction|32000|Won|2026-10-08
Triage forms|Corbel Health|39000|Won|2026-09-29
Irrigation controls|Tarn Valley Farms|34500|Won|2026-09-16
Till replacement|Penhale & Co|23500|Won|2026-09-04
Driver app|Halden Freight|47000|Won|2026-08-20
Agent dashboard|Lindqvist Insurance|29000|Won|2026-08-06
Allergen labeling|Brightmoor Foods|33500|Won|2026-07-23
Rent collection setup|Castell Property|25500|Won|2026-07-09
Meter data feed|Aldous Energy|41000|Won|2026-06-25
Student housing survey|Orrin College|18000|Won|2026-06-16
Equipment hire portal|Rowan Construction|29000|Won|2026-06-03
Records migration|Corbel Health|44000|Won|2026-05-21
Harvest planner|Tarn Valley Farms|20000|Won|2026-05-07
Dock scheduling|Halden Freight|36000|Won|2026-04-28
Broker training|Lindqvist Insurance|14500|Won|2026-04-15
Shop fit-out tracking|Penhale & Co|20500|Won|2026-04-02
Recipe costing|Brightmoor Foods|47000|Won|2026-03-18
Outage alerts|Aldous Energy|33000|Won|2026-02-24
Timetable import|Orrin College|19000|Won|2026-02-11
Hygienist rota|Marlow Dental Group|16500|Won|2026-01-27
Viewing calendar|Castell Property|22000|Won|2026-01-14
Export paperwork|Tarn Valley Farms|24000|Lost|2026-12-11|Proposal
Crane booking|Rowan Construction|38000|Lost|2026-11-13|Negotiation
Library kiosks|Orrin College|15500|Lost|2026-10-15|Qualified
Fraud checks|Lindqvist Insurance|57000|Lost|2026-08-27|Proposal
Window displays|Penhale & Co|8200|Lost|2026-06-11|New`.split('\n').map((l,id)=>{const[name,org,v,stage,close,x]=l.split('|');
 return{id,name,org,value:+v,stage,close,prob:x&&+x?+x:PROB[stage],from:stage==='Lost'?x:null}});
const FOLLOW=[['Call about the revised training dates','Site safety training','2026-12-15','call'],['Send the renewal contract for signature','Annual support renewal','2026-12-17','email'],['Check whether the pilot budget was approved','Store analytics pilot','2026-12-19','call'],
['Confirm the ward list with Priya Nandan','Ward scheduling','2026-12-21','call'],['Send case studies from other insurers','Claims workflow','2026-12-21','email'],
['Agree the installation window','Solar monitoring','2026-12-23','call'],['Share the sensor test results','Cold chain tracking','2026-12-29','email'],['Walk through reporting terms with Tomas Wren','Grid reporting suite','2027-01-05','call'],['Ask for the spring term calendar','Campus energy audit','2027-01-11','note']]
 .map(([text,on,date,type],id)=>({id,text,on,date,type,done:false}));
const RECENT=[['call','Talked through ward rota rules with Priya Nandan','Ward scheduling','Today, 10:40'],['email','Sent the updated proposal and price list','Cold chain tracking','Today, 09:15'],['stage','Moved from Negotiation to Won','Packing line sensors','18 Dec'],['note','Finance wants reports split by region','Grid reporting suite','18 Dec'],['stage','Moved from Qualified to Proposal','Solar monitoring','17 Dec'],['call','Left a message about the renewal','Annual support renewal','16 Dec'],['email','Shared the claims workflow outline','Claims workflow','15 Dec'],['stage','Moved from Proposal to Lost','Export paperwork','11 Dec'],['stage','Moved from Negotiation to Won','Policy document archive','10 Dec'],['note','Prefers to meet at the Leeds store','Loyalty program','9 Dec']]
 .map(([type,text,on,when])=>({type,text,on,when}));

const money=n=>'$'+Math.round(n).toLocaleString('en-US'), short=n=>!n?'$0':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':'$'+Math.round(n/1e3)+'K';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const date=(d,y=true)=>`${+d.slice(8)} ${MON[+d.slice(5,7)-1]}${y?' '+d.slice(0,4):''}`;
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5), plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const esc=s=>s.replace(/&/g,'&amp;');
const isOpen=d=>OPEN.includes(d.stage), lateDays=d=>isOpen(d)&&d.close<TODAY?days(d.close,TODAY):0;
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0), val=d=>d.value, exp=d=>d.value*d.prob/100;
const col=s=>{const a=DEALS.filter(d=>d.stage===s);return{stage:s,deals:a,n:a.length,value:sum(a,val),exp:sum(a,exp)}};
function figures(){
 const open=DEALS.filter(isOpen), won=DEALS.filter(d=>d.stage==='Won');
 const months=MON.map((m,i)=>{const k='2026-'+String(i+1).padStart(2,'0'),a=won.filter(d=>d.close.startsWith(k));return{m,rev:sum(a,val),n:a.length}});
 const reach=d=>STAGES.indexOf(d.stage==='Lost'?d.from:d.stage);
 const funnel=STAGES.slice(0,5).map((s,i)=>{const a=DEALS.filter(d=>reach(d)>=i);return{stage:s,n:a.length,value:sum(a,val)}});
 return{open:sum(open,val),openN:open.length,exp:sum(open,exp),months,now:months[11],prev:months[10],funnel,stages:OPEN.map(col),lateN:open.filter(lateDays).length};
}
const diffText=f=>{const d=f.now.rev-f.prev.rev;return `${money(Math.abs(d))} ${d<0?'less':'more'} than November`};

const P={dash:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',org:'<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M2 22h20M10 6h4M10 10h4M10 14h4M10 22v-4h4v4"/>',people:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',deal:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',board:'<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',plus:'<path d="M12 5v14M5 12h14"/>',call:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',email:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',note:'<path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9zM15 3v6h6"/>',stage:'<path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4"/>',check:'<path d="M20 6 9 17l-5-5"/>'};
const icon=(n,s=18,w=1.8)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const nav=v=>`<nav aria-label="Sections">${[['Dashboard','dash','dashboard'],['Organizations','org'],['Contacts','people'],['Deals','deal'],['Pipeline','board','pipeline']].map(([t,i,h])=>h?`<a href="#${h}" ${h===v?'aria-current="page"':''}>${icon(i)}<span>${t}</span></a>`:`<a aria-disabled="true" title="Not part of this mockup">${icon(i)}<span>${t}</span></a>`).join('')}</nav>`;
const addBtn=`<button class="btn">${icon('plus',16,2.4)}Add deal</button>`;
const latePill=d=>lateDays(d)?`<span class="pill late">Late ${plural(lateDays(d),'day')}</span>`:'';
const dueText=f=>f.date<TODAY?`<span class="pill late">Overdue ${plural(days(f.date,TODAY),'day')}</span>`:f.date===TODAY?`<span class="pill" style="color:var(--marigold-dark);background:var(--marigold-tint)">Today</span>`:`<span class="num small muted">${date(f.date,f.date>'2027')}</span>`;
const followItem=f=>`<li class="fu ${f.done?'done':''}"><button class="tick" data-done="${f.id}" aria-pressed="${f.done}" aria-label="Mark done: ${f.text}">${icon('check',12,3.5)}</button><div><p>${f.text}</p><a class="small muted" href="#dashboard">${f.on}</a></div><div style="flex:none">${dueText(f)}</div></li>`;
const actItem=a=>`<li class="act"><span class="ic">${icon(a.type,15)}</span><div><p>${a.text}</p><a class="small muted" href="#dashboard">${a.on}</a></div><span class="num small muted">${a.when}</span></li>`;

function lineChart(el,o){
 const m=figures().months,W=Math.max(240,el.clientWidth),H=o.h,l=46,r=18,t=26,b=26,max=120000,x=i=>l+16+(W-l-r-32)*i/11,y=v=>t+(H-t-b)*(1-v/max);
 const pts=m.map((d,i)=>`${x(i)},${y(d.rev)}`).join(' '),grid=o.grid||'#E3EAEC',lab=(i)=>`<text x="${x(i)+(i===11?16:0)}" y="${y(m[i].rev)-13}" text-anchor="middle" style="fill:${o.ink};font-weight:600;stroke:${o.bg||'#fff'};stroke-width:${i===11?0:6}px;paint-order:stroke">${short(m[i].rev)}</text>`;
 const top=m.reduce((k,d,i)=>d.rev>m[k].rev?i:k,0);
 el.innerHTML=`<svg class="chart" width="${W}" height="${H}" role="img" aria-label="Revenue won by month: ${m.map(d=>d.m+' '+money(d.rev)).join(', ')}">
 ${[0,40000,80000,120000].map(v=>`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end">${short(v)}</text>`).join('')}
 <polygon points="${x(0)},${y(0)} ${pts} ${x(11)},${y(0)}" fill="${o.fill}"/><polyline points="${pts}" fill="none" stroke="${o.stroke}" stroke-width="${o.w||2.5}" stroke-linejoin="round" stroke-linecap="round"/>
 ${m.map((d,i)=>`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${d.m}</text>`).join('')}${[top,11].map(i=>`<circle cx="${x(i)}" cy="${y(m[i].rev)}" r="5" fill="${o.stroke}" stroke="${o.bg||'#fff'}" stroke-width="2"/>`).join('')}${lab(top)}${lab(11)}
 ${m.map((d,i)=>`<g class="hit" data-tip="${d.m} 2026\n${money(d.rev)} won"><rect x="${x(i)-(x(1)-x(0))/2}" y="${t}" width="${x(1)-x(0)}" height="${H-t-b}" fill="transparent"/></g>`).join('')}</svg>`;
}
function barChart(el,o){
 const m=figures().months,W=Math.max(240,el.clientWidth),H=o.h,t=24,b=26,s=W/12,bw=Math.min(26,s-6),max=Math.max(...m.map(d=>d.n)),u=(H-t-b)/max;
 el.innerHTML=`<svg class="chart" width="${W}" height="${H}" role="img" aria-label="Deals won by month: ${m.map(d=>d.m+' '+d.n).join(', ')}">${m.map((d,i)=>{const h=d.n*u,x=i*s+(s-bw)/2,y=H-b-h,r=Math.min(4,h);
 return `<g data-tip="${d.m} 2026\n${plural(d.n,'deal')} won"><rect x="${i*s}" y="0" width="${s}" height="${H}" fill="transparent"/><path d="M${x} ${H-b}V${y+r}q0-${r} ${r}-${r}h${bw-2*r}q${r} 0 ${r} ${r}V${H-b}z" fill="${o.fill}"/><text x="${i*s+s/2}" y="${y-7}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${d.n}</text><text x="${i*s+s/2}" y="${H-7}" text-anchor="middle">${s<30?d.m[0]:d.m}</text></g>`}).join('')}</svg>`;
}

// Each mockup calls start({dashboard, pipeline, after}); the screen is chosen by the address, #dashboard or #pipeline.
function start(ui){
 const app=document.getElementById('app'),tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip'}));let drag=null;
 const view=()=>location.hash==='#pipeline'?'pipeline':'dashboard';
 const render=()=>{const pos={};app.querySelectorAll('[data-col]').forEach(c=>pos[c.dataset.col]=c.scrollTop);const v=view();app.className=v;app.innerHTML=ui[v](figures(),nav(v));if(v==='dashboard')ui.after();app.querySelectorAll('[data-col]').forEach(c=>c.scrollTop=pos[c.dataset.col]||0)};
 addEventListener('hashchange',()=>{render();scrollTo(0,0)});addEventListener('resize',render);
 document.fonts.ready.then(render);
 app.addEventListener('click',e=>{const b=e.target.closest('[data-done]');if(b){const f=FOLLOW[b.dataset.done];f.done=!f.done;render()}});
 app.addEventListener('mousemove',e=>{const g=e.target.closest('[data-tip]');tip.style.opacity=g?1:0;if(g){tip.textContent=g.dataset.tip;tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=e.clientY-14-tip.offsetHeight/2+'px'}});
 app.addEventListener('mouseleave',()=>tip.style.opacity=0);
 const gap=Object.assign(document.createElement('div'),{className:'gap'});
 app.addEventListener('dragstart',e=>{const c=e.target.closest('[data-card]');if(!c)return;drag=+c.dataset.card;e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='move';setTimeout(()=>c.classList.add('dragging'))});
 app.addEventListener('dragover',e=>{const c=e.target.closest('[data-col]');if(drag===null||!c)return;e.preventDefault();const next=[...c.querySelectorAll('[data-card]:not(.dragging)')].find(k=>{const r=k.getBoundingClientRect();return e.clientY<r.top+r.height/2});c.insertBefore(gap,next||null)});
 app.addEventListener('drop',e=>{const c=e.target.closest('[data-col]');if(drag===null||!c)return;e.preventDefault();let n=gap.nextElementSibling;while(n&&n.classList.contains('dragging'))n=n.nextElementSibling;const d=DEALS.find(x=>x.id===drag),s=c.dataset.col,before=n?+n.dataset.card:null;
  if(d.stage!==s){if(s==='Lost')d.from=isOpen(d)?d.stage:'Negotiation';d.stage=s;d.prob=PROB[s];if(!isOpen(d))d.close=TODAY}
  DEALS.splice(DEALS.indexOf(d),1);const i=before===null?-1:DEALS.findIndex(x=>x.id===before);i<0?DEALS.push(d):DEALS.splice(i,0,d);drag=null;gap.remove();render()});
 app.addEventListener('dragend',()=>{drag=null;gap.remove();app.querySelectorAll('.dragging').forEach(c=>c.classList.remove('dragging'))});
}
