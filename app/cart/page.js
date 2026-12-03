'use client';
import Link from 'next/link';
import {useCart} from '../../components/CartProvider';
import {rs} from '../../lib/supabase';
export default function Cart(){
 const {items,setQty,total,ready}=useCart();
 if(!ready)return null;
 if(!items.length)return <section><div className="wrap" style={{textAlign:'center'}}><div style={{fontSize:'4rem'}}>🛒</div><h2 style={{margin:'12px 0 20px'}}>Your cart is empty</h2><Link className="btn" href="/shop">Browse oranges</Link></div></section>;
 return <><div className="wrap pg"><span className="lbl">Review your order</span><h1>Your <em>cart</em></h1></div>
 <section style={{paddingTop:40}}><div className="wrap two"><div className="box">
 {items.map(i=><div className="item" key={i.id}>{i.image_url?<img src={i.image_url} alt=""/>:<div className="ph" style={{width:64,height:64,fontSize:'1.6rem',borderRadius:12}}>🍊</div>}
 <div className="g1"><strong>{i.name}</strong><div className="muted">{rs(i.price)}</div></div>
 <div className="q"><button onClick={()=>setQty(i.id,i.qty-1)}>−</button>{i.qty}<button onClick={()=>setQty(i.id,i.qty+1)}>+</button></div>
 <strong>{rs(i.price*i.qty)}</strong><button className="rm" aria-label="Remove" onClick={()=>setQty(i.id,0)}>✕</button></div>)}</div>
 <aside className="box sum"><h2 style={{fontSize:'1.5rem',marginBottom:10}}>Order summary</h2>
 <div className="tr"><span>Subtotal</span><span>{rs(total)}</span></div><div className="tr"><span>Shipping</span><span>Free</span></div><div className="tr big"><span>Total</span><span>{rs(total)}</span></div>
 <p className="muted" style={{margin:'14px 0'}}>Pay in cash when your order is delivered.</p>
 <Link className="btn" href="/checkout" style={{width:'100%',textAlign:'center',padding:16}}>Proceed to checkout →</Link>
 <Link href="/shop" className="muted" style={{display:'block',textAlign:'center',marginTop:14}}>← Continue shopping</Link></aside></div></section></>;
}
