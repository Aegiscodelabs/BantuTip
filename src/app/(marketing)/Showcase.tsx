'use client';
import {useState} from 'react';
import Link from '@/components/ui/RouteLink';
import {playAlertChime} from '@/features/overlay-builder/audio';
import {campaigns,rupiah} from '@/features/demo/data';
export function Showcase(){
 const [i,set]=useState(0),[key,replay]=useState(0);
 const names=['Alert','Target','Media Share','Subathon'];
 return <section id="widget"><h2>Pilih widget untuk dicoba</h2><div className="ck-actions">{names.map((n,j)=><button key={n} onClick={()=>set(j)} aria-pressed={i===j}>{n}</button>)}</div>
 <div className="ck-pair"><div className="ck-photo"><div key={key+'-'+i} className="ck-alert yellow"><i className="ck-friend"/><div>{['Orang Baik · Rp100.000','Target mikrofon • 45%','Sore di Surabaya • Audio','01:24:36　+30s'][i]}{i===1&&<progress value={45} max={100}/>}</div></div></div><div><h3>{names[i]}</h3><p>{['Nama anonim tampil sebagai Orang Baik.','Pantau kemajuan bersama penonton.','Tinjau kiriman sebelum ditayangkan.','Tambah waktu siaran dari dukungan.'][i]}</p><div className="ck-actions"><button className="yellow" onClick={()=>{replay(key+1);if(!i)playAlertChime()}}>Uji tampilan</button><Link href="/app/streamer/obs" className="ck-btn">Buka Studio</Link></div></div></div></section>
}
export function Campaigns(){
 const [filter,set]=useState(0);
 return <section><h2>Pilih aksi yang kamu pedulikan</h2><div className="ck-actions">{['Semua','Air bersih','Pendidikan'].map((s,i)=><button key={s} onClick={()=>set(i)} aria-pressed={i===filter}>{s}</button>)}</div><div className="ck-pair">{Object.entries(campaigns).map(([slug,c],j)=>filter&&filter!==j+1?null:<article key={slug} className={'ck-box '+(j?'yellow':'mint')}><div className={'ck-photo '+(j?'school':'water')}/><h3>{c.name}</h3>{c.foundation} • {c.impact}<progress value={c.total} max={c.target}/>{rupiah(c.total)} dari {rupiah(c.target)}<Link className="ck-btn" href={'/charity/'+slug}>Buka detail ↗</Link></article>)}</div></section>
}
