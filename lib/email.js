const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'Rs.'+Number(n).toLocaleString('en-PK',{minimumFractionDigits:2,maximumFractionDigits:2});
export async function sendOrderEmail({to,name,phone,address,city,order}){
 const key=process.env.RESEND_API_KEY;if(!key)throw new Error('RESEND_API_KEY is not set');
 const site=process.env.NEXT_PUBLIC_SITE_URL||'',logo=process.env.EMAIL_LOGO_URL||(/^https:\/\//.test(site)?site.replace(/\/$/,'')+'/images/logo.png':''),contact=process.env.RESEND_REPLY_TO||process.env.NEXT_PUBLIC_EMAIL;
 const first=esc(String(name||'').split(' ')[0]),no=order.order_no,bd='border-bottom:1px solid #e5e5e5';
 const rows=order.items.map(i=>`<tr>${i.image_url?`<td width="68" style="padding:14px 0;${bd}"><img src="${esc(i.image_url)}" width="56" height="56" alt="" style="display:block;border-radius:6px;object-fit:cover"></td>`:''}<td style="padding:14px ${i.image_url?12:0}px 14px ${i.image_url?12:0}px;${bd};font-size:14px;color:#222"><b>${esc(i.name)} × ${i.qty}</b></td><td align="right" style="padding:14px 0;${bd};font-size:14px;color:#222"><b>${money(i.price*i.qty)}</b></td></tr>`).join('');
 const tot=(l,v,b)=>`<tr><td style="padding:5px 0;font-size:${b?15:13}px;color:#555">${l}</td><td align="right" style="padding:5px 0;font-size:${b?20:13}px;color:#111"><b>${v}</b></td></tr>`;
 const h='margin:0 0 6px;font-size:13px;color:#111';
 const html=`<div style="background:#fff;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#333"><div style="max-width:560px;margin:auto">
 <table width="100%" cellspacing="0"><tr><td>${logo?`<img src="${esc(logo)}" height="44" alt="Al Qamar Citrus" style="display:block;height:44px;width:auto">`:'<span style="font-size:22px;font-weight:bold;color:#111">Al Qamar Citrus</span>'}</td><td align="right" style="font-size:12px;color:#777;letter-spacing:.04em">ORDER #${esc(no)}</td></tr></table>
 <h1 style="font-size:20px;margin:40px 0 8px;color:#111">Thank you for your purchase!</h1>
 <p style="font-size:14px;color:#555;line-height:1.6;margin:0 0 22px">Hi ${first}, your order is confirmed. We will contact you shortly to arrange delivery. Please keep the total ready in cash.</p>
 ${site?`<a href="${esc(site)}" style="background:#1a73b8;color:#fff;text-decoration:none;padding:14px 22px;font-size:14px;border-radius:3px;display:inline-block">Visit our store</a>`:''}
 <h2 style="font-size:15px;margin:44px 0 6px;color:#111;font-weight:normal">Order summary</h2>
 <table width="100%" cellspacing="0">${rows}</table>
 <table width="60%" align="right" cellspacing="0" style="margin-top:14px">${tot('Subtotal',money(order.total))}${tot('Shipping',money(0))}<tr><td colspan="2" style="${bd};padding-top:6px"></td></tr>${tot('Total',money(order.total),1)}</table><div style="clear:both"></div>
 <h2 style="font-size:15px;margin:44px 0 14px;color:#111;font-weight:normal">Customer information</h2>
 <table width="100%" cellspacing="0" style="font-size:13px;color:#555;line-height:1.6"><tr><td width="50%" valign="top" style="padding:0 10px 22px 0"><p style="${h}"><b>Shipping address</b></p>${esc(name)}<br>${esc(address)}<br>${esc(city)}<br>Pakistan</td>
 <td width="50%" valign="top" style="padding:0 0 22px"><p style="${h}"><b>Contact</b></p>${esc(to)}<br>${esc(phone)}</td></tr>
 <tr><td valign="top" style="padding:0 10px 22px 0"><p style="${h}"><b>Shipping method</b></p>Cash on Delivery (COD)</td><td valign="top" style="padding:0 0 22px"><p style="${h}"><b>Payment method</b></p>Cash on delivery — ${money(order.total)}</td></tr></table>
 <div style="border-top:1px solid #e5e5e5;margin-top:18px;padding-top:20px;font-size:12px;color:#777;line-height:1.6">If you have any questions, reply to this email${contact?` or contact us at <a href="mailto:${esc(contact)}" style="color:#1a73b8">${esc(contact)}</a>`:''}.</div></div></div>`;
 const text=`Thank you for your purchase, ${name}!\nOrder #${no}\n\n${order.items.map(i=>`${i.qty} x ${i.name} - ${money(i.price*i.qty)}`).join('\n')}\n\nTotal (cash on delivery): ${money(order.total)}\n\nShipping address:\n${name}\n${address}\n${city}\nPakistan\n${phone}\n\nWe will contact you shortly to arrange delivery.`;
 const body={from:process.env.EMAIL_FROM||'Al Qamar Citrus <orders@alqamarcitrus.com>',to:[to],subject:`Order #${no} confirmed`,html,text};
 if(process.env.RESEND_REPLY_TO)body.reply_to=process.env.RESEND_REPLY_TO;
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw new Error(await r.text());
}
