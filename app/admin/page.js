'use client';
import {useEffect,useState} from 'react';
import {supabase,rs} from '../../lib/supabase';
import './admin.css';
const ST=['Pending','Confirmed','Packed','Out for Delivery','Delivered','Cancelled'];
const NAV=[['overview','Overview','▦'],['orders','Orders','🧾'],['customers','Customers','👥'],['products','Products','📦'],['settings','Settings','⚙️']];
const day=d=>new Date(d).toISOString().slice(0,10);
const fmt=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const wa=(p,t='')=>`https://wa.me/${String(p||'').replace(/\D/g,'')}?text=${encodeURIComponent(t)}`;
const cls=s=>String(s).replace(/ /g,'');
const Pill=({s})=><span className={'pill st-'+cls(s)}>{s}</span>;
const K=({i,v,l,s,big})=><div className={'k'+(big?' big':'')}>{i&&<i>{i}</i>}<div><small>{l}</small><b>{v}</b>{s&&<small>{s}</small>}</div></div>;

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RCSS=`@page{size:A4;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:13px;line-height:1.5;margin:0}h1{font-size:22px;margin:0 0 2px}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #111;padding-bottom:14px}.muted{color:#555}.r{text-align:right}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#555;margin:22px 0 6px}table{width:100%;border-collapse:collapse}th{text-align:left;font-size:11px;text-transform:uppercase;color:#555;border-bottom:1px solid #111;padding:8px 6px}td{padding:9px 6px;border-bottom:1px solid #ddd;vertical-align:top}td.n,th.n{text-align:right}.tot{margin-left:auto;width:260px;margin-top:12px}.tot div{display:flex;justify-content:space-between;padding:4px 0}.tot .g{border-top:2px solid #111;font-weight:bold;font-size:16px;margin-top:6px;padding-top:8px}.note{margin-top:34px;border-top:1px solid #ddd;padding-top:12px;color:#555;font-size:12px}.sig{margin-top:50px;display:flex;justify-content:space-between}.sig div{border-top:1px solid #111;width:200px;padding-top:4px;font-size:11px;color:#555;text-align:center}`;
const LAND='@page{size:A4 landscape;margin:10mm}td,th{font-size:11px}';
function printDoc(title,css,body){
 const w=window.open('','_blank');if(!w){alert('Please allow pop-ups for this site to print.');return}
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${body}</body></html>`);
 w.document.close();w.focus();setTimeout(()=>w.print(),300);
}
const sellerBlock=s=>`<h1>${esc(s.seller_name||'Al Qamar Citrus')}</h1><div class="muted">${esc(s.seller_address||'Sargodha, Punjab, Pakistan')}<br>${[s.seller_phone&&'Phone: '+esc(s.seller_phone),s.seller_email&&esc(s.seller_email)].filter(Boolean).join(' · ')}${s.seller_tax_id?`<br>NTN/Tax ID: ${esc(s.seller_tax_id)}`:''}</div>`;
const receiptHtml=(o,s={})=>{
 const rows=(o.items||[]).map((i,k)=>`<tr><td>${k+1}</td><td>${esc(i.name)}</td><td class="n">${i.qty}</td><td class="n">${rs(i.price)}</td><td class="n">${rs(i.price*i.qty)}</td></tr>`).join('');
 const paid=o.status==='Delivered';
 return `<div class="top"><div>${sellerBlock(s)}</div><div class="r"><h1>RECEIPT</h1><div class="muted">No. ${esc(o.order_no)}<br>Date: ${esc(fmt(o.created_at))}</div></div></div>
 <h2>Bill to / Ship to</h2><div><b>${esc(o.name)}</b><br>${esc(o.address)}<br>${esc(o.city)}, Pakistan<br>Phone: ${esc(o.phone)}${o.email?`<br>${esc(o.email)}`:''}</div>
 <h2>Items</h2><table><tr><th>#</th><th>Item</th><th class="n">Qty</th><th class="n">Unit price</th><th class="n">Amount</th></tr>${rows}</table>
 <div class="tot"><div><span>Subtotal</span><span>${rs(o.total)}</span></div><div><span>Shipping</span><span>${rs(0)}</span></div><div class="g"><span>Total</span><span>${rs(o.total)}</span></div></div>
 <h2>Payment</h2><div>Cash on Delivery — ${paid?'<b>Paid in cash</b>':'amount due on delivery: <b>'+rs(o.total)+'</b>'}${o.courier?`<br>Courier: ${esc(o.courier)}${o.tracking_no?' · Tracking: '+esc(o.tracking_no):''}`:''}</div>
 <div class="sig"><div>Customer signature</div><div>Seller signature</div></div><div class="note">${esc(s.receipt_note||'Thank you for your order!')}</div>`;
};
const customersHtml=(rows,s={})=>`${sellerBlock(s)}<h2 style="margin-top:18px">Customers report · ${esc(fmt(new Date()))} · ${rows.length} customers</h2>
 <table><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>City</th><th>Address</th><th class="n">Orders</th><th class="n">Spent</th><th>Last order</th></tr>${rows.map((c,k)=>`<tr><td>${k+1}</td><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc(c.email)}</td><td>${esc(c.city)}</td><td>${esc(c.address)}</td><td class="n">${c.n}</td><td class="n">${rs(c.t)}</td><td>${esc(fmt(c.last))}</td></tr>`).join('')}</table>`;

function Login({onDone}){
 const [em,setEm]=useState(''),[pw,setPw]=useState(''),[err,setErr]=useState(''),[b,setB]=useState(false);
 const bad='Cannot reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the server.';
 async function go(e){e.preventDefault();setErr('');setB(true);
  try{const {data,error}=await supabase.auth.signInWithPassword({email:em,password:pw});if(error)setErr(/fetch|load failed|network/i.test(error.message)?bad:error.message);else onDone(data.user)}catch{setErr(bad)}
  setB(false)}
 return <div className="adm a-login"><form className="a-card" onSubmit={go}><div className="lgbox"><img src="/images/logo.png" alt="Al Qamar Citrus"/></div><h1 style={{marginBottom:14}}>Store admin</h1>
 <input type="email" required placeholder="Email" value={em} onChange={e=>setEm(e.target.value)}/><input type="password" required placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)}/>
 {err&&<p style={{color:'#ff8f8f'}}>{err}</p>}<button className="a-btn" style={{width:'100%'}} disabled={b}>{b?'Signing in…':'Sign in'}</button></form></div>;
}

function Overview({orders,prods,go}){
 const [days,setDays]=useState(30),[mode,setMode]=useState('sales');
 const from=Date.now()-days*864e5;
 const inP=orders.filter(o=>new Date(o.created_at).getTime()>=from),live=inP.filter(o=>o.status!=='Cancelled');
 const sum=a=>a.reduce((x,o)=>x+(o.total||0),0),count=s=>orders.filter(o=>s.includes(o.status)).length;
 const items=live.reduce((n,o)=>n+(o.items||[]).reduce((m,i)=>m+i.qty,0),0);
 const sales=sum(live),cash=sum(live.filter(o=>o.status==='Delivered')),toCollect=orders.filter(o=>o.status==='Out for Delivery');
 const bk=[];for(let i=days-1;i>=0;i--)bk.push({d:day(Date.now()-i*864e5),s:0,n:0});
 live.forEach(o=>{const b=bk.find(x=>x.d===day(o.created_at));if(b){b.s+=o.total||0;b.n++}});
 const max=Math.max(1,...bk.map(b=>mode==='sales'?b.s:b.n));
 const by=ST.map(s=>[s,inP.filter(o=>o.status===s).length]).filter(x=>x[1]);
 const tp={};live.forEach(o=>(o.items||[]).forEach(i=>{const t=tp[i.name]||(tp[i.name]={q:0,r:0});t.q+=i.qty;t.r+=i.qty*i.price}));
 const top=Object.entries(tp).sort((a,b)=>b[1].r-a[1].r).slice(0,5),tm=Math.max(1,...top.map(t=>t[1].r));
 const img=n=>prods.find(p=>p.name===n)?.image_url;
 return <>
 <div className="a-bar"><span className="muted">How the shop is doing, and what needs you today.</span><div className="seg">{[7,30,90].map(d=><button key={d} className={days===d?'on':''} onClick={()=>setDays(d)}>{d} days</button>)}</div></div>
 <div className="kp"><K i="⏳" v={count(['Pending'])} l="Awaiting confirmation"/><K i="📦" v={count(['Confirmed','Packed'])} l="To pack & ship"/><K i="💵" v={rs(sum(toCollect))} l={`COD to collect (${toCollect.length})`}/><K i="🚚" v={count(['Out for Delivery'])} l="Out for delivery"/></div>
 <div className="kp"><K big l="Sales" v={rs(sales)} s="Excludes cancelled"/><K big l="Cash collected" v={rs(cash)} s={`${sales?Math.round(cash/sales*100):0}% of sales paid`}/><K big l="Orders" v={inP.length} s={`${inP.length-live.length} cancelled`}/><K big l="Average order" v={rs(live.length?Math.round(sales/live.length):0)} s={`${items} items sold`}/></div>
 <div className="a-grid"><div className="card"><div className="ch"><div><h3>{mode==='sales'?'Sales':'Orders'}</h3><small>Excludes cancelled orders</small></div><div className="seg">{['sales','orders'].map(m=><button key={m} className={mode===m?'on':''} onClick={()=>setMode(m)}>{m==='sales'?'Sales':'Orders'}</button>)}</div></div>
 <div className="bars">{bk.map(b=>{const v=mode==='sales'?b.s:b.n;return <i key={b.d} title={`${b.d}: ${mode==='sales'?rs(v):v}`} style={{height:(v?Math.max(3,v/max*100):0)+'%'}}/>})}</div>
 <div className="axis"><span>{bk[0].d.slice(5)}</span><span>{bk[bk.length-1].d.slice(5)}</span></div></div>
 <div className="card"><div className="ch"><h3>Orders by status</h3><small>{inP.length} in period</small></div><div className="stack">{by.map(([s,n])=><i key={s} className={'bg-'+cls(s)} style={{flex:n}}/>)}</div>
 {by.map(([s,n])=><div className="sl" key={s}><span className={'dot bg-'+cls(s)}/>{s}<b>{n}</b></div>)}{!by.length&&<p className="muted pad">No orders in this period.</p>}</div></div>
 <div className="a-grid"><div className="card"><div className="ch"><h3>Recent orders</h3><button className="a-btn ghost sm" onClick={()=>go('orders')}>View all</button></div>
 {orders.slice(0,7).map(o=><div className="row" key={o.id}><div><b>{o.order_no}</b><small>{fmt(o.created_at)}</small></div><div><span>{o.name}</span><small>{o.city}</small></div><b>{rs(o.total)}</b><Pill s={o.status}/></div>)}{!orders.length&&<p className="muted pad">No orders yet.</p>}</div>
 <div className="card"><div className="ch"><h3>Top products</h3><small>By sales</small></div>
 {top.map(([n,t])=><div className="tp" key={n}>{img(n)?<img src={img(n)} alt=""/>:<span className="tpi">🍊</span>}<div className="g1"><b>{n}</b><small>{t.q} sold</small><div className="meter"><i style={{width:t.r/tm*100+'%'}}/></div></div><b>{rs(t.r)}</b></div>)}{!top.length&&<p className="muted pad">No sales yet.</p>}</div></div></>;
}

function Orders({orders,setOrders,seller}){
 const [f,setF]=useState('All'),[q,setQ]=useState(''),[open,setOpen]=useState(null);
 const list=orders.filter(o=>(f==='All'||o.status===f)&&(!q||[o.order_no,o.name,o.phone,o.city].join(' ').toLowerCase().includes(q.toLowerCase())));
 const edit=(id,k,v)=>setOrders(orders.map(o=>o.id===id?{...o,[k]:v}:o));
 const save=async o=>{const {error}=await supabase.from('orders').update({status:o.status,courier:o.courier,tracking_no:o.tracking_no,tracking_note:o.tracking_note,updated_at:new Date()}).eq('id',o.id);alert(error?error.message:'Saved')};
 return <><div className="a-bar"><div className="chips">{['All',...ST].map(s=><button key={s} className={f===s?'on':''} onClick={()=>setF(s)}>{s}{s!=='All'&&<em>{orders.filter(o=>o.status===s).length}</em>}</button>)}</div>
 <input className="srch" placeholder="Search order, name, phone, city" value={q} onChange={e=>setQ(e.target.value)}/></div>
 {list.map(o=><div className="card" key={o.id}><div className="row clk" onClick={()=>setOpen(open===o.id?null:o.id)}><div><b>{o.order_no}</b><small>{fmt(o.created_at)}</small></div><div><span>{o.name}</span><small>{o.city}</small></div><b>{rs(o.total)}</b><Pill s={o.status}/></div>
 {open===o.id&&<div className="det"><div className="cols"><div><h4>Customer</h4><p>{o.name}<br/>{o.phone}{o.email&&<><br/>{o.email}</>}</p><p>{o.address}, {o.city}</p>{o.notes&&<p><i>Note: {o.notes}</i></p>}
 <a className="a-btn wa sm" target="_blank" rel="noreferrer" href={wa(o.phone,`Assalam o Alaikum ${o.name}, this is Al Qamar Citrus about your order ${o.order_no}.`)}>WhatsApp customer</a></div>
 <div><h4>Items</h4>{(o.items||[]).map((i,k)=><p key={k}>{i.qty} × {i.name} — {rs(i.price*i.qty)}</p>)}<p><b>Total (COD): {rs(o.total)}</b></p></div>
 <div><h4>Update</h4><select value={o.status} onChange={e=>edit(o.id,'status',e.target.value)}>{ST.map(s=><option key={s}>{s}</option>)}</select>
 <input placeholder="Courier (e.g. TCS, Leopards)" value={o.courier||''} onChange={e=>edit(o.id,'courier',e.target.value)}/><input placeholder="Tracking number" value={o.tracking_no||''} onChange={e=>edit(o.id,'tracking_no',e.target.value)}/><input placeholder="Note" value={o.tracking_note||''} onChange={e=>edit(o.id,'tracking_note',e.target.value)}/>
 <button className="a-btn" onClick={()=>save(o)}>Save update</button> <button className="a-btn ghost" onClick={()=>printDoc('Receipt '+o.order_no,RCSS,receiptHtml(o,seller))}>🖨 Print receipt</button></div></div></div>}</div>)}
 {!list.length&&<p className="muted pad">No orders found.</p>}</>;
}

function Customers({orders,seller}){
 const m={};orders.forEach(o=>{const c=m[o.phone]||(m[o.phone]={name:o.name,phone:o.phone,email:o.email,city:o.city,address:o.address,n:0,t:0,last:o.created_at});c.n++;if(o.status!=='Cancelled')c.t+=o.total||0});
 const rows=Object.values(m).sort((a,b)=>b.t-a.t);
 return <><div className="a-bar"><span className="muted">{rows.length} customers</span><button className="a-btn" onClick={()=>printDoc('Customers',RCSS+LAND,customersHtml(rows,seller))}>🖨 Print customers (PDF)</button></div>
 <div className="card tw"><div className="trow head"><span>Customer</span><span>City</span><span>Orders</span><span>Spent</span><span>Last order</span></div>
 {rows.map(c=><div className="trow" key={c.phone}><span><b>{c.name}</b><small>{c.phone}</small></span><span>{c.city}</span><span>{c.n}</span><span>{rs(c.t)}</span><span>{fmt(c.last)}</span></div>)}{!rows.length&&<p className="muted pad">No customers yet.</p>}</div></>;
}

function Products({prods,reload}){
 const E={name:'',price:'',unit:'per dozen',description:'',stock:100};
 const [np,setNp]=useState(E),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[ed,setEd]=useState({}),[open,setOpen]=useState(null);
 async function add(e){e.preventDefault();setBusy(true);let image_url=null;
  if(file){const path=Date.now()+'-'+file.name.replace(/\s/g,'_');const up=await supabase.storage.from('products').upload(path,file);if(up.error){setBusy(false);return alert(up.error.message)}image_url=supabase.storage.from('products').getPublicUrl(path).data.publicUrl}
  const slug=np.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const {error}=await supabase.from('products').insert({...np,slug,price:+np.price,stock:+np.stock,image_url});setBusy(false);
  if(error)return alert(error.message);setNp(E);setFile(null);reload()}
 const e1=(p,k)=>ed[p.id]?.[k]??p[k]??'',set=(p,k,v)=>setEd({...ed,[p.id]:{...ed[p.id],[k]:v}});
 const upd=async p=>{const {error}=await supabase.from('products').update({price:+e1(p,'price'),stock:+e1(p,'stock'),name:e1(p,'name'),unit:e1(p,'unit'),description:e1(p,'description')}).eq('id',p.id);alert(error?error.message:'Saved');reload()};
 return <><form className="card pad" onSubmit={add}><h3>Add product</h3><div className="fgrid"><input required placeholder="Name" value={np.name} onChange={e=>setNp({...np,name:e.target.value})}/><input required type="number" placeholder="Price (Rs)" value={np.price} onChange={e=>setNp({...np,price:e.target.value})}/><input placeholder="Unit (per dozen / per kg)" value={np.unit} onChange={e=>setNp({...np,unit:e.target.value})}/><input type="number" placeholder="Stock" value={np.stock} onChange={e=>setNp({...np,stock:e.target.value})}/></div>
 <textarea rows="3" placeholder="Description (good for SEO)" value={np.description} onChange={e=>setNp({...np,description:e.target.value})}/><div className="frow"><input type="file" accept="image/*" onChange={e=>setFile(e.target.files[0])}/><button className="a-btn" disabled={busy}>{busy?'Adding…':'Add product'}</button></div></form>
 <div className="pgrid">{prods.map(p=><div className={'pcard'+(p.active?'':' off')} key={p.id}>
 <div className="pimg">{p.image_url?<img src={p.image_url} alt={p.name}/>:<span>🍊</span>}{!p.active&&<em>Hidden</em>}</div>
 <div className="pb"><h3>{p.name}</h3><small>{p.unit}</small>
 <div className="pf"><label>Price (Rs)<input type="number" value={e1(p,'price')} onChange={e=>set(p,'price',e.target.value)}/></label><label>Stock<input type="number" value={e1(p,'stock')} onChange={e=>set(p,'stock',e.target.value)}/></label></div>
 {open===p.id&&<div><label className="lb">Name<input value={e1(p,'name')} onChange={e=>set(p,'name',e.target.value)}/></label><label className="lb">Unit<input value={e1(p,'unit')} onChange={e=>set(p,'unit',e.target.value)}/></label><label className="lb">Description<textarea rows="6" value={e1(p,'description')} onChange={e=>set(p,'description',e.target.value)}/></label></div>}
 <div className="pa"><button className="a-btn sm" onClick={()=>upd(p)}>Save</button><button className="a-btn ghost sm" onClick={()=>setOpen(open===p.id?null:p.id)}>{open===p.id?'Close':'Edit details'}</button><button className="a-btn ghost sm" onClick={async()=>{await supabase.from('products').update({active:!p.active}).eq('id',p.id);reload()}}>{p.active?'Hide':'Show'}</button>
 <button className="a-btn ghost sm" onClick={async()=>{if(confirm('Delete this product?')){await supabase.from('products').delete().eq('id',p.id);reload()}}}>Delete</button></div></div></div>)}</div>
 {!prods.length&&<p className="muted pad">No products yet.</p>}</>;
}

function Settings({user,signOut,seller,setSeller}){
 const [pw,setPw]=useState(''),[m,setM]=useState(''),[sm,setSm]=useState('');
 const [f,setF]=useState({seller_name:'',seller_address:'',seller_phone:'',seller_email:'',seller_tax_id:'',receipt_note:''});
 useEffect(()=>{setF(x=>{const n={...x};Object.keys(x).forEach(k=>{if(seller&&seller[k]!=null)n[k]=seller[k]});return n})},[seller]);
 const set=k=>e=>setF({...f,[k]:e.target.value});
 const saveSeller=async e=>{e.preventDefault();setSm('');const {error}=await supabase.from('store_settings').upsert({id:1,...f});
  if(error)setSm(/store_settings/.test(error.message)?'The settings table is missing. Run supabase/schema.sql in the Supabase SQL Editor (it is safe to run again), then try again.':error.message);else{setSm('Seller information saved.');setSeller({...seller,...f})}};
 const ch=async e=>{e.preventDefault();const {error}=await supabase.auth.updateUser({password:pw});setM(error?error.message:'Password updated.');if(!error)setPw('')};
 return <><form className="card pad" onSubmit={saveSeller} style={{maxWidth:680}}><h3>Seller information</h3><p className="muted">Printed at the top of every receipt and customer report.</p>
 <h4 style={{marginTop:14}}>Business name</h4><input value={f.seller_name} onChange={set('seller_name')} placeholder="Al Qamar Citrus"/>
 <h4>Address</h4><textarea rows="2" value={f.seller_address} onChange={set('seller_address')} placeholder="Sargodha, Punjab, Pakistan"/>
 <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><div><h4>Phone</h4><input value={f.seller_phone} onChange={set('seller_phone')} placeholder="03XX XXXXXXX"/></div><div><h4>Email</h4><input value={f.seller_email} onChange={set('seller_email')} placeholder="info@alqamarcitrus.com"/></div></div>
 <h4>NTN / Tax ID (optional)</h4><input value={f.seller_tax_id} onChange={set('seller_tax_id')}/>
 <h4>Receipt footer note</h4><input value={f.receipt_note} onChange={set('receipt_note')} placeholder="Thank you for your order!"/>
 <button className="a-btn">Save seller information</button>{sm&&<p style={{marginTop:10}}>{sm}</p>}</form>
 <div className="card pad" style={{maxWidth:680}}><h3>Account</h3><p className="muted">Signed in as {user.email}</p><form onSubmit={ch} style={{marginTop:12}}><h4>New password</h4><input type="password" minLength={8} required placeholder="At least 8 characters" value={pw} onChange={e=>setPw(e.target.value)}/><button className="a-btn">Change password</button></form>{m&&<p style={{marginTop:10}}>{m}</p>}<hr style={{margin:'18px 0',border:0,borderTop:'1px solid var(--line)'}}/><button className="a-btn ghost" onClick={signOut}>Sign out</button></div></>;
}

export default function Admin(){
 const [u,setU]=useState(null),[ready,setReady]=useState(false),[view,setView]=useState('overview'),[orders,setOrders]=useState([]),[prods,setProds]=useState([]),[isAdmin,setIsAdmin]=useState(true),[loadErr,setLoadErr]=useState(''),[seller,setSeller]=useState({});
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setU(data.session?.user||null);setReady(true)})},[]);
 const load=async()=>{const [o,p]=await Promise.all([supabase.from('orders').select('*').order('created_at',{ascending:false}),supabase.from('products').select('*').order('created_at',{ascending:false})]);setOrders(o.data||[]);setProds(p.data||[]);setLoadErr(o.error?.message||'');const a=await supabase.rpc('is_admin');setIsAdmin(a.data===true);const st=await supabase.from('store_settings').select('*').eq('id',1).maybeSingle();setSeller(st.data||{})};
 useEffect(()=>{if(u)load()},[u]);
 const signOut=()=>supabase.auth.signOut().then(()=>setU(null));
 if(!ready)return <div className="adm"/>;
 if(!u)return <Login onDone={setU}/>;
 const pending=orders.filter(o=>o.status==='Pending').length,V={overview:Overview,orders:Orders,customers:Customers,products:Products,settings:Settings}[view];
 return <div className="adm"><aside className="a-side"><img src="/images/logo.png" alt="Al Qamar Citrus" className="a-logo"/>
 <nav>{NAV.map(([k,t,i])=><button key={k} className={view===k?'on':''} onClick={()=>setView(k)}><span>{i}</span>{t}{k==='orders'&&pending>0&&<b>{pending}</b>}</button>)}</nav>
 <div className="a-spacer"/><a href="/" target="_blank" rel="noreferrer" className="a-link">↗ View storefront</a><button className="a-link" onClick={signOut}>⎋ Sign out</button></aside>
 <main className="a-main"><div className="a-top"><h1>{NAV.find(n=>n[0]===view)[1]}</h1><button className="a-btn ghost sm" onClick={load}>↻ Refresh</button></div>
 {!isAdmin&&<div className="a-warn"><b>This account is not an admin, so orders are hidden.</b><br/>Signed in as {u.email}. In Supabase, open SQL Editor and run: <code>insert into admins values('{u.email}') on conflict do nothing;</code> then refresh.</div>}
 {loadErr&&<div className="a-warn">Could not load orders: {loadErr}</div>}
 <V orders={orders} setOrders={setOrders} prods={prods} reload={load} go={setView} user={u} signOut={signOut} seller={seller} setSeller={setSeller}/></main></div>;
}
