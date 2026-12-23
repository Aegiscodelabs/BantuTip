import Link from '@/components/ui/RouteLink';
import {Showcase} from '../Showcase';
export default function Streamer(){
 return <main><section className="ck-hero lilac"><div><small>STUDIO OBS</small><h1>Bikin siaran<br/>lebih akrab.</h1><p>Sapa pendukung lewat alert, kejar target, dan pilih media yang boleh tayang.</p><div className="ck-actions"><Link className="ck-btn yellow" href="/register">Daftar streamer ↗</Link><a className="ck-btn" href="#widget">Lihat contoh ↓</a></div></div>
 <div className="ck-game"><div className="ck-alert"><i className="ck-friend"/><strong>Orang Baik · Rp100.000<br/>Semangat siarannya!</strong></div><div className="ck-mini-goal">Upgrade mikrofon · 45%<progress value={45} max={100}/></div><b className="ck-mini-time">+30 DETIK</b></div></section>
 <div className="ck-band"><span>11 widget siaran</span><span>Moderasi sebelum tayang</span><span>Satu URL untuk OBS</span></div><Showcase/>
 <section><h2>Pasang di OBS dalam tiga langkah</h2><div className="ck-three">{['Siapkan profil','Atur tampilan','Hubungkan OBS'].map((v,j)=><article key={v} className={'ck-box '+['yellow','mint','lilac'][j]}><h3>0{j+1}　{v}</h3>{['Kirim data payout lalu buat link dan QR dukungan.','Pilih widget, posisikan di kanvas, lalu simpan layout.','Salin URL ke Browser Source. Atur ukuran ke 1920 × 1080.'][j]}</article>)}</div></section></main>
}
