const roles={LPN:['My intelligent shift',['25|Assigned residents','8|Treatments','4|Draft notes'],['Review handoff','Review medication schedule','Complete assigned treatments']],RN:['Clinical coordination',['25|Assigned residents','5|Assessments','3|Follow-ups'],['Review changes in condition','Coordinate delegated tasks','Review provider responses']],STNA:['My resident care',['25|Hall residents','8|Assigned residents','14|Care tasks'],['Review ADL assignments','Review transfer precautions','Request assistance']],ADON:['Daily clinical operations',['100|Residents','4|Halls','9|Follow-ups'],['Review hall workload','Coordinate staffing support','Review admission readiness']],DON:['Clinical command center',['100|Residents','4|Halls','6|Quality actions'],['Review clinical exceptions','Review quality trends','Prepare morning briefing']],Administrator:['Facility operations',['100|Census','4|Halls','5|Open shifts'],['Review staffing costs','Review admissions pipeline','Review department actions']],Staffing:['Workforce management',['4|Halls','5|Open shifts','2|Credential reviews'],['Review coverage','Review shift requests','Check qualifications']],Compliance:['Quality and compliance',['4|Audits','6|Actions','3|Policy reviews'],['Review audit evidence','Track corrective actions','Prepare survey readiness report']]};function show(r){const [h,s,t]=roles[r];document.getElementById('heading').textContent=h;document.getElementById('stats').innerHTML=s.map(x=>{let [v,l]=x.split('|');return `<div class="stat"><strong>${v}</strong>${l}</div>`}).join('');document.getElementById('tasks').innerHTML=t.map(x=>`<div class="task">${x}</div>`).join('');document.querySelectorAll('#tabs button').forEach(b=>{b.classList.toggle('active',b.textContent===r);b.setAttribute('aria-pressed',b.textContent===r)})}Object.keys(roles).forEach(r=>{let b=document.createElement('button');b.textContent=r;b.onclick=()=>show(r);document.getElementById('tabs').append(b)});show('LPN');document.getElementById('modules').innerHTML=[['Clinical','Resident care, shift workflows and documentation'],['Intelligence','Context-aware workflow assistance'],['Workforce','Scheduling, staffing and coordination'],['Leadership','Facility-wide operational visibility'],['Compliance','Quality improvement and survey readiness'],['Academy','Orientation and professional development'],['Live','Facility-wide operational command center'],['Connect','Closed-loop communication and interdisciplinary coordination']].map(([n,d],i)=>`<article class="module"><b>0${i+1}</b><h3>Facet ${n}</h3><p>${d}</p></article>`).join('')+'<a class="module module-cta" href="/app"><b>See it running</b><h3>Open the live platform</h3><p>Sign in with a demo account. Fictional residents only.</p></a>';const hallData=[['Ruby',94,3,1],['Emerald',72,8,4],['Sapphire',89,2,1],['Diamond',96,5,2]];function hallSelect(i){const [name,percent,follow,help]=hallData[i];document.getElementById('hallname').textContent=name+' Hall';document.getElementById('halldetail').innerHTML=`<p><strong>25 residents</strong></p><p>${follow} outstanding follow-ups</p><p>${help} open assistance requests</p><p>${percent}% scheduled task completion</p>`;document.querySelectorAll('.hall').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}hallData.forEach(([name,p],i)=>{const b=document.createElement('button');b.className='hall';b.innerHTML=`${name} Hall · ${p}%<div class="track"><i style="width:${p}%"></i></div>`;b.onclick=()=>hallSelect(i);document.getElementById('halls').append(b)});hallSelect(0);function calc(){const ids=['shifts','minutes','wage','days'];const [n,m,w,d]=ids.map(id=>{const v=+document.getElementById(id).value;document.getElementById(id+'out').textContent=v;return v});const h=n*m/60*d;const money=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});document.getElementById('annual').textContent=money(h*w);document.getElementById('hours').textContent=h.toLocaleString('en-US',{maximumFractionDigits:1})+' hours per year';document.getElementById('monthly').textContent=money(h*w/12)+' monthly time value'}['shifts','minutes','wage','days'].forEach(id=>document.getElementById(id).addEventListener('input',calc));calc();
const $=id=>document.getElementById(id);const daySteps=[['7:00 AM','Start your shift','Review handoff, assignments, verified orders and outstanding responsibilities.'],['8:00 AM','Organize your med pass','Review scheduled medications and resident-specific requirements.'],['10:00 AM','Coordinate the facility','Leadership reviews staffing, admissions and outstanding actions.'],['12:00 PM','Request support','Send an assistance request to the appropriate supervisor.'],['2:00 PM','Review afternoon responsibilities','Review assigned treatments, medications and documentation.'],['3:00 PM','Complete handoff','Communicate unresolved responsibilities to the incoming shift.']];let dayIndex=0;function renderDay(){let [t,h,d]=daySteps[dayIndex];$('daytime').textContent=t;$('daytitle').textContent=h;$('daydesc').textContent=d;$('prevday').disabled=dayIndex===0;$('nextday').textContent=dayIndex===5?'Restart':'Continue shift';$('dayprogress').replaceChildren(...daySteps.map((x,i)=>{let b=document.createElement('button');b.className=i<=dayIndex?'active':'';b.setAttribute('aria-label','Go to '+x[0]);b.onclick=()=>{dayIndex=i;renderDay()};return b}))}$('prevday').onclick=()=>{dayIndex--;renderDay()};$('nextday').onclick=()=>{dayIndex=(dayIndex+1)%6;renderDay()};renderDay();
function choices(id,items,fn){$(id).replaceChildren(...items.map((x,i)=>{let b=document.createElement('button');b.textContent=x;b.setAttribute('aria-pressed','false');b.onclick=()=>{Array.from($(id).children).forEach(y=>y.setAttribute('aria-pressed',String(y===b)));fn(i)};return b}))}
const qa=[['What should I focus on during my shift?','Review the handoff and verified orders. The fictional workspace has 25 assigned residents, eight treatments and four draft notes.'],['Which hall needs support?','Emerald Hall has four open assistance requests. Review coverage with the charge nurse.'],['Prepare my morning meeting','Review two incoming admissions, five open shifts and outstanding clinical follow-ups.'],['Are we ready for a survey?','Review six sample corrective actions and three policy reviews. This does not establish regulatory compliance.']];choices('questions',qa.map(x=>x[0]),i=>{$('answerq').textContent=qa[i][0];$('answera').textContent=qa[i][1]});
const divisions=[['Clinical','Resident care and clinical workflows'],['Intelligence','Role-aware assistance'],['Workforce','Staffing and scheduling'],['Leadership','Management and reporting'],['Compliance','Quality and survey readiness'],['Academy','Education and onboarding'],['Live','Facility operations'],['Connect','Interdepartmental communication']];choices('orbit',divisions.map(x=>'Facet '+x[0]),i=>{$('orbitname').textContent='Facet '+divisions[i][0];$('orbitdesc').textContent=divisions[i][1]});
const scenarios=[['New admission',['Admissions verifies information','Housekeeping prepares room','Nursing reviews admission assessment and medication reconciliation','Dietary reviews verified requirements','Therapy reviews ordered referral','Business office reviews coverage','Leadership monitors readiness']],['Change of condition',['Caregiver reports observation promptly','Nurse assesses and follows escalation policy','Provider contacted as indicated','Assigned follow-up is documented and handed off']],['Fall response',['Follow immediate facility safety and assessment procedures','Notify appropriate clinician and leadership','Document verified facts','Assign follow-up and review prevention plan']],['Staffing shortage',['Staffing identifies coverage gap','Supervisor reviews acuity and qualifications','Coordinate approved coverage','Confirm assignment and handoff']],['Survey preparation',['Compliance reviews evidence','Department owners address gaps','Leadership verifies corrective actions']],['Discharge planning',['Care team confirms discharge plan','Coordinate medications and instructions','Arrange transport and follow-up','Document handoff and completion']]];choices('scenbuttons',scenarios.map(x=>x[0]),i=>{$('scenname').textContent=scenarios[i][0];$('scensteps').replaceChildren(...scenarios[i][1].map(t=>{let li=document.createElement('li');li.textContent=t;return li}))});$('scenbuttons').firstChild.click();
const challenges=[['Staffing and overtime','Facet Workforce'],['Documentation burden','Facet Clinical'],['Communication gaps','Facet Connect'],['Compliance readiness','Facet Compliance'],['Employee onboarding','Facet Academy'],['Disconnected departments','Facet Live'],['Leadership visibility','Facet Leadership']];challenges.forEach(([t],i)=>{let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=i;l.append(c,' '+t);$('challengechecks').append(l)});$('assessmentform').onsubmit=e=>{e.preventDefault();let picks=[...$('challengechecks').querySelectorAll('input:checked')].map(x=>challenges[+x.value][1]);$('assessmentresult').textContent=picks.length?$('facilitytype').value+' · '+$('bedsize').value+'. Suggested pilot: '+picks.join(', ')+'. Begin with workflow discovery, baseline measures and a controlled pilot.':'Choose at least one challenge.'};
const signatures=[['Pulse','Know what needs attention'],['Rescue','Request workload assistance'],['Flow','Organize your working day'],['Journey','Connect resident transitions'],['Ready','Prepare compliance evidence'],['Voice','Review draft dictation'],['Bridge','Connect existing systems'],['Insight','Understand operational information'],['Guide','Support new employees']];$('signaturegrid').innerHTML=signatures.map(([n,d])=>`<article class="module"><h3>Facet ${n}</h3><p>${d}</p></article>`).join('');

// ---- grouped sections: build a tab bar for each group and open whichever part a link points to ----
(function(){
  var sets=[].slice.call(document.querySelectorAll('.tabset'));
  function open(set,label,focus){var bar=set.querySelector('.tabbar');
    [].forEach.call(set.children,function(c){if(c.tagName==='SECTION')c.classList.toggle('open',c.getAttribute('data-tab')===label)});
    [].forEach.call(bar.children,function(b){var on=b.textContent===label;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&focus)b.focus()});}
  sets.forEach(function(set){var bar=set.querySelector('.tabbar'),labels=[];
    [].forEach.call(set.children,function(c){var l=c.getAttribute&&c.getAttribute('data-tab');if(l&&labels.indexOf(l)<0)labels.push(l)});
    labels.forEach(function(l){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=l;b.addEventListener('click',function(){open(set,l)});bar.appendChild(b)});
    bar.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;var i=labels.indexOf(bar.querySelector('[aria-selected=true]').textContent);i=(i+(e.key==='ArrowRight'?1:labels.length-1))%labels.length;open(set,labels[i],true)});
    set.classList.add('js');open(set,labels[0]);});
  function reveal(id){var el=id&&document.getElementById(id);if(!el)return false;var sec=el.closest('.tabset>section');if(!sec)return false;open(sec.parentNode,sec.getAttribute('data-tab'));return true}
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href').slice(1);if(reveal(id)){e.preventDefault();var set=document.getElementById(id).closest('.tabset');set.scrollIntoView();history.replaceState(null,'','#'+id)}});
  if(location.hash&&reveal(location.hash.slice(1)))setTimeout(function(){document.getElementById(location.hash.slice(1)).closest('.tabset').scrollIntoView()},60);
})();
// ---- additions for the live site ----
const demo=document.getElementById('demo');function openDemo(){document.getElementById('formStatus').textContent='';demo.showModal()}
demo.addEventListener('click',e=>{if(e.target===demo)demo.close()});
document.getElementById('demoForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,data=Object.fromEntries(new FormData(f)),status=document.getElementById('formStatus'),btn=document.getElementById('demoSubmit');btn.disabled=true;btn.textContent='Sending…';status.textContent='';let saved=false;
  try{if(window.__fcDemoRequest)saved=await window.__fcDemoRequest({name:data.name,email:data.email,facility:data.org,interests:['General demo']})}catch(err){console.warn(err)}
  btn.disabled=false;btn.textContent='Request my demo';if(saved){f.reset();status.textContent="Thank you. Your request was received and we'll be in touch."}else status.textContent="We couldn't send your request just now. Check your connection and try again."});
// A photo that cannot load leaves a quiet tinted panel instead of a broken-image icon.
function settle(i){if(i.complete&&i.naturalWidth===0&&!i.classList.contains('img-empty')){i.classList.add('img-empty');i.alt='';i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}}
document.addEventListener('error',e=>{const i=e.target;if(i&&i.tagName==='IMG')setTimeout(()=>settle(i),0)},true);document.querySelectorAll('img').forEach(settle);
(function(){
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  /* ---------- morning brief ---------- */
  var BRIEF={
    don:{subj:"Gemstone Gardens — 3 exceptions, 1 decision before 09:00",role:"for the DON",to:"dana.reyes@gemstone.example",
      greet:"Morning, Dana. Emerald Hall carried the night. Two items need you; the rest is handled.",
      stats:[["Overnight incidents","1",0],["Open follow-ups","9",1],["Docs carried","12",0]],
      list:[["red","<b>Rm 214</b> — unwitnessed fall at 02:14. Neuro checks due 07:30; reassessment unsigned.","Now"],
            ["red","<b>Emerald Hall</b> — one LPN short after 19:00. Agency request needs your approval.","By 09:00"],
            ["amber","<b>Rm 217</b> — medication refusal documented, provider not yet notified.","08:00"],
            ["teal","<b>Ruby Hall</b> — 25 residents, med pass verified, documentation complete.","No action"],
            ["teal","<b>Admission · 15:00</b> — Sapphire Hall readiness at 70%; dietary unconfirmed.","11:00"]]},
    adon:{subj:"Gemstone Gardens — hall rebalance needed before the 07:00 huddle",role:"for the ADON",to:"joy.adeyemi@gemstone.example",
      greet:"Morning, Joy. Two halls are uneven. One reassignment would fix the back half of the shift.",
      stats:[["Open follow-ups","9",1],["Unowned items","3",1],["Admissions today","2",0]],
      list:[["red","<b>Emerald Hall</b> — 25 residents, 7 staff, 4 open requests. Highest load in the building.","By 07:00"],
            ["amber","<b>3 follow-ups</b> have no owner — assign before the huddle or they will drift.","07:00"],
            ["amber","<b>15:00 admission</b> — therapy evaluation not yet booked.","11:00"],
            ["teal","<b>Diamond Hall</b> — pharmacy clarification open but low effort; close it first.","09:00"],
            ["teal","<b>Night shift</b> — no incidents outside Emerald Hall.","No action"]]},
    admin:{subj:"Gemstone Gardens — census stable, two coverage decisions by noon",role:"for the Administrator",to:"admin@gemstone.example",
      greet:"Morning. Census held at 100 overnight. The only thing that needs a decision is coverage.",
      stats:[["Census","100",0],["Open shifts","5",1],["Agency spend","$2.4k",0]],
      list:[["red","<b>2 open shifts</b> — Emerald Hall and 300, both after 19:00. Agency approval needed by noon.","12:00"],
            ["amber","<b>Agency cost</b> trending 11% above the four-week average.","This week"],
            ["amber","<b>Admission pipeline</b> — 1 confirmed for 15:00, 2 pending hospital discharge.","14:00"],
            ["teal","<b>Survey readiness</b> — evidence assembly at 86%, no open corrective actions overdue.","No action"],
            ["teal","<b>Overtime</b> — flat week over week despite two call-offs.","No action"]]}
  };
  function renderBrief(k){
    var b=BRIEF[k];if(!b)return;
    $('#briefSubj').textContent=b.subj;$('#briefRoleLine').textContent=b.role;$('#briefTo').textContent=b.to;
    $('#briefGreet').textContent=b.greet;
    $('#briefStats').innerHTML=b.stats.map(function(s){return '<div class="ms"><div class="l">'+s[0]+'</div><div class="v'+(s[2]?' bad':'')+'">'+s[1]+'</div></div>'}).join('');
    $('#briefList').innerHTML=b.list.map(function(i){
      var c=i[0]==='red'?'var(--red)':i[0]==='amber'?'var(--amber)':'var(--teal)';
      return '<div class="ml"><span class="dot" style="background:'+c+'"></span><span class="t">'+i[1]+'</span><span class="tag">'+i[2]+'</span></div>';
    }).join('');
  }
  $$('.role-switch button').forEach(function(b){b.addEventListener('click',function(){
    $$('.role-switch button').forEach(function(x){x.setAttribute('aria-pressed','false')});
    b.setAttribute('aria-pressed','true');renderBrief(b.getAttribute('data-b'));
    $('#briefDepth').textContent=b.getAttribute('data-b')==='admin'?'Operations focus':'Exceptions only';
  })});
  renderBrief('don');

  /* ---------- teams ---------- */
  var TEAMS={
    hall200:{t:"# emerald-hall",s:"25 residents · LPN, RN, 2 STNA, charge",msgs:[
      ["JA","#42658c","Joy Adeyemi","RN · charge","07:12","Morning all. Rm 214 is on two-person assist until the reassessment is signed. <span class='at'>@Morgan Keller</span> can you take the 07:30 neuro checks?"],
      ["MK","#27507a","Morgan Keller","LPN","07:14","On it. Vitals were stable at 06:40, pupils equal. Will document as I go."],
      ["JA","#42658c","Joy Adeyemi","RN · charge","07:16","Thank you. Also flagging the pharmacy clarification from overnight — <span class='at'>@Pharmacy desk</span> any update on the Diamond Hall order?",null,
        {h:"Task created from message",t:"Rm 214 post-fall reassessment",m:"Owner: Morgan Keller · due 07:30 · linked to incident thread",p:"Acknowledge"}],
      ["PD","#B08127","Pharmacy desk","Pharmacy","07:21","Order confirmed against the MAR. Corrected label going to the cart now — no hold needed on the 08:00 pass."],
      ["DR","#6B5A8E","Dana Reyes","DON","07:24","Good. I've acknowledged the coverage gap in the brief. Agency request is approved for Emerald Hall after 19:00."]
    ]},
    escalation:{t:"# clinical-escalation",s:"Escalations only · 6 members · monitored by charge",msgs:[
      ["JA","#42658c","Joy Adeyemi","RN · charge","05:58","Escalating: Rm 312 systolic 82 at 05:40, asymptomatic. Provider notified, repeat in 15."],
      ["DR","#6B5A8E","Dana Reyes","DON","06:10","Seen. Keep me posted before the 07:00 huddle — if it repeats we move to the rapid response pathway."],
      ["JA","#42658c","Joy Adeyemi","RN · charge","06:32","Repeat 104/62. Provider responded, order to hold the morning antihypertensive. Documented."]
    ]},
    admissions:{t:"# admissions",s:"2 today · nursing, pharmacy, dietary, therapy",msgs:[
      ["AD","#27507a","A. Duarte","ADON","11:40","15:00 arrival confirmed, Sapphire Hall. Room ready, equipment verified."],
      ["PD","#B08127","Pharmacy desk","Pharmacy","11:58","Med reconciliation in progress. Two home meds need provider confirmation."],
      ["DI","#42658c","Dietary","Dietary","12:20","Texture and fluid constraints received. First tray set for 17:30."]
    ]},
    handoff:{t:"# handoff-1500",s:"Day → evening · auto-assembled brief",msgs:[
      ["FC","#a18a65","Facet","Assistant","14:40","Draft handoff for Emerald Hall is ready: 3 open items, 1 watch item, 25 residents stable. Review and sign before 15:00."],
      ["MK","#27507a","Morgan Keller","LPN","14:46","Reviewed. Rm 208 dressing check moved to 15:00 — adding that note now."]
    ]},
    alvarez:{t:"@ Dr. Alvarez",s:"Provider · response time 12 min avg",msgs:[
      ["MK","#27507a","Morgan Keller","LPN","07:05","Dr. Alvarez — Rm 217 refused evening meds last night. Requesting order review before 09:00."],
      ["DA","#6B5A8E","Dr. Alvarez","Attending","07:09","Reviewed. Hold the dose, reattempt at lunch with food. Document the refusal reason as ordered."]
    ]},
    pharmacy:{t:"@ Pharmacy desk",s:"External · order clarifications",msgs:[
      ["PD","#B08127","Pharmacy desk","Pharmacy","09:12","Diamond Hall: MAR and blister pack disagree on the 09:00 dose. Pass paused pending confirmation."],
      ["MK","#27507a","Morgan Keller","LPN","09:14","Confirmed hold, resident monitored. Sending the order number now."]
    ]}
  };
  var curCh="hall200";
  function renderThread(k){
    var t=TEAMS[k];if(!t)return;curCh=k;
    $('#tmTitle').textContent=t.t;$('#tmSub').textContent=t.s;
    var html=t.msgs.map(function(m){
      var out='<div class="tm-msg"><span class="tm-av" style="background:'+m[1]+'">'+m[0]+'</span><div class="tm-body"><div class="tm-who"><b>'+m[2]+'</b> · '+m[3]+' · '+m[4]+'</div><div class="tm-txt">'+m[5]+'</div>';
      if(m[6]){var c=m[6];out+='<div class="tm-card"><div class="h">'+c.h+'</div><div class="t">'+c.t+'</div><div class="m">'+c.m+'</div><div class="r"><button class="p">'+c.p+'</button><button>Open thread</button></div></div>';}
      return out+'</div></div>';
    }).join('');
    $('#tmThread').innerHTML=html;
    $('#tmThread').scrollTop=$('#tmThread').scrollHeight;
  }
  $$('.tm-ch').forEach(function(b){b.addEventListener('click',function(){
    $$('.tm-ch').forEach(function(x){x.classList.remove('on')});b.classList.add('on');renderThread(b.getAttribute('data-ch'));
  })});
  var MEMBERS={
    'morgan':['Morgan Keller','LPN','#27507a','MK'],
    'joy':['Joy Adeyemi','RN · charge','#42658c','JA'],
    'dana':['Dana Reyes','DON','#6B5A8E','DR'],
    'tasha':['Tasha S.','STNA','#B08127','TS'],
    'alvarez':['Dr. Alvarez','Attending','#6B5A8E','DA'],
    'pharmacy':['Pharmacy desk','Pharmacy','#B08127','PD'],
    'duarte':['A. Duarte','ADON','#27507a','AD']
  };
  var taskCount=2;
  function parseTask(raw){
    var body=raw.replace(/^\/(task|todo|assign)\s*/i,'').trim();
    var owner=null,due=null,title=body;
    var at=body.match(/@([A-Za-z]+)/);
    if(at){var key=at[1].toLowerCase();if(MEMBERS[key]){owner=MEMBERS[key];title=title.replace(at[0],'').trim();}}
    var t=body.match(/\bdue\s+(\d{1,2}:\d{2})\b/i);
    if(t){due=t[1];title=title.replace(t[0],'').trim();}
    else if(/\btomorrow\b/i.test(body)){due='Tomorrow, 09:00';title=title.replace(/\btomorrow\b/i,'').trim();}
    else if(/\btoday\b/i.test(body)){due='Today, 17:00';title=title.replace(/\btoday\b/i,'').trim();}
    else if(/\bby (noon|end of shift)\b/i.test(body)){due=body.match(/\bby (noon|end of shift)\b/i)[1];title=title.replace(/\bby (noon|end of shift)\b/i,'').trim();}
    title=title.replace(/\s{2,}/g,' ').replace(/^[-,;]\s*/,'').trim();
    if(!title)title='Untitled task';
    return {title:title,owner:owner||MEMBERS['morgan'],due:due||'Today, 17:00'};
  }
  function appendOpenTask(title,due){
    var box=$('#tmOpenTasks');if(!box)return;
    var d=document.createElement('div');d.className='tmtask';
    d.innerHTML='<i style="background:var(--copper)"></i><span><b>'+title+'</b> · due '+due+'</span>';
    box.appendChild(d);taskCount++;
  }
  function sendMsg(){
    var inp=$('#tmInput'),v=inp.value.trim();if(!v)return;
    var d=document.createElement('div');d.className='tm-msg';
    d.innerHTML='<span class="tm-av" style="background:#27507a">MK</span><div class="tm-body"><div class="tm-who"><b>Morgan Keller</b> · LPN · now</div><div class="tm-txt">'+v.replace(/[<>]/g,'')+'</div></div>';
    $('#tmThread').appendChild(d);inp.value='';
    $('#tmThread').scrollTop=$('#tmThread').scrollHeight;

    if(/^\/(task|todo|assign)\b/i.test(v)){
      var p=parseTask(v);
      var t2=document.createElement('div');t2.className='tm-msg';
      t2.innerHTML='<span class="tm-av" style="background:#a18a65">FC</span><div class="tm-body"><div class="tm-who"><b>Facet</b> · assistant · now</div>'+
        '<div class="tm-txt">Task created. It is assigned, due-dated and attached to this thread.</div>'+
        '<div class="tm-card"><div class="h">Task · open</div><div class="t">'+p.title+'</div>'+
        '<div class="m">Owner: '+p.owner[0]+' ('+p.owner[1]+') · due '+p.due+' · linked to #'+curCh+'</div>'+
        '<div class="r"><button class="p">Acknowledge</button><button>Reassign</button><button>Set reminder</button></div></div></div>';
      $('#tmThread').appendChild(t2);$('#tmThread').scrollTop=$('#tmThread').scrollHeight;
      appendOpenTask(p.title,p.due);
      toast('Task created — owner '+p.owner[0]+', due '+p.due+'.');
      return;
    }
    if(/^\/escalat/i.test(v)){
      var t3=document.createElement('div');t3.className='tm-msg';
      t3.innerHTML='<span class="tm-av" style="background:#a18a65">FC</span><div class="tm-body"><div class="tm-who"><b>Facet</b> · assistant · now</div>'+
        '<div class="tm-card" style="border-left-color:#A04432"><div class="h" style="color:#A04432">Escalation raised</div>'+
        '<div class="t">'+v.replace(/^\/escalat\w*\s*/i,'')+'</div>'+
        '<div class="m">Notified: charge RN, DON · response window 15 min · audit logged</div>'+
        '<div class="r"><button class="p">Acknowledge</button><button>View thread</button></div></div></div>';
      $('#tmThread').appendChild(t3);$('#tmThread').scrollTop=$('#tmThread').scrollHeight;
      toast('Escalation raised — charge RN and DON notified.');
      return;
    }
  }
  $('#tmSend').addEventListener('click',sendMsg);
  $('#tmInput').addEventListener('keydown',function(e){if(e.key==='Enter')sendMsg()});
  renderThread('hall200');

  /* ---------- calendar ---------- */
  var DAYS=['Mon 30','Tue 1','Wed 2','Thu 3','Fri 4','Sat 5','Sun 6'];
  var SHIFTS=['Day 07–15','Evening 15–23','Night 23–07'];
  var CAL={
    '0-0':{s:'work',l:'Day · Emerald'},'1-0':{s:'work',l:'Day · Emerald'},'2-0':{s:'off',l:'Off'},
    '3-0':{s:'work',l:'Day · Emerald'},'4-0':{s:'work',l:'Day · Emerald'},'5-0':{s:'off',l:'Off'},'6-0':{s:'off',l:'Off'},
    '0-1':{s:'off',l:'Off'},'1-1':{s:'off',l:'Off'},'2-1':{s:'work',l:'Evening · Emerald'},'3-1':{s:'off',l:'Off'},
    '4-1':{s:'off',l:'Off'},'5-1':{s:'swap',l:'Swap requested'},'6-1':{s:'off',l:'Off'},
    '0-2':{s:'off',l:'Off'},'1-2':{s:'off',l:'Off'},'2-2':{s:'night',l:'Night · Ruby'},'3-2':{s:'off',l:'Off'},
    '4-2':{s:'off',l:'Off'},'5-2':{s:'off',l:'Off'},'6-2':{s:'gap',l:'Coverage gap'}
  };
  var calMode='avail';
  var calDecisions={};  // key -> 'approved' | 'declined'
  function labelFor(k){
    var r=k.split('-')[1];
    return r==='2'?'Night · Ruby':'Day · Emerald';
  }
  function renderCal(){
    var h='<div class="cal-corner">Shift</div>';
    DAYS.forEach(function(d,i){h+='<div class="cal-dh'+(i===0?' today':'')+'">'+d.split(' ')[0]+'<b>'+d.split(' ')[1]+'</b></div>'});
    SHIFTS.forEach(function(sh,r){
      h+='<div class="cal-sh">'+sh+'</div>';
      for(var c=0;c<7;c++){
        var k=c+'-'+r,e=CAL[k]||{s:'off',l:'Off'};
        var cls=e.s==='work'?'work':e.s==='night'?'night':e.s==='pto-p'?'pto-p':e.s==='pto'?'pto':e.s==='swap'?'swap':e.s==='gap'?'gap':'off';
        var body=(e.s==='off')?'Off':'<b>'+e.l+'</b>';
        h+='<div class="cal-cell" data-k="'+k+'"><span class="chip-s '+cls+'">'+body+'</span>';
        if(e.s==='pto')h+='<span class="chip-s gap">Needs cover</span>';
        h+='</div>';
      }
    });
    $('#calGrid').innerHTML=h;
    $$('#calGrid .cal-cell').forEach(function(cell){cell.addEventListener('click',function(){cycle(cell.getAttribute('data-k'))})});
    renderQueue();updateCoverage();
  }
  function cycle(k){
    var e=CAL[k];if(!e)return;
    if(calMode==='don'){toast('Switch to “My availability” to edit shifts, or use the approval queue below.');return;}
    if(calMode==='hall'){return;}
    if(e.s==='pto-p'){e.s=e.prevS||'work';e.l=e.prevL||labelFor(k);toast('PTO request withdrawn.');}
    else{e.prevS=e.s;e.prevL=e.l;e.s=(e.s==='work'||e.s==='night')?'off':(k.split('-')[1]==='2'?'night':'work');e.l=(e.s==='off')?'Off':labelFor(k);}
    delete calDecisions[k];
    renderCal();
  }
  function requestPto(){
    ['3-0','4-0'].forEach(function(k){
      var e=CAL[k];e.prevS=e.s;e.prevL=e.l;e.s='pto-p';e.l='PTO · pending';delete calDecisions[k];
    });
    renderCal();toast('PTO request sent for Thu–Fri. A DON decides in the queue below.');
  }
  function pendingKeys(){return Object.keys(CAL).filter(function(k){return CAL[k].s==='pto-p'})}
  function renderQueue(){
    var keys=pendingKeys();
    var cnt=$('#calQueueCount');if(cnt)cnt.textContent=keys.length;
    var wrap=$('#calQueue');
    if(calMode!=='don'||keys.length===0){wrap.hidden=true;return}
    wrap.hidden=false;
    $('#cqBody').innerHTML=keys.map(function(k){
      var d=k.split('-'),day=DAYS[+d[0]].split(' ')[0],shift=SHIFTS[+d[1]].split(' ')[0];
      return '<div class="cq"><span class="av">MK</span><div><div class="t"><b>Morgan Keller</b> — PTO request, '+day+' '+SHIFTS[+d[1]].split(' ')[0].toLowerCase()+' shift</div>'+
        '<div class="m">'+CAL[k].l.replace(' · pending','')+' · submitted today · 1 of 2 shifts needs cover</div></div>'+
        '<div class="a"><button class="ok" data-ok="'+k+'">Approve</button><button class="no" data-no="'+k+'">Decline</button></div></div>';
    }).join('');
    $$('#cqBody button[data-ok]').forEach(function(b){b.addEventListener('click',function(){decide(b.getAttribute('data-ok'),true)})});
    $$('#cqBody button[data-no]').forEach(function(b){b.addEventListener('click',function(){decide(b.getAttribute('data-no'),false)})});
  }
  function decide(k,approve){
    var e=CAL[k];
    if(approve){e.s='pto';e.l='PTO · approved';calDecisions[k]='approved';toast('Approved. That shift now shows a coverage gap until it is filled.');}
    else{e.s=e.prevS||'work';e.l=e.prevL||labelFor(k);calDecisions[k]='declined';toast('Declined. The shift returns to the schedule and coverage risk drops.');}
    renderCal();
  }
  function updateCoverage(){
    var gaps=0,swaps=0,covered=0,pend=0;
    Object.keys(CAL).forEach(function(k){
      var s=CAL[k].s;
      if(s==='gap')gaps++;
      else if(s==='pto'){gaps++;covered++;}
      else if(s==='pto-p')pend++;
      else if(s==='swap')swaps++;
      else if(s==='work'||s==='night')covered++;
    });
    var risk=gaps>0?'elevated':(pend>0||swaps>1)?'watch':'low';
    var st=$('#calStatus');
    if(st)st.innerHTML='Coverage risk <b>'+risk+'</b> · '+covered+' shifts covered · '+gaps+' gap'+(gaps===1?'':'s')+' · '+pend+' PTO pending · '+swaps+' swap open';
  }
  var toastT;
  function toast(msg){
    var el=$('#calToast');
    if(!el){el=document.createElement('div');el.id='calToast';
      el.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(12px);background:#172b49;color:#fff;font-size:12px;padding:10px 16px;border-radius:6px;box-shadow:0 18px 40px -18px rgba(0,0,0,.6);z-index:2000;opacity:0;transition:.3s;max-width:min(92vw,520px);line-height:1.45';
      document.body.appendChild(el);}
    el.textContent=msg;el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)';
    clearTimeout(toastT);toastT=setTimeout(function(){el.style.opacity='0';el.style.transform='translateX(-50%) translateY(12px)'},3200);
  }
  $$('.cal-tool[data-cal]').forEach(function(b){b.addEventListener('click',function(){
    $$('.cal-tool[data-cal]').forEach(function(x){x.classList.remove('on')});b.classList.add('on');
    calMode=b.getAttribute('data-cal');renderCal();
  })});
  $('#calPto').addEventListener('click',requestPto);
  renderCal();

  /* ---------- charts ---------- */
  (function(){
    var data=[78,80,83,82,86,88,87,90,91,93,94,96];
    var W=420,H=120,pad=6,max=100,min=70;
    var pts=data.map(function(v,i){
      var x=pad+i*((W-pad*2)/(data.length-1));
      var y=H-((v-min)/(max-min))*(H-16)-8;
      return [x,y];
    });
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}).join(' ');
    var area=d+' L '+pts[pts.length-1][0].toFixed(1)+' '+(H-2)+' L '+pts[0][0].toFixed(1)+' '+(H-2)+' Z';
    $('#chLine').innerHTML='<defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#42658c" stop-opacity=".22"/><stop offset="1" stop-color="#42658c" stop-opacity="0"/></linearGradient></defs>'+
      '<path d="'+area+'" fill="url(#lg)"/>'+
      '<path d="'+d+'" fill="none" stroke="#42658c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+
      pts.map(function(p,i){return i===pts.length-1?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" fill="#42658c" stroke="#fff" stroke-width="2"/>':''}).join('')+
      '<line x1="6" y1="'+(H-2)+'" x2="'+(W-6)+'" y2="'+(H-2)+'" stroke="rgba(23,43,73,.1)"/>';

    var bars=[96,78,88,81],labels=['Ruby','Emerald','Sapphire','Diamond'];
    var bw=54,gap=(W-4*54)/5;
    $('#chBars').innerHTML=bars.map(function(v,i){
      var x=gap+i*(bw+gap),h=(v/100)*96,y=100-h;
      var col=v<80?'#a18a65':'#42658c';
      return '<rect x="'+x+'" y="'+y+'" width="'+bw+'" height="'+h+'" rx="3" fill="'+col+'" opacity="'+(v<80?'.85':'.9')+'"/>'+
             '<text x="'+(x+bw/2)+'" y="'+(y-6)+'" text-anchor="middle" font-size="10" fill="#526174">'+v+'</text>';
    }).join('')+'<line x1="0" y1="100" x2="'+W+'" y2="100" stroke="rgba(23,43,73,.1)"/>';

    setTimeout(function(){
      var arc=$('#donutArc');if(arc)arc.setAttribute('stroke-dashoffset',(276-276*0.92).toFixed(1));
      var sc=$('#scoreArc');if(sc)sc.setAttribute('stroke-dashoffset',(301.6-301.6*0.94).toFixed(1));
    },600);

    var heat=[2,3,5,8,9,7,4,3,2,2,3,4,5,4,3,3,2,3,4,3,2,2,1,2];
    $('#heat').innerHTML=heat.map(function(v){
      var a=Math.min(0.95,v/9);
      return '<i style="background:rgba(161,138,101,'+a.toFixed(2)+')"></i>';
    }).join('');
  })();
  var ack=$('#briefAck'); if(ack) ack.addEventListener('click',function(){ack.textContent='Acknowledged';ack.disabled=true;toast('Acknowledged. In the product this would assign the open items to their owners.')});
  /* ---------- founding request: saved the same way as a demo request ---------- */
  var ff=$('#foundingForm'); if(ff) ff.addEventListener('submit',async function(e){e.preventDefault();var note=$('#formNote'),btn=ff.querySelector('button[type=submit]');
    if(!ff.checkValidity()){note.textContent='Please fill in your name, role, facility and a valid work email.';return}
    var d=Object.fromEntries(new FormData(ff));btn.disabled=true;note.textContent='Sending…';var saved=false;
    try{if(window.__fcDemoRequest)saved=await window.__fcDemoRequest({name:d.name,email:d.email,role:d.role,facility:d.facility,beds:d.beds,interests:['Founding facilities']})}catch(err){console.warn(err)}
    btn.disabled=false;if(saved){ff.reset();note.textContent="Thank you. Your request was received and we'll reply within two business days."}else note.textContent="We couldn't send your request just now. Check your connection and try again."});
})();

(function(){var img=document.getElementById('shotImg'),cap=document.getElementById('shotCap');if(!img)return;var bs=[].slice.call(document.querySelectorAll('.shots-tabs button'));bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});img.src='/site/img/app-'+b.dataset.shot+'.jpg';img.alt=b.dataset.alt;cap.textContent=b.dataset.cap;});});})();
