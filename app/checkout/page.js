'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {useCart} from '../../components/CartProvider';
import {rs} from '../../lib/supabase';
import {CITIES} from '../../lib/cities';
const E={email:'',first:'',last:'',address:'',city:'',otherCity:'',postal:'',phone:'',notes:''};
function F({label,err,children}){return <><div className={'fld'+(err?' err':'')}><label>{label}</label>{children}</div>{err&&<p className="ferr">{err}</p>}</>}
export default function Checkout(){
 const {items,total,clear,ready}=useCart();const r=useRouter();
 const [f,setF]=useState(E),[errs,setErrs]=useState({}),[save,setSave]=useState(false),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 useEffect(()=>{try{const s=JSON.parse(localStorage.getItem('aqc_info')||'null');if(s){setF(x=>({...x,...s}));setSave(true)}}catch{}},[]);
 const set=k=>e=>setF({...f,[k]:e.target.value});
 async function submit(e){
  e.preventDefault();setErr('');
  const digits=f.phone.replace(/\D/g,'').replace(/^(92|0)/,'');const v={};
  if(!/^\S+@\S+\.\S+$/.test(f.email))v.email='Enter a valid email address';
  if(!f.first.trim())v.first='Enter your first name';
  if(!f.address.trim())v.address='Enter your delivery address';
  if(!f.city)v.city='Please select city from dropdown';else if(f.city==='Other'&&!f.otherCity.trim())v.other='Enter your city name';
  if(!/^\d{9,10}$/.test(digits))v.phone='Enter a valid mobile number, e.g. 3XX XXXXXXX';
  setErrs(v);if(Object.keys(v).length)return;
  setBusy(true);
  const city=f.city==='Other'?f.otherCity.trim():f.city,name=`${f.first} ${f.last}`.trim(),phone='+92'+digits;
  try{if(save)localStorage.setItem('aqc_info',JSON.stringify({email:f.email,first:f.first,last:f.last,address:f.address,city:f.city,otherCity:f.otherCity,postal:f.postal,phone:f.phone}));else localStorage.removeItem('aqc_info')}catch{}
  try{
   const res=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email:f.email,phone,city,address:f.address+(f.postal?`, ${f.postal}`:''),notes:f.notes,items:items.map(i=>({id:i.id,qty:i.qty}))})});
   const d=await res.json().catch(()=>({}));if(!res.ok)throw new Error('failed');
   sessionStorage.setItem('aqc_last',JSON.stringify({order_no:d.order_no,name,email:f.email,phone,address:f.address,city:city+(f.postal?` ${f.postal}`:''),total:d.total??total,items:d.items??items.map(i=>({name:i.name,price:i.price,qty:i.qty}))}));
   clear();r.push('/order-confirmed');
  }catch{setErr('Could not place your order. Please try again.');setBusy(false)}
 }
 if(!ready)return null;
 if(!items.length&&!busy)return <section><div className="wrap" style={{textAlign:'center'}}><h2 style={{marginBottom:20}}>Your cart is empty</h2><Link className="btn" href="/shop">Browse oranges</Link></div></section>;
 return <><div className="wrap pg"><span className="lbl">Almost there</span><h1><em>Check</em>out</h1></div><section style={{paddingTop:40}}><div className="wrap two">
 <form onSubmit={submit} noValidate>
 <h3 className="sec" style={{marginTop:0}}>Contact</h3>
 <F label="Email" err={errs.email}><input type="email" value={f.email} onChange={set('email')} autoComplete="email"/></F>
 <h3 className="sec">Delivery</h3>
 <F label="Country/Region"><input value="Pakistan" readOnly/></F>
 <div className="g2"><div><F label="First name" err={errs.first}><input value={f.first} onChange={set('first')} autoComplete="given-name"/></F></div><div><F label="Last name"><input value={f.last} onChange={set('last')} autoComplete="family-name"/></F></div></div>
 <F label="Address" err={errs.address}><input value={f.address} onChange={set('address')} autoComplete="street-address" placeholder="House no, street, area"/></F>
 <div className="g2"><div><F label="City" err={errs.city}><select value={f.city} onChange={set('city')}><option value="">Select city from dropdown</option>{CITIES.map(c=><option key={c}>{c}</option>)}</select></F></div><div><F label="Postal code (optional)"><input value={f.postal} onChange={set('postal')} inputMode="numeric"/></F></div></div>
 {f.city==='Other'&&<F label="Your city" err={errs.other}><input value={f.otherCity} onChange={set('otherCity')} placeholder="Type your city name"/></F>}
 <F label="Phone" err={errs.phone}><div className="ph2"><span>🇵🇰 +92</span><input type="tel" value={f.phone} onChange={set('phone')} placeholder="3XX XXXXXXX" autoComplete="tel-national"/></div></F>
 <F label="Order notes (optional)"><input value={f.notes} onChange={set('notes')} placeholder="Landmark, delivery time, etc."/></F>
 <label className="chk"><input type="checkbox" checked={save} onChange={e=>setSave(e.target.checked)}/>Save this information for next time</label>
 <h3 className="sec">Shipping method</h3><div className="opt"><div><b>Cash on Delivery (COD)</b><small>Delivered to your door across Pakistan</small></div><b>Free</b></div>
 <h3 className="sec">Payment</h3><p className="muted" style={{marginBottom:12}}>Cash on delivery is the only payment method. No card or advance payment needed.</p>
 <div className="opt"><div><b>Cash on Delivery (COD)</b><small>You'll pay in cash when your order is delivered.</small></div><span style={{fontSize:'1.6rem'}}>💵</span></div>
 {err&&<p style={{color:'#ff8f8f',marginTop:14}}>{err}</p>}
 <button className="btn" disabled={busy} style={{width:'100%',marginTop:22,padding:'16px'}}>{busy?'Placing order…':`Complete order · ${rs(total)}`}</button>
 <Link href="/cart" className="muted" style={{display:'block',textAlign:'center',marginTop:14}}>← Return to cart</Link></form>
 <aside className="box sum"><h2 style={{fontSize:'1.5rem',marginBottom:6}}>Order summary</h2>
 {items.map(i=><div className="item" key={i.id}>{i.image_url?<img src={i.image_url} alt=""/>:<div className="ph" style={{width:64,height:64,fontSize:'1.6rem',borderRadius:12}}>🍊</div>}<div className="g1"><strong>{i.name}</strong><div className="muted">Qty {i.qty}</div></div><strong>{rs(i.price*i.qty)}</strong></div>)}
 <div className="tr"><span>Subtotal</span><span>{rs(total)}</span></div><div className="tr"><span>Shipping</span><span>Free</span></div><div className="tr big"><span>Total</span><span>{rs(total)}</span></div></aside></div></section></>;
}
