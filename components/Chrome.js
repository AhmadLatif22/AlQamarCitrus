'use client';
import {usePathname} from 'next/navigation';
export default function Chrome({children,top,bottom}){
 const p=usePathname()||'';
 if(p.startsWith('/admin'))return <main>{children}</main>;
 return <>{top}<main>{children}</main>{bottom}</>;
}
