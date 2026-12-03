import {NextResponse} from 'next/server';
import {supabase} from '../../../lib/supabase';
import {sendOrderEmail} from '../../../lib/email';
export async function POST(req){
 const b=await req.json().catch(()=>null);
 if(!b||!Array.isArray(b.items)||!b.items.length||!b.name||!b.phone||!b.address||!/^\S+@\S+\.\S+$/.test(b.email||''))return NextResponse.json({error:'Invalid order'},{status:400});
 const {data:no,error}=await supabase.rpc('place_order',{p_name:b.name,p_phone:b.phone,p_email:b.email,p_address:b.address,p_city:b.city||'',p_notes:b.notes||'',p_items:b.items.map(i=>({id:i.id,qty:Math.max(1,parseInt(i.qty)||1)}))});
 if(error){console.error('place_order failed:',error.message);return NextResponse.json({error:'Could not place order'},{status:500})}
 let order=null,emailSent=false;
 try{
  const {data,error:e2}=await supabase.rpc('track_order',{p_no:no,p_phone:b.phone});
  if(e2)throw new Error('track_order failed: '+e2.message);
  order=data?.[0]||null;if(!order)throw new Error('track_order returned no order');
  const {data:ps}=await supabase.from('products').select('name,image_url').in('name',order.items.map(i=>i.name));
  order.items=order.items.map(i=>({...i,image_url:ps?.find(p=>p.name===i.name)?.image_url}));
  await sendOrderEmail({to:b.email,name:b.name,phone:b.phone,address:b.address,city:b.city,order});emailSent=true;
 }catch(e){console.error('Order email failed:',e.message||e)}
 return NextResponse.json({order_no:no,total:order?.total,items:order?.items,emailSent});
}
