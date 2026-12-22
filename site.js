{
/* Set to true once every ◆ figure is confirmed: hides the draft banner and marks. */
const FINAL = false;
if (FINAL) document.body.classList.add('final');

/* ---------- Map data (viewBox 1000 x 600, north up, roughly geographic) ---------- */
const LINES = {
  far:  {pts: [[40,170],[140,170]]},
  camp: {pts: [[140,170],[620,170],[680,110],[760,190],[760,430],[640,430],[470,260],[330,260],[400,330],[452,333]]},
  plan: {pts: [[619,179],[459,339],[419,379],[339,459],[229,459],[157,531],[120,531]]},
  notes:{pts: [[452,333],[520,401],[520,520]]}
};
// x, y, name, short name, years, lines, kind, link target, label placement [dx, dy, anchor]
const ST = [
  {id:'co',   x:40,  y:170, n:'Colorado Springs', s:'Colorado', yr:'2020 · 1,700 miles west', l:['camp'], to:'r-co', lb:[0,-44,'start']},
  {id:'hob',  x:614, y:174, n:'Hoboken', s:'Hoboken', yr:'where it starts', l:['plan','camp'], k:'big', to:'origin', lb:[-14,-48,'end']},
  {id:'nyc',  x:680, y:110, n:'Upper East Side, NYC', s:'NYC', yr:'2021', l:['camp'], to:'r-menin', lb:[18,-8,'start']},
  {id:'nj6',  x:760, y:430, n:'Long Branch · NJ-06', s:'NJ-06', yr:'2022, 2024', l:['camp'], to:'r-pallone', lb:[20,6,'start']},
  {id:'bay',  x:640, y:430, n:'Matawan · Aberdeen', s:'Bayshore', yr:'Fair Haven · 2023', l:['camp'], to:'r-bay', lb:[0,38,'middle']},
  {id:'pa',   x:600, y:390, n:'Perth Amboy', s:'Perth Amboy', yr:'2026 primary', l:['camp'], k:'lost', to:'r-edges', lb:[16,6,'start']},
  {id:'edi',  x:470, y:260, n:'Edison', s:'Edison', yr:'2025', l:['camp'], to:'r-edison', lb:[0,-40,'middle']},
  {id:'asm',  x:330, y:260, n:'NJ Assembly · LD 11, 16, 38', s:'Assembly', yr:'2025', l:['camp'], to:'r-asm', lb:[-16,-14,'end']},
  {id:'pisc', x:365, y:295, n:'Piscataway', s:'Piscataway', yr:'2026 primary', l:['camp'], k:'lost', to:'r-edges', lb:[-16,8,'end']},
  {id:'mid',  x:452, y:333, n:'Middlesex HQ', s:'Middlesex', yr:'2026 to now', l:['camp','plan'], k:'big', to:'r-mcdo', lb:[28,6,'start']},
  {id:'rut',  x:414, y:374, n:'Rutgers', s:'Rutgers', yr:'class of 2019', l:['plan'], to:'resume', lb:[-20,6,'end']},
  {id:'rent', x:339, y:459, n:'Rental Demand map', s:'Rent map', yr:'landmark', l:['plan'], to:'p-rent', lb:[0,38,'middle']},
  {id:'atl',  x:229, y:459, n:'County Atlas', s:'Atlas', yr:'landmark', l:['plan'], to:'p-atlas', lb:[-8,38,'end']},
  {id:'zon',  x:120, y:540, n:'Your zoning board', s:'Zoning board', yr:'last stop', l:['plan'], k:'term', to:'zoning', lb:[-15,48,'start']},
  {id:'not',  x:520, y:520, n:'Field notes', s:'Notes', yr:'coming soon', l:['notes'], k:'lost', to:'notes', lb:[18,6,'start']}
];
const byId = Object.fromEntries(ST.map(s => [s.id, s]));
const pts = p => p.map(q => q.join(',')).join(' ');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function drawMap(svg, withTrain) {
  const w = svg.clientWidth || 800;
  const narrow = w < 560;
  const fs = Math.min(30, Math.max(14, 13.5 * 960 / w));
  svg.setAttribute('viewBox', '10 76 960 548');
  const water = `<path class="water" d="M622,76 L656,76 L662,182 Q700,180 740,226 L980,226 L980,630 L800,630 Q792,520 786,410 Q700,392 640,392 Q604,392 590,352 Q600,280 630,232 Q622,200 622,76 Z"/>
    <text class="wlabel" x="890" y="330" text-anchor="middle" font-size="${fs*.9}" ${narrow?'style="display:none"':''}>Atlantic</text>
    <text class="wlabel" x="680" y="300" text-anchor="middle" font-size="${fs*.9}" ${narrow?'style="display:none"':''}>Raritan Bay</text>`;
  const lines = Object.entries(LINES).map(([k, v]) => `<polyline class="ln ${k}" data-l="${k==='far'?'camp':k}" points="${pts(v.pts)}"/>`).join('');
  const sts = ST.map(s => {
    const [dx, dy, a] = s.lb;
    const shape = s.k === 'big'
      ? `<rect x="${s.x-16}" y="${s.y-16}" width="32" height="32" rx="16"/>`
      : s.k === 'term' ? `<rect x="${s.x-15}" y="${s.y-24}" width="30" height="40" rx="6"/>`
      : `<circle cx="${s.x}" cy="${s.y}" r="10"/>`;
    const name = narrow ? s.s : s.n;
    const yr = narrow ? '' : `<text class="y" x="${s.x+dx}" y="${s.y+dy+fs*1.15}" text-anchor="${a}" font-size="${fs*.92}">${esc(s.yr)}</text>`;
    return `<g class="st ${s.k||''}" data-id="${s.id}" data-l="${s.l.join(' ')}" tabindex="0" role="link" aria-label="${esc(s.n + ', ' + s.yr)}">${shape}<text x="${s.x+dx}" y="${s.y+dy}" text-anchor="${a}" font-size="${fs}">${esc(name)}</text>${yr}</g>`;
  }).join('');
  let extra = '';
  if (withTrain) {
    const t = svg.dataset.at ? byId[svg.dataset.at] : byId.co;
    extra = `<g class="train" style="transform:translate(${t.x}px,${t.y}px)"><circle r="12"/></g>`;
  } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const d = 'M' + LINES.camp.pts.map(q => q.join(',')).join(' L');
    extra = `<g class="idle"><circle r="9" fill="var(--accent)" stroke="var(--bg)" stroke-width="4"><animateMotion dur="26s" repeatCount="indefinite" path="${d}"/></circle></g>`;
  }
  svg.innerHTML = water + lines + sts + extra;
}

/* ---------- Record ---------- */
const TAG = {camp:'Campaigns', plan:'Planning'};
const R = [
  {id:'r-co', st:'co', line:'camp', yr:'Jul–Nov 2020', place:'Colorado Springs, CO', badge:['Organizer','n'],
   h:'Colorado Immigrant Rights Coalition Action Fund', who:'Relational Organizing Coordinator',
   pts:['Ran weekly trainings that prepared volunteers to organize remotely in the middle of the pandemic.','Managed daily phone banks with volunteers, interns and fellows, recruiting for events and collecting issue IDs in districts where the coalition endorsed.']},
  {id:'r-menin', st:'nyc', line:'camp', yr:'Mar–Nov 2021', place:'New York City, Council District 5', badge:['Won','w'],
   h:'Julie Menin for City Council', who:'Deputy Campaign Manager and Field Director',
   res:{t:'Primary, final ranked-choice round', rows:[['Menin',56.0,1],['Shimamura',44.0]]},
   res2:{t:'General election', rows:[['Menin (D)',75.8,1],['Foley (R, Lib)',23.9]]},
   src:'Source: NYC Board of Elections certified results (primary: 12,083 to 9,485; general: 25,365 to 7,986).',
   pts:['Won a crowded seven-candidate primary in one of the most densely populated places in the country.','Ran voter education on ranked-choice voting, used in a city primary for the first time that year.','Coordinated endorsement questionnaires and organized small-business roundtables and Democratic club meetings.']},
  {id:'r-pallone', st:'nj6', line:'camp', yr:'Feb 2022–Jan 2025', place:'New Jersey\'s 6th Congressional District', badge:['Won twice','w'],
   h:'Pallone for Congress', who:'Deputy Campaign Manager and Field Director',
   res:{t:'General elections', rows:[['2022: Pallone',57.5,1],['Kiley (R)',41.0],['2024: Pallone',56.1,1],['Fegler (R)',40.3]]},
   src:'Source: NJ Division of Elections official results (2022: 106,238 to 75,839; 2024: 170,275 to 122,519).',
   pts:['Ran ballot petitioning in 38 towns. In 2024 the campaign collected more than 1,000 signatures, five times the requirement.','Filled more than 1,000 paid canvass shifts over each three-day get-out-the-vote push in 2022 and 2024.','Built relationships with party chairs and elected officials across 38 towns and 2 counties, and helped restart local clubs.','Built an almanac of past results, precinct turnout, Democratic concentration and vote method.']},
  {id:'r-bay', st:'bay', line:'camp', yr:'Mar 2023–Jan 2025', place:'Matawan, Aberdeen and Fair Haven', badge:['8 of 9 won in 2023','w'],
   h:'Local candidates, independent data consulting', who:'Field and data consultant',
   dots:[8,1],
   pts:['Wrote field plans for local races in three towns with more than a dozen candidates, and tracked each candidate against their goals.','Built neighborhood-targeted mail, phone and canvass lists to stretch small campaign budgets.']},
  {id:'r-edison', st:'edi', line:'camp', yr:'June 2025', place:'Edison Township, Democratic primary', badge:['Won','w'],
   h:'Joshi for Mayor', who:'Campaign Manager',
   res:{t:'Mayoral primary, three candidates', rows:[['Joshi',67.7,1],['Patel',17.4],['Brescher',14.7]]},
   src:'Source: Patch, unofficial results from all 78 districts (8,717 votes for Joshi). nj.com\'s later count has the same 67.7% share.', chk:true,
   pts:['Edison is New Jersey\'s fifth-largest town and is known for its factions. One preview called its 2025 sign war the most aggressive in the state.','Balanced the interests of competing factions and kept a broad coalition focused on one goal, ending in a win by about 50 points.']},
  {id:'r-asm', st:'asm', line:'camp', yr:'Fall 2025', place:'NJ Democratic Assembly Campaign Committee', badge:['Won','w'],
   h:'Assembly general election, LD 11, 16 and 38', who:'Coordinated Campaigns Director',
   res:{t:'Share of the Assembly vote, both seats combined', rows:[['LD 11 Democrats',55.3,1],['Republicans',43.6],['LD 16 Democrats',59.5,1],['Republicans',40.5],['LD 38 Democrats',58.0,1],['Republicans',42.0]]},
   src:'Source: Ballotpedia, certified 2025 results. All three districts were held.',
   pts:['Built the field programs for the LD 11 and LD 16 campaigns from the ground up.','Supported the LD 38 campaign.','Designed the statewide and Middlesex County get-out-the-vote programs for the general election.']},
  {id:'r-mcdo', st:'mid', line:'camp', yr:'Jan 2026 to now', place:'New Brunswick, NJ', badge:['Executive Director','n'],
   h:'Middlesex County Democratic Organization', who:'Executive Director',
   res:{t:'U.S. Senate in Middlesex, 2026', rows:[['Booker (D)',66.2,1],['Murphy (R)',30.1]]},
   dots:[13,0], dotsT:'Contested partisan town races, 2026: 13 of 13 won by Democrats',
   src:'Source: Middlesex County Clerk, official results updated November 19, 2026.', chk:true,
   pts:['Lead 5 full-time staff, 10 to 15 interns and a network of hundreds of volunteers, candidates, county committee members and elected officials.','Oversee an operating budget of more than $1.5 million a year.','Built research projects and web tools that local campaigns across the county use every day.','2026: Booker carried 23 of 25 towns. In South Amboy, Mayor Conrad trailed by 132 votes on Election Day and won by 189 because of mail ballots.']},
  {id:'r-edges', st:'pa', line:'camp', yr:'2026', place:'Perth Amboy and Piscataway primaries', badge:['Lost','l'],
   h:'Edges: the races that got away', who:'Two primary losses this year',
   lesson:['Start earlier.','Trust my instincts about which races will be competitive.','Keep pushing candidates to stay in touch with their voters.','Ignore the chatter online.']}
];

function bars(res) {
  return `<div class="res"><div class="rt">${esc(res.t)}</div>${res.rows.map(([n, v, w]) =>
    `<div class="bar ${w?'w':''}"><span>${esc(n)}</span><span class="t"><i style="width:${v}%"></i></span><em>${v.toFixed(1)}%</em></div>`).join('')}</div>`;
}
function dots([won, lost], t) {
  return `<div class="rt" style="font-size:14px;color:var(--mute);font-weight:600;margin-top:14px">${esc(t || `${won} of ${won+lost} candidates won`)}</div><div class="dots" aria-hidden="true">${'<i></i>'.repeat(won)}${'<i class="l"></i>'.repeat(lost)}</div>`;
}
document.getElementById('races').innerHTML = R.map(r => `
  <li class="race" id="${r.id}" data-st="${r.st}">
    <div class="meta"><span class="tag"><i style="background:var(--${r.line})"></i>${TAG[r.line]}</span><span>${esc(r.yr)}</span><span>${esc(r.place)}</span><span class="badge ${r.badge[1]}">${esc(r.badge[0])}</span></div>
    <h3>${esc(r.h)}</h3><div class="who">${esc(r.who)}</div>
    ${r.res ? bars(r.res) : ''}${r.res2 ? bars(r.res2) : ''}${r.dots ? dots(r.dots, r.dotsT) : ''}
    ${r.pts ? `<ul>${r.pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    ${r.lesson ? `<div class="lesson"><b>What they taught me</b><ul>${r.lesson.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
    ${r.src ? `<p class="src">${esc(r.src)}${r.chk ? ' <span class="chk">◆</span>' : ''}</p>` : ''}
  </li>`).join('');

/* ---------- Projects ---------- */
const thumb = kind => kind === 'rent'
  ? `<svg viewBox="0 0 400 180" aria-hidden="true"><g fill="none" stroke-width="2">${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${30+i*44}" y="${150-[40,70,110,90,130,60,100,50][i]}" width="30" height="${[40,70,110,90,130,60,100,50][i]}" rx="4" fill="var(--plan)" opacity="${.35+i%3*.25}" stroke="none"/>`).join('')}</g><polyline points="20,120 120,120 200,60 380,60" fill="none" stroke="var(--camp)" stroke-width="7" stroke-linecap="round"/><circle cx="200" cy="60" r="9" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/></svg>`
  : `<svg viewBox="0 0 400 180" aria-hidden="true"><path d="M40,150 C80,60 160,40 220,70 S330,40 370,120 L300,165 L80,165 Z" fill="var(--plan)" opacity=".25"/><path d="M60,140 L180,60 L340,100" fill="none" stroke="var(--gov)" stroke-width="7" stroke-linecap="round"/><g fill="var(--plan)">${[[110,120],[150,140],[250,130],[290,80],[200,110]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g><rect x="230" y="40" width="40" height="28" rx="4" fill="none" stroke="var(--ink)" stroke-width="3"/></svg>`;
const P = [
  {id:'p-rent', k:'rent', h:'Middlesex Rental Demand', q:'What is really pushing rents up in Middlesex?',
   d:'The first map. It shows the pressures behind rent prices together: vacancy, spikes near train stations, and where rent burden is concentrated. It also shows how they connect.',
   lyr:['Average vacancy rates','Rent spikes near transit','Rent-burdened communities','Demand pressure'], url:'https://claude.ai/artifact/Xw7PKXDGh55AUjkK4SjfqV'},
  {id:'p-atlas', k:'atlas', h:'Middlesex County Atlas', q:'What could this place become?',
   d:'One question led to the next, and the rent map grew into a general planning tool for judging any site in the county.',
   lyr:['Transit access','Infrastructure','Power sources','Parks','Vacant land','Farms'], url:'https://claude.ai/artifact/EeJG9nFLAepzyBNzh77GkY'}
];
document.getElementById('cards').innerHTML = P.map(p => `
  <article class="card" id="${p.id}">${thumb(p.k)}<div>
    <h3>${esc(p.h)}</h3><p class="q">${esc(p.q)}</p><p>${esc(p.d)}</p>
    <ul class="lyr">${p.lyr.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
    <a class="open" href="${p.url}">Open the map</a>
  </div></article>`).join('');

/* ---------- Method, notes, guide, résumé ---------- */
const STEPS = [
  ['Start with the argument','Most of my projects begin with a disagreement: about rents, turnout, or which race is in play.'],
  ['Define the universe','Decide who and what counts before collecting anything. A list is a claim about the world.'],
  ['Gather the evidence','Election results, voter propensity, census and housing data, vacancy and transit.'],
  ['Map it','Put it on a map, because that is how people see places and how decisions about them get made.'],
  ['Plan, then track','Turn the map into goals for doors, calls, signatures and votes, and check progress every week.']
];
document.getElementById('steps').innerHTML = STEPS.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('');
document.getElementById('kit').innerHTML = ['VAN','ThruTalk','Hustle','Impactive','Outvote','Excel','Web mapping','Custom campaign tools'].map(t => `<span>${t}</span>`).join('');

const NOTES = [
  ['Who was right about Middlesex rents?','What the rental demand map showed'],
  ['Why everyone should go to one zoning board meeting','The cheapest civic education there is'],
  ['What Jane Jacobs would think of New Jersey\'s transit villages','Planning, Hoboken, and the train'],
  ['Online chatter is a bad guide to local races','A lesson from the 2026 primaries'],
  ['Epistemology for organizers','How voters come to know what they think they know']
];
document.getElementById('soon').innerHTML = NOTES.map(([b, s]) => `<li><i></i><div><b>${b}</b><span>${s} · coming soon</span></div></li>`).join('');

const GUIDE = [
  ['Find your board','On your town\'s website, look for the Zoning Board of Adjustment or Planning Board. Most meet once or twice a month in the evening.'],
  ['Read the agenda','New Jersey\'s Open Public Meetings Act requires public notice ahead of each meeting. The agenda lists each application by address.'],
  ['Learn three words','A variance is permission to break a zoning rule. A site plan shows what will be built. The master plan is the town\'s long-range vision.'],
  ['Show up and listen','Applicants present, the board asks questions, and the public may question witnesses and comment. You can just watch.']
];
document.getElementById('guide').innerHTML = GUIDE.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('');

const JOBS = [
  ['Executive Director, Middlesex County Democratic Organization','Jan 2026 to now','Lead 5 full-time staff and 10 to 15 interns, with a network of hundreds of volunteers, candidates and elected officials. Manage a $1.5M+ annual budget. Built research projects and web tools that local campaigns use.'],
  ['Coordinated Campaigns Director, NJ Democratic Assembly Campaign Committee','Fall 2025','Built field programs for LD 11 and LD 16, supported LD 38, and designed the statewide and Middlesex get-out-the-vote programs.'],
  ['Campaign Manager, Joshi for Mayor, Edison','2025','Won a three-way Democratic primary by about 50 points in one of New Jersey\'s most factional towns.'],
  ['Deputy Campaign Manager and Field Director, Pallone for Congress','2022–Jan 2025','Ran petitioning in 38 towns and paid canvass programs of more than 1,000 shifts, and built the campaign\'s election data almanac.'],
  ['Independent data consultant, Matawan, Aberdeen and Fair Haven','2023–Jan 2025','Wrote field plans and targeting for local candidates. In 2023, 8 of 9 won.'],
  ['Deputy Campaign Manager and Field Director, Julie Menin for City Council','2021','Helped win a seven-candidate ranked-choice primary and the general election on Manhattan\'s Upper East Side.'],
  ['Relational Organizing Coordinator, Colorado Immigrant Rights Coalition Action Fund','2020','Trained remote volunteers and ran daily phone banks.']
];
document.getElementById('paper').innerHTML = `
  <h3>Experience</h3>${JOBS.map(([b, d, p]) => `<div class="job"><b>${b}</b><span>${d}</span><p>${p}</p></div>`).join('')}
  <h3>Education</h3><div class="job"><b>Rutgers University, BA in Philosophy and Political Science, minor in Economics</b><span>2019</span><p>Departmental honors in philosophy. Paul Robeson Scholar. Dean's list.</p></div>
  <h3>Skills</h3><p class="pc">Field and GOTV programs, ballot access, data targeting, budgets and vendors, staff and intern management, web mapping and tool building. VAN, ThruTalk, Hustle, Impactive, Outvote, Excel.</p>
  <h3>Contact</h3><p class="pc">samsobolov.com · linkedin.com/in/samuel-sobolov</p>`;

document.getElementById('print').addEventListener('click', () => { try { window.print(); } catch (e) {} });

/* ---------- Draw, link and animate ---------- */
const map = document.getElementById('map'), map2 = document.getElementById('map2');
const go = id => { const s = byId[id]; const el = s && document.getElementById(s.to); if (el) el.scrollIntoView({block:'start'}); };
for (const svg of [map, map2]) {
  svg.addEventListener('click', e => { const g = e.target.closest('.st'); if (g) go(g.dataset.id); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.st'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(g.dataset.id); } });
}
const ro = new ResizeObserver(() => { drawMap(map, false); drawMap(map2, true); markOn(); });
ro.observe(map); ro.observe(map2);

// legend buttons highlight one line
let active = null;
document.querySelectorAll('.lines button').forEach(b => b.addEventListener('click', () => {
  active = active === b.dataset.line ? null : b.dataset.line;
  document.querySelectorAll('.lines button').forEach(x => x.setAttribute('aria-pressed', x.dataset.line === active));
  map.classList.toggle('dim', !!active);
  map.querySelectorAll('[data-l]').forEach(el => el.classList.toggle('hl', !!active && el.dataset.l.split(' ').includes(active)));
}));

// train follows the race card in view
const now = document.getElementById('now');
function markOn() {
  const id = map2.dataset.at; if (!id) return;
  map2.querySelectorAll('.st').forEach(g => g.classList.toggle('on', g.dataset.id === id));
  const t = map2.querySelector('.train'), s = byId[id];
  if (t && s) t.style.transform = `translate(${s.x}px,${s.y}px)`;
  now.textContent = `Now at: ${s.n}, ${s.yr}`;
}
// On scroll, the current item is the last one whose top has passed 40% of the screen.
const races = [...document.querySelectorAll('.race')];
const navs = [...document.querySelectorAll('.top nav a')];
const secs = navs.map(a => document.querySelector(a.getAttribute('href')));
const current = list => { const y = innerHeight * 0.4; let c = null; for (const el of list) if (el && el.getBoundingClientRect().top < y) c = el; return c; };
function onScroll() {
  const r = current(races) || races[0];
  if (!r.classList.contains('on')) {
    races.forEach(x => x.classList.toggle('on', x === r));
    map2.dataset.at = r.dataset.st; markOn();
  }
  const s = current(secs);
  navs.forEach((a, i) => a.classList.toggle('on', secs[i] === s));
}
addEventListener('scroll', onScroll, {passive:true});
onScroll();
}
