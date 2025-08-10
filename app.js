// Stock Soup Rewards - vanilla JS (merged PWA)
const STORAGE_KEY = 'stock-soup-rewards-v1';
function startOfDayISO(date = new Date()) {
  const d = new Date(date);
  d.setHours(0,0,0,0);
  return d.toISOString().slice(0,10);
}
function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  const day = start.getDay();
  start.setDate(start.getDate() - day);
  const weeks = [];
  for (let w=0; w<6; w++) {
    const row=[];
    for (let d=0; d<7; d++) { row.push(new Date(start)); start.setDate(start.getDate()+1); }
    weeks.push(row);
  }
  return weeks;
}
function uid(){ return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`; }
function defaultRewards(){ return [{id:uid(),name:'New wooden spoon',cost:50},{id:uid(),name:'Fancy stock bones',cost:80},{id:uid(),name:'Dinner out',cost:150}]; }
function defaultState(){ return { meals:[], rewards:defaultRewards(), redeemed:[], pointsPerSoup:10 }; }
function loadState(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      meals: Array.isArray(parsed.meals)?parsed.meals:[],
      rewards: Array.isArray(parsed.rewards)?parsed.rewards:defaultRewards(),
      redeemed: Array.isArray(parsed.redeemed)?parsed.redeemed:[],
      pointsPerSoup: typeof parsed.pointsPerSoup==='number'?parsed.pointsPerSoup:10,
    };
  } catch { return defaultState(); }
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function calcStreak(meals){
  if (!meals.length) return 0;
  const set = new Set(meals);
  let streak=0;
  let cursor = new Date();
  while (true){
    const iso = startOfDayISO(cursor);
    if (set.has(iso)){ streak++; cursor.setDate(cursor.getDate()-1); } else break;
  }
  return streak;
}
function calcPoints(meals, pps){
  const set = new Set(meals);
  let total=0;
  meals.forEach(iso => {
    total += pps;
    const d = new Date(iso);
    const prev = new Date(d); prev.setDate(prev.getDate()-1);
    if (set.has(startOfDayISO(prev))) total += 2;
  });
  return total;
}

let state = loadState();
let y = new Date().getFullYear();
let m = new Date().getMonth();
const todayISO = startOfDayISO();

const el = (id) => document.getElementById(id);
const monthLabel = el('monthLabel');
const calendar = el('calendar');
const dow = el('dow');
const logBtn = el('logBtn');
const undoBtn = el('undoBtn');
const dateInput = el('dateInput');
const toggleDateBtn = el('toggleDateBtn');
const prevBtn = el('prevBtn');
const nextBtn = el('nextBtn');
const statMeals = el('statMeals');
const statStreak = el('statStreak');
const statPoints = el('statPoints');
const badges = el('badges');
const rewards = el('rewards');
const rName = el('rName');
const rCost = el('rCost');
const addReward = el('addReward');
const exportBtn = el('exportBtn');
const importFile = el('importFile');

function render(){
  const hasToday = state.meals.includes(todayISO);
  logBtn.disabled = hasToday;
  logBtn.textContent = hasToday ? 'Logged' : 'I ate stock soup tonight';
  undoBtn.style.display = hasToday ? 'inline-block' : 'none';

  const monthName = new Date(y, m, 1).toLocaleString(undefined, {month:'long', year:'numeric'});
  monthLabel.textContent = monthName;

  dow.innerHTML = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div style="text-align:center;padding:4px 0">${d}</div>`).join('');

  const weeks = monthMatrix(y, m);
  const mealsSet = new Set(state.meals);
  let html = '';
  for (let wi=0; wi<weeks.length; wi++){
    for (let di=0; di<7; di++){
      const d = weeks[wi][di];
      const iso = startOfDayISO(d);
      const inMonth = d.getMonth()===m;
      const eaten = mealsSet.has(iso);
      html += `<button class="cal-day ${inMonth?'':'dim'}" data-date="${iso}">
        <span class="n">${d.getDate()}</span>
        ${eaten?'<span class="b">🍲</span>':''}
      </button>`;
    }
  }
  calendar.innerHTML = html;

  const streak = calcStreak(state.meals);
  const points = calcPoints(state.meals, state.pointsPerSoup);
  statMeals.textContent = state.meals.length;
  statStreak.textContent = `${streak} day${streak===1?'':'s'}`;
  statPoints.textContent = points;

  const earned = [{label:'5 soups',need:5},{label:'10 soups',need:10},{label:'20 soups',need:20},{label:'30 soups',need:30}]
    .filter(b => state.meals.length >= b.need);
  badges.innerHTML = earned.map(b=>`<span class="badge">${b.label}</span>`).join('');

  rewards.innerHTML = state.rewards.map(r=>{
    const can = points >= r.cost;
    return `<div class="reward">
      <div class="reward-info"><div class="reward-name">${r.name}</div><div class="small">Cost: ${r.cost} pts</div></div>
      <div class="reward-actions">
        <button class="btn ${can?'p':''}" data-action="redeem" data-id="${r.id}" ${can?'':'disabled'}>Redeem</button>
        <button class="btn" data-action="delete" data-id="${r.id}">Delete</button>
      </div>
    </div>`;
  }).join('');

  saveState();
}

calendar.addEventListener('click', (e)=>{
  const t = e.target.closest('[data-date]'); if(!t) return;
  const iso = t.getAttribute('data-date');
  const i = state.meals.indexOf(iso);
  if (i>=0) state.meals.splice(i,1); else { state.meals.push(iso); state.meals.sort(); }
  render();
});
logBtn.addEventListener('click', ()=>{
  if (!state.meals.includes(todayISO)){ state.meals.push(todayISO); state.meals.sort(); }
  render();
});
undoBtn.addEventListener('click', ()=>{
  const i = state.meals.indexOf(todayISO);
  if (i>=0){ state.meals.splice(i,1); }
  render();
});
prevBtn.addEventListener('click', ()=>{ if (m===0){ y--; m=11;} else m--; render(); });
nextBtn.addEventListener('click', ()=>{ if (m===11){ y++; m=0;} else m++; render(); });
dateInput.value = startOfDayISO();
toggleDateBtn.addEventListener('click', ()=>{
  const iso = dateInput.value;
  if (!iso) return;
  const i = state.meals.indexOf(iso);
  if (i>=0) state.meals.splice(i,1); else { state.meals.push(iso); state.meals.sort(); }
  render();
});
addReward.addEventListener('click', ()=>{
  const name = rName.value.trim();
  const cost = Math.max(1, parseInt(rCost.value||'0',10));
  if (!name) return;
  state.rewards.push({ id: uid(), name, cost });
  rName.value=''; rCost.value='100';
  render();
});
rewards.addEventListener('click', (e)=>{
  const btn = e.target.closest('button'); if(!btn) return;
  const id = btn.getAttribute('data-id');
  const action = btn.getAttribute('data-action');
  if (action==='delete'){
    state.rewards = state.rewards.filter(r=>r.id!==id);
  } else if (action==='redeem'){
    state.redeemed.push({ rewardId:id, at: new Date().toISOString() });
  }
  render();
});
exportBtn.addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(state,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='stock-soup-rewards.json'; a.click();
  URL.revokeObjectURL(url);
});
importFile.addEventListener('change', (e)=>{
  const f = e.target.files && e.target.files[0]; if(!f) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const obj = JSON.parse(String(reader.result));
      state = {
        meals: Array.isArray(obj.meals)?obj.meals:[],
        rewards: Array.isArray(obj.rewards)?obj.rewards:defaultRewards(),
        redeemed: Array.isArray(obj.redeemed)?obj.redeemed:[],
        pointsPerSoup: typeof obj.pointsPerSoup==='number'?obj.pointsPerSoup:10,
      };
      render();
    } catch {}
  };
  reader.readAsText(f);
});

render();
