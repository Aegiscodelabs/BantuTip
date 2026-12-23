// Only canonical public IDs reach the player, never donor-provided HTML or query parameters.
export function clip(raw:string, play=false){
 try {
  const url=new URL(raw);
  if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  const host=url.hostname.replace(/^(www|m)\./,'');
  const parts=url.pathname.split('/').filter(Boolean);
  if(host==='soundcloud.com'&&parts.length===2&&parts.every(x=>/^[a-z0-9_-]+$/i.test(x))){
   const canonical='https://soundcloud.com/'+parts.join('/');
   return {canonical,name:'SoundCloud',src:'https://w.soundcloud.com/player/?url='+encodeURIComponent(canonical)+'&auto_play='+play};
  }
  const id=host==='youtu.be'?parts[0]:host==='youtube.com'?(parts[0]==='watch'?url.searchParams.get('v'):['live','shorts','embed'].includes(parts[0])?parts[1]:null):null;
  if(id&&/^[a-zA-Z0-9_-]{11}$/.test(id))return {canonical:'https://youtu.be/'+id,name:'YouTube',src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay='+Number(play)};
  return null;
 }catch{return null}
}
