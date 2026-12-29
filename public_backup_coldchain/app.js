const CAPACITY = 1000;
const STORAGE_KEY = 'coldchainProductsV1';
const SETTINGS_KEY = 'coldchainSettingsV1';
let products = [];
let settings = { A:{current:5,min:2,max:8,history:[5,5.1,4.9,5.2,5,4.8,5.1]}, B:{current:14,min:12,max:16,history:[14,13.8,14.2,14.1,13.9,14,14.3]} };

try { const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)); if(Array.isArray(saved)) products=saved; } catch(e){}
try { const saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)); if(saved&&saved.A&&saved.B) settings=saved; } catch(e){}
const $=s=>document.querySelector(s);
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(products));localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));}
function zoneProducts(zone){return products.filter(p=>p.chamber===zone)}
function occupied(zone){return zoneProducts(zone).reduce((n,p)=>n+(Number(p.quantity)*Number(p.unitVolume)),0)}
function utilization(zone){return Math.min(100,occupied(zone)/CAPACITY*100)}
function totalQuantity(){return products.reduce((n,p)=>n+Number(p.quantity),0)}
function status(zone){const s=settings[zone];return s.current>=s.min&&s.current<=s.max?'Normal':'Warning'}

function render(){
 const a=zoneProducts('A'),b=zoneProducts('B');
 $('#totalProducts').textContent=products.length; $('#totalQuantity').textContent=`${totalQuantity()} total units`;
 $('#totalUtil').textContent=`${((occupied('A')+occupied('B'))/(CAPACITY*2)*100).toFixed(1)}%`;
 ['A','B'].forEach(zone=>renderZone(zone));
 renderLists();renderPhysicalBoxes();
}
function renderZone(zone){
 const s=settings[zone],util=utilization(zone),occ=occupied(zone),count=zoneProducts(zone).length,ok=status(zone)==='Normal';
 const tempEl=$('#temp'+zone),card=$('#cardTemp'+zone),statusEl=$('#status'+zone),cardStatus=$('#cardStatus'+zone);
 if(tempEl)tempEl.textContent=s.current.toFixed(1)+'°C'; if(card)card.textContent=s.current.toFixed(1)+'°C';
 [statusEl,cardStatus].forEach(el=>{if(el){el.textContent=ok?'Normal':'Warning';el.className='status '+(ok?'green':'red')}});
 $('#range'+zone).textContent=`${s.min}–${s.max}°C`; $('#count'+zone).textContent=count; $('#occupied'+zone).textContent=`${occ.toFixed(3)} m³`; $('#util'+zone).textContent=`${util.toFixed(1)}%`;
 $('#boxUtil'+zone).textContent=`${util.toFixed(1)}% utilized`;
 drawChart($('#chart'+zone),s.history,'#'+(zone==='A'?'bce9d4':'dcd4f4'),s.min,s.max);
 drawChart($('#analyticsChart'+zone),s.history,'#'+(zone==='A'?'8ed0b0':'b5a8dc'),s.min,s.max);
}
function renderLists(){ ['A','B'].forEach(zone=>{const list=$('#list'+zone);const items=zoneProducts(zone);$('#colCount'+zone).textContent=items.length;if(!items.length){list.innerHTML='<div class="empty-list"><div>No products added yet.<br>Add your first product to get started.</div></div>';return;}list.innerHTML=items.map(p=>`<div class="product-card"><div class="product-avatar">${iconFor(p.category)}</div><div class="product-info"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.category)} · ${p.quantity} × ${p.unitVolume} m³</span></div><div class="product-actions"><button class="qty-btn" data-qty="-1" data-id="${p.id}">−</button><span class="qty">${p.quantity}</span><button class="qty-btn" data-qty="1" data-id="${p.id}">+</button><button class="icon-btn edit" data-edit="${p.id}" title="Edit">✎</button><button class="icon-btn delete" data-delete="${p.id}" title="Delete">×</button></div></div>`).join('')})}
function renderPhysicalBoxes(){['A','B'].forEach(zone=>{const inner=$('#boxInner'+zone),items=zoneProducts(zone);if(!items.length){inner.innerHTML='<div class="empty-shelf">No products added yet. Add your first product to get started.</div>';return;}let blocks='';items.forEach(p=>{const count=Math.max(1,Math.min(18,Math.ceil(p.quantity/Math.max(1,p.quantity/10))));for(let i=0;i<count;i++)blocks+= '<span class="product-block" title="'+escapeHtml(p.name)+'"></span>'});inner.innerHTML=blocks})}
function iconFor(category){return ({Produce:'🍎',Dairy:'🥛','Meat & Seafood':'🐟',Frozen:'❄',Pharmaceutical:'✚',Other:'📦'})[category]||'📦'}
function escapeHtml(v){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}

function drawChart(canvas,data,color,min,max){if(!canvas)return;const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,rect.width*dpr);canvas.height=130*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const w=rect.width,h=130,pad=12;ctx.clearRect(0,0,w,h);ctx.strokeStyle='#eef1f1';ctx.lineWidth=1;for(let i=0;i<4;i++){const y=22+i*28;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-pad,y);ctx.stroke()}const lows=data.length?[...data,min]:[min],highs=[...lows,max];const low=Math.min(...lows),high=Math.max(...highs);const span=Math.max(1,high-low);ctx.beginPath();data.forEach((v,i)=>{const x=pad+i*((w-pad*2)/Math.max(1,data.length-1));const y=h-pad-(v-low)/span*(h-pad*2);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.lineTo(w-pad,h-pad);ctx.lineTo(pad,h-pad);ctx.closePath();ctx.fillStyle=color+'2a';ctx.fill()}

function openModal(id){$('#'+id).classList.add('open')}
function closeModal(id){$('#'+id).classList.remove('open')}
$('#addProductBtn').onclick=()=>openProduct();$('#addProductBtn2').onclick=()=>openProduct();
function openProduct(product){const form=$('#productForm');form.reset();$('#productId').value='';$('#quantity').value=1;if(product){$('#productModalTitle').textContent='Edit Product';$('#productId').value=product.id;$('#name').value=product.name;$('#category').value=product.category;$('#chamber').value=product.chamber;$('#quantity').value=product.quantity;$('#unitVolume').value=product.unitVolume;$('#requiredMin').value=product.requiredMin;$('#requiredMax').value=product.requiredMax}else $('#productModalTitle').textContent='Add Product';openModal('productModal')}
function submitProduct(e){e.preventDefault();const id=$('#productId').value;const obj={id:id||(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random()),name:$('#name').value.trim(),category:$('#category').value,chamber:$('#chamber').value,quantity:Number($('#quantity').value),unitVolume:Number($('#unitVolume').value),requiredMin:Number($('#requiredMin').value),requiredMax:Number($('#requiredMax').value)};if(!obj.name||obj.quantity<1||obj.unitVolume<=0){return}if(obj.requiredMin>obj.requiredMax){alert('Minimum required temperature cannot be greater than maximum.');return}const old=products.find(p=>p.id===id);const others=products.filter(p=>p.id!==id);const proposed=[...others,obj];const util=proposed.filter(p=>p.chamber===obj.chamber).reduce((n,p)=>n+p.quantity*p.unitVolume,0);if(util>CAPACITY){alert('This product exceeds the fixed capacity of Zone '+obj.chamber+'.');return}if(old)products=products.map(p=>p.id===id?obj:p);else products.push(obj);save();render();closeModal('productModal')}
$('#productForm').addEventListener('submit',submitProduct);

$('#resetBtn').onclick=()=>{if(confirm('Remove all saved products and reset settings?')){products=[];settings={A:{current:5,min:2,max:8,history:[5]},B:{current:14,min:12,max:16,history:[14]}};save();render()}};

document.addEventListener('click',e=>{const close=e.target.dataset.close;if(close)closeModal(close);const id=e.target.dataset.delete;if(id){products=products.filter(p=>p.id!==id);save();render()}const edit=e.target.dataset.edit;if(edit){const p=products.find(x=>x.id===edit);if(p)openProduct(p)}const q=e.target.dataset.qty;if(q){const p=products.find(x=>x.id===e.target.dataset.id);if(p){const next=p.quantity+Number(q);if(next<1)return;const otherOccupied=zoneProducts(p.chamber).filter(x=>x.id!==p.id).reduce((n,x)=>n+x.quantity*x.unitVolume,0);if(otherOccupied+next*p.unitVolume>CAPACITY){alert('Quantity change would exceed Zone '+p.chamber+' capacity.');return}p.quantity=next;save();render()}}const range=e.target.dataset.zone;if(range){$('#rangeTitle').textContent='Temperature Control · Zone '+range;$('#rangeCurrent').value=settings[range].current;$('#rangeMin').value=settings[range].min;$('#rangeMax').value=settings[range].max;$('#rangeForm').dataset.zone=range;openModal('rangeModal')}});
$('#rangeForm').onsubmit=e=>{e.preventDefault();const zone=e.target.dataset.zone,current=Number($('#rangeCurrent').value),min=Number($('#rangeMin').value),max=Number($('#rangeMax').value);if(min>max){alert('Minimum temperature cannot be greater than maximum.');return}settings[zone].current=current;settings[zone].min=min;settings[zone].max=max;settings[zone].history.push(current);settings[zone].history=settings[zone].history.slice(-20);save();render();closeModal('rangeModal')};

['A','B'].forEach(zone=>{const sim=$('#physical'+zone);if(sim)sim.addEventListener('dblclick',()=>{let v=settings[zone].current+(Math.random()>.5?2:-2);settings[zone].current=Math.round(v*10)/10;settings[zone].history.push(settings[zone].current);settings[zone].history=settings[zone].history.slice(-20);save();render()})});
setInterval(()=>{['A','B'].forEach(zone=>{settings[zone].current=Math.round((settings[zone].current+(Math.random()*0.6-0.3))*10)/10;settings[zone].history.push(settings[zone].current);settings[zone].history=settings[zone].history.slice(-20)});save();render()},5000);

document.querySelectorAll('.nav-item').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));btn.classList.add('active');document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$('#'+btn.dataset.page).classList.add('active');$('#pageTitle').textContent=btn.textContent.trim();render()});

document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>closeModal(btn.dataset.close));
document.querySelectorAll('.modal-backdrop').forEach(m=>m.onclick=e=>{if(e.target===m)closeModal(m.id)});
$('#aiBtn').onclick=()=>{const a=zoneProducts('A'),b=zoneProducts('B');if(!a.length&&!b.length){$('#aiResults').innerHTML='<div class="ai-empty">Add products to enable AI analysis.</div>'}else{$('#aiResults').innerHTML=['A','B'].map(zone=>aiZone(zone)).join('')}openModal('aiModal')};
function aiZone(zone){const items=zoneProducts(zone),s=settings[zone],occ=occupied(zone),util=utilization(zone),ok=status(zone)==='Normal',total=items.reduce((n,p)=>n+Number(p.quantity),0);const productsText=items.length?items.map(p=>escapeHtml(p.name)).join(', '):'No products added';let notes=[];if(!items.length)notes.push('This chamber has no manually added products.');else{notes.push(`Required temperature range for added products: maintain the chamber settings between ${s.min}°C and ${s.max}°C.`);if(!ok)notes.push(`Independent temperature warning: simulated current reading ${s.current.toFixed(1)}°C is outside the configured range.`);else notes.push('Current simulated temperature is within the configured range.');if(util>=85)notes.push('Storage capacity insight: this chamber is almost full; consider reducing quantity or using available capacity elsewhere.');else notes.push(`Storage capacity insight: ${(100-util).toFixed(1)}% of this chamber remains available.`);items.forEach(p=>notes.push(`${escapeHtml(p.name)} recommendation: keep within each product entry's configured ${p.requiredMin}–${p.requiredMax}°C range.`))}return `<section class="ai-zone"><h3>Zone ${zone} · Chamber ${zone}</h3><div class="ai-stats"><div class="ai-stat"><span>Products added</span><b>${productsText}</b></div><div class="ai-stat"><span>Total quantity</span><b>${total}</b></div><div class="ai-stat"><span>Occupied volume</span><b>${occ.toFixed(3)} m³</b></div><div class="ai-stat"><span>Available capacity</span><b>${Math.max(0,CAPACITY-occ).toFixed(3)} m³</b></div><div class="ai-stat"><span>Space utilization</span><b>${util.toFixed(1)}%</b></div><div class="ai-stat"><span>Current status</span><b>${ok?'Green · Normal':'Red · Warning'}</b></div></div>${notes.map(n=>`<p class="ai-note ${!ok&&n.includes('warning')?'warning':''}">${n}</p>`).join('')}<p class="helper">Simulated readings and demo analysis only — no physical sensors or real AI service connected.</p></section>`}
window.addEventListener('resize',render);render();