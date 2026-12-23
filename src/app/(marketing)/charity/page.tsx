import Link from '@/components/ui/RouteLink';
import {Campaigns} from '../Showcase';
import {campaignPath} from '@/features/demo/data';
export default function Charity(){
 return <main><section className="ck-hero mint"><div><small>AKSI PILIHAN / SIMULASI</small><h1>Air Bersih<br/>untuk Sumba</h1><p>Bantu 120 keluarga mengakses air bersih melalui sumur dan tempat penampungan.</p><div className="ck-actions"><Link href={campaignPath} className="ck-btn yellow">Lihat aksi ↗</Link><Link href={campaignPath+'#transparansi'} className="ck-btn">Cek penggunaan</Link></div></div><div className="ck-photo water ck-hero-photo"><div className="ck-box"><strong>Rp24 juta dari Rp40 juta　60%</strong><progress value={60} max={100}/></div></div></section>
 <div className="ck-band"><span>2 aksi di demo</span><span>2 bidang dukungan</span><span>Laporan per aksi</span></div><Campaigns/>
 <section><h2>Sebelum kamu mendukung</h2><div className="ck-three">{['Apa tujuannya?','Ke mana dananya?','Ada lampirannya?'].map((s,j)=><article key={s} className="ck-box"><h3>{s}</h3>{['Cek sasaran penerima dan rencana kegiatan di halaman aksi.','Bandingkan jumlah terkumpul, dana terpakai, dan sisa dana.','Buka lampiran pada catatan yang menyediakannya.'][j]}</article>)}</div></section></main>
}
