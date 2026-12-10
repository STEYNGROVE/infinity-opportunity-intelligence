import {estimate} from './estimate.mjs';
const $=id=>document.getElementById(id), key='infinity-register-v1';
let rows=[];try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(data))rows=data.filter(r=>r&&typeof r.name==='string'&&Number.isSafeInteger(r.net)&&['USD','ZAR','USDC'].includes(r.currency));}catch{$('storage').textContent='Saved data unavailable';}
function persist(){try{localStorage.setItem(key,JSON.stringify(rows));$('storage').textContent='Saved on this device only.'}catch{$('storage').textContent='Storage unavailable; changes are temporary.'}render();}
function render(){const now=new Date().toISOString().slice(0,10),week=new Date(Date.now()+7*86400000).toISOString().slice(0,10);$('count').textContent=rows.length;$('positive').textContent=rows.filter(r=>r.net>0).length;$('due').textContent=rows.filter(r=>r.deadline>=now&&r.deadline<=week).length;$('totals').textContent=['USD','ZAR','USDC'].map(c=>c+' '+(rows.filter(r=>r.currency===c).reduce((s,r)=>s+r.net,0)/100).toFixed(2)).join(' • ')+' estimated net (not realized)';const list=$('register');list.replaceChildren();const sorted=[...rows].sort(compareRows);for(const r of sorted){const el=document.createElement('article');el.className='entry';const title=document.createElement('strong');title.textContent=r.name;const info=document.createElement('p');info.textContent=r.currency+' '+(r.net/100).toFixed(2)+' estimated net • '+(r.deadline||'No deadline')+' • Unverified';const rate = hourlyNet(r);
if (Number.isFinite(rate)) info.textContent += ' • ' + r.currency + ' ' + (rate / 100).toFixed(2) + ' per hour';
el.append(title,info);if(r.source){try{const u=new URL(r.source);if(['https:','http:'].includes(u.protocol)){const a=document.createElement('a');a.href=u.href;a.textContent='Review source';a.style.color='#5eead4';a.rel='noopener noreferrer';a.target='_blank';el.append(a)}}catch{}}const analyze=document.createElement('button');analyze.textContent='Send to ORACLE';analyze.onclick=()=>{$('details').value=JSON.stringify(r);$('details').scrollIntoView({behavior:'smooth'});};const del=document.createElement('button');del.textContent='Remove';del.onclick=()=>{rows=rows.filter(x=>x.id!==r.id);persist()};el.append(analyze,del);list.append(el)}if(!rows.length)list.textContent='No saved opportunities yet.';}
$('sort').onchange=render;$('save').onclick=()=>{if(!$('calc').reportValidity())return;try{const revenue=$('revenue').value,cost=$('cost').value,net=estimate(revenue,cost).netMinor;rows.push({id:crypto.randomUUID(),name:$('name').value,currency:$('currency').value,revenue,cost,net,margin:Number(revenue)>0?net/(Number(revenue)*100):null,deadline:$('deadline').value,source:$('source').value,hours:$('hours').value,verified:false});persist()}catch{$('storage').textContent='Invalid amount.'}};render();

function hourlyNet(row) {
  const hours = Number(row.hours);
  return Number.isFinite(hours) && hours >= 0.25 && hours <= 10000
    ? row.net / hours
    : -Infinity;
}

function compareRows(a, b) {
  const sort = $('sort').value;
  if (sort === 'hourly') {
    const currencyOrder = a.currency.localeCompare(b.currency);
    if (currencyOrder) return currencyOrder;
    const aRate = hourlyNet(a);
    const bRate = hourlyNet(b);
    if (aRate !== bRate) return aRate < bRate ? 1 : -1;
  }
  if (sort === 'margin') {
    const aMargin = a.margin ?? -Infinity;
    const bMargin = b.margin ?? -Infinity;
    if (aMargin !== bMargin) return aMargin < bMargin ? 1 : -1;
  }
  return (a.deadline || '9999').localeCompare(b.deadline || '9999');
}

$('sample').addEventListener('click', () => {
  const example = {
    name: 'Fictional example · product catalog cleanup',
    currency: 'USD',
    revenue: '180',
    cost: '30',
    hours: '5',
    source: '',
    deadline: '',
  };
  for (const [field, value] of Object.entries(example)) $(field).value = value;
  $('details').value = 'Fictional sample: A catalog cleanup would earn USD 180, cost USD 30, and take 5 hours. Identify assumptions to verify before quoting.';
  $('calc').requestSubmit();
});
