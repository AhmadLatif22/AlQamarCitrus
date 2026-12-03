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

function Orders({orders,setOrders}){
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
 <button className="a-btn" onClick={()=>save(o)}>Save update</button></div></div></div>}</div>)}
 {!list.length&&<p className="muted pad">No orders found.</p>}</>;
}

function Customers({orders}){
 const m={};orders.forEach(o=>{const c=m[o.phone]||(m[o.phone]={name:o.name,phone:o.phone,city:o.city,n:0,t:0,last:o.created_at});c.n++;if(o.status!=='Cancelled')c.t+=o.total||0;if(o.created_at>c.last)c.last=o.created_at});
 const rows=Object.values(m).sort((a,b)=>b.t-a.t);
 return <div className="card tw"><div className="trow head"><span>Customer</span><span>City</span><span>Orders</span><span>Spent</span><span>Last order</span></div>
 {rows.map(c=><div className="trow" key={c.phone}><span><b>{c.name}</b><small>{c.phone}</small></span><span>{c.city}</span><span>{c.n}</span><span>{rs(c.t)}</span><span>{fmt(c.last)}</span></div>)}{!rows.length&&<p className="muted pad">No customers yet.</p>}</div>;
}

function Products({prods,reload}){
 const E={name:'',price:'',unit:'per dozen',description:'',stock:100};
 const [np,setNp]=useState(E),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[ed,setEd]=useState({});
 async function add(e){e.preventDefault();setBusy(true);let image_url=null;
  if(file){const path=Date.now()+'-'+file.name.replace(/\s/g,'_');const up=await supabase.storage.from('products').upload(path,file);if(up.error){setBusy(false);return alert(up.error.message)}image_url=supabase.storage.from('products').getPublicUrl(path).data.publicUrl}
  const slug=np.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const {error}=await supabase.from('products').insert({...np,slug,price:+np.price,stock:+np.stock,image_url});setBusy(false);
  if(error)return alert(error.message);setNp(E);setFile(null);reload()}
 const e1=(p,k)=>ed[p.id]?.[k]??p[k],set=(p,k,v)=>setEd({...ed,[p.id]:{...ed[p.id],[k]:v}});
 const upd=async p=>{const {error}=await supabase.from('products').update({price:+e1(p,'price'),stock:+e1(p,'stock')}).eq('id',p.id);alert(error?error.message:'Saved');reload()};
 return <><form className="card pad" onSubmit={add}><h3>Add product</h3><div className="fgrid"><input required placeholder="Name" value={np.name} onChange={e=>setNp({...np,name:e.target.value})}/><input required type="number" placeholder="Price (Rs)" value={np.price} onChange={e=>setNp({...np,price:e.target.value})}/><input placeholder="Unit (per dozen / per kg)" value={np.unit} onChange={e=>setNp({...np,unit:e.target.value})}/><input type="number" placeholder="Stock" value={np.stock} onChange={e=>setNp({...np,stock:e.target.value})}/></div>
 <textarea rows="3" placeholder="Description (good for SEO)" value={np.description} onChange={e=>setNp({...np,description:e.target.value})}/><div className="frow"><input type="file" accept="image/*" onChange={e=>setFile(e.target.files[0])}/><button className="a-btn" disabled={busy}>{busy?'Adding…':'Add product'}</button></div></form>
 <div className="pgrid">{prods.map(p=><div className={'pcard'+(p.active?'':' off')} key={p.id}>
 <div className="pimg">{p.image_url?<img src={p.image_url} alt={p.name}/>:<span>🍊</span>}{!p.active&&<em>Hidden</em>}</div>
 <div className="pb"><h3>{p.name}</h3><small>{p.unit}</small>
 <div className="pf"><label>Price (Rs)<input type="number" value={e1(p,'price')} onChange={e=>set(p,'price',e.target.value)}/></label><label>Stock<input type="number" value={e1(p,'stock')} onChange={e=>set(p,'stock',e.target.value)}/></label></div>
 <div className="pa"><button className="a-btn sm" onClick={()=>upd(p)}>Save</button><button className="a-btn ghost sm" onClick={async()=>{await supabase.from('products').update({active:!p.active}).eq('id',p.id);reload()}}>{p.active?'Hide':'Show'}</button>
 <button className="a-btn ghost sm" onClick={async()=>{if(confirm('Delete this product?')){await supabase.from('products').delete().eq('id',p.id);reload()}}}>Delete</button></div></div></div>)}</div>
 {!prods.length&&<p className="muted pad">No products yet.</p>}</>;
}

function Settings({user,signOut}){
 const [pw,setPw]=useState(''),[m,setM]=useState('');
 const ch=async e=>{e.preventDefault();const {error}=await supabase.auth.updateUser({password:pw});setM(error?error.message:'Password updated.');if(!error)setPw('')};
 return <div className="card pad" style={{maxWidth:520}}><h3>Account</h3><p className="muted">Signed in as {user.email}</p><form onSubmit={ch} style={{marginTop:12}}><h4>New password</h4><input type="password" minLength={8} required placeholder="At least 8 characters" value={pw} onChange={e=>setPw(e.target.value)}/><button className="a-btn">Change password</button></form>{m&&<p style={{marginTop:10}}>{m}</p>}<hr style={{margin:'18px 0',border:0,borderTop:'1px solid var(--line)'}}/><button className="a-btn ghost" onClick={signOut}>Sign out</button></div>;
}

export default function Admin(){
 const [u,setU]=useState(null),[ready,setReady]=useState(false),[view,setView]=useState('overview'),[orders,setOrders]=useState([]),[prods,setProds]=useState([]);
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setU(data.session?.user||null);setReady(true)})},[]);
 const load=async()=>{const [o,p]=await Promise.all([supabase.from('orders').select('*').order('created_at',{ascending:false}),supabase.from('products').select('*').order('created_at',{ascending:false})]);setOrders(o.data||[]);setProds(p.data||[])};
 useEffect(()=>{if(u)load()},[u]);
 const signOut=()=>supabase.auth.signOut().then(()=>setU(null));
 if(!ready)return <div className="adm"/>;
 if(!u)return <Login onDone={setU}/>;
 const pending=orders.filter(o=>o.status==='Pending').length,V={overview:Overview,orders:Orders,customers:Customers,products:Products,settings:Settings}[view];
 return <div className="adm"><aside className="a-side"><img src="/images/logo.png" alt="Al Qamar Citrus" className="a-logo"/>
 <nav>{NAV.map(([k,t,i])=><button key={k} className={view===k?'on':''} onClick={()=>setView(k)}><span>{i}</span>{t}{k==='orders'&&pending>0&&<b>{pending}</b>}</button>)}</nav>
 <div className="a-spacer"/><a href="/" target="_blank" rel="noreferrer" className="a-link">↗ View storefront</a><button className="a-link" onClick={signOut}>⎋ Sign out</button></aside>
 <main className="a-main"><div className="a-top"><h1>{NAV.find(n=>n[0]===view)[1]}</h1><button className="a-btn ghost sm" onClick={load}>↻ Refresh</button></div>
 <V orders={orders} setOrders={setOrders} prods={prods} reload={load} go={setView} user={u} signOut={signOut}/></main></div>;
}
