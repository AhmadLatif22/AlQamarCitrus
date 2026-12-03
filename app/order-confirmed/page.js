'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {rs} from '../../lib/supabase';
export default function Confirmed(){
 const [o,setO]=useState(null),[miss,setMiss]=useState(false),[open,setOpen]=useState(false);
 useEffect(()=>{try{const s=JSON.parse(sessionStorage.getItem('aqc_last')||'null');s?setO(s):setMiss(true)}catch{setMiss(true)}},[]);
 if(miss)return <section><div className="wrap" style={{textAlign:'center'}}><h2 style={{marginBottom:20}}>No recent order found</h2><Link className="btn" href="/shop">Browse oranges</Link></div></section>;
 if(!o)return null;
 return <section style={{paddingTop:40}}><div className="wrap" style={{maxWidth:680}}>
 <div className="box" style={{padding:0,overflow:'hidden'}}><button className="osum" onClick={()=>setOpen(!open)}><span>Order summary {open?'▴':'▾'}</span><b>{rs(o.total)}</b></button>
 {open&&<div style={{padding:'0 22px 14px'}}>{o.items.map((i,k)=><div className="tr" key={k}><span>{i.qty} × {i.name}</span><span>{rs(i.price*i.qty)}</span></div>)}</div>}</div>
 <div className="thx"><div className="tick">✓</div><div><small>Confirmation #{o.order_no}</small><h1>Thank you, {o.name.split(' ')[0]}!</h1></div></div>
 <div className="box"><h3>Your order is confirmed</h3><p style={{margin:'8px 0'}}>Please keep <b style={{color:'var(--o)'}}>{rs(o.total)}</b> ready in cash. You pay when your order is delivered.</p><p className="muted">You'll receive a confirmation email soon, and we'll contact you shortly.</p></div>
 <div className="box"><h2 style={{fontSize:'1.6rem'}}>Order details</h2>
 <h4>Contact information</h4><p>{o.email}</p>
 <h4>Shipping address</h4><p>{o.name}<br/>{o.address}<br/>{o.city}<br/>Pakistan<br/>{o.phone}</p>
 <h4>Shipping method</h4><p>Cash on Delivery (COD)</p>
 <h4>Payment</h4><p>Cash on delivery · {rs(o.total)}</p></div>
 <Link className="btn" href="/shop" style={{width:'100%',textAlign:'center',padding:16}}>Continue shopping</Link>
 <p className="muted" style={{textAlign:'center',marginTop:20}}>Need help? <Link href="/contact" style={{color:'var(--j)',textDecoration:'underline'}}>Contact us</Link></p></div></section>;
}
