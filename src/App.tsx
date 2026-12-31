import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AudioPlayer } from '@mediagrid/capacitor-native-audio';
import { Directory, Filesystem } from '@capacitor/filesystem';
import OnlineMusic, { type AudiusTrack } from './components/OnlineMusic';
import { Home, Radio, Library, Heart, ListMusic, Search, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Plus, Upload, Music2, Disc3, Headphones, Menu, X, Shuffle, Wifi, LoaderCircle, Languages, Globe2, Captions, ChevronDown } from 'lucide-react';

type Track={id:string;title:string;artist:string;url:string;cover:string;duration?:number;source:'local'|'radio'|'audius';downloadable?:boolean;permalink?:string;genre?:string;country?:string;countrycode?:string;language?:string;tags?:string};
type Station={stationuuid:string;name:string;url_resolved:string;favicon:string;country:string;countrycode:string;language:string;tags:string;};
type Lyrics={trackName:string;artistName:string;albumName?:string;plainLyrics:string|null;syncedLyrics:string|null;instrumental:boolean};
const gradients=['linear-gradient(135deg,#6d28d9,#ec4899)','linear-gradient(135deg,#0f766e,#38bdf8)','linear-gradient(135deg,#b45309,#f472b6)','linear-gradient(135deg,#1d4ed8,#9333ea)'];
const API='https://de1.api.radio-browser.info/json';

export default function App(){
 const audio=useRef<HTMLAudioElement>(null); const fileRef=useRef<HTMLInputElement>(null); const nativeReady=useRef(false); const playingRef=useRef(false); const nativePlatform=Capacitor.isNativePlatform(); const nativeAudioId='vybe-primary';
 const [tracks,setTracks]=useState<Track[]>(()=>{try{return JSON.parse(localStorage.getItem('vybe.tracks')||'[]') as Track[]}catch{return []}}); const [playlists,setPlaylists]=useState<{id:string;name:string;trackIds:string[]}[]>(()=>{try{return JSON.parse(localStorage.getItem('vybe.playlists')||'[]')}catch{return []}}); const [playlistName,setPlaylistName]=useState(''); const [activePlaylist,setActivePlaylist]=useState<string|null>(null); const [queueOpen,setQueueOpen]=useState(false); const [current,setCurrent]=useState<Track|null>(null); const [playing,setPlaying]=useState(false); playingRef.current=playing; const [progress,setProgress]=useState(0); const [duration,setDuration]=useState(0); const [volume,setVolume]=useState(.8); const [muted,setMuted]=useState(false); const [tab,setTab]=useState('Home'); const [query,setQuery]=useState(''); const [stations,setStations]=useState<Station[]>([]); const [loading,setLoading]=useState(false); const [liked,setLiked]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('vybe.liked')||'[]')}catch{return []}}); const [queue,setQueue]=useState<Track[]>([]); const [error,setError]=useState(''); const [mobileMenu,setMobileMenu]=useState(false);
 const [country,setCountry]=useState(''); const [language,setLanguage]=useState(''); const [nativeActive,setNativeActive]=useState(false); const [lyrics,setLyrics]=useState<Lyrics|null>(null); const [lyricsOpen,setLyricsOpen]=useState(false); const [lyricsLoading,setLyricsLoading]=useState(false); const [lyricsError,setLyricsError]=useState(''); const [lyricsLine,setLyricsLine]=useState('');
 useEffect(()=>{try{localStorage.setItem('vybe.liked',JSON.stringify(liked));}catch{}},[liked]);
 useEffect(()=>{try{localStorage.setItem('vybe.playlists',JSON.stringify(playlists));}catch{}},[playlists]);
 useEffect(()=>{try{localStorage.setItem('vybe.tracks',JSON.stringify(tracks.filter(t=>t.source!=='local'||nativePlatform)));}catch{}},[tracks,nativePlatform]);
 function createPlaylist(){const name=playlistName.trim();if(!name)return;setPlaylists(old=>[...old,{id:crypto.randomUUID(),name,trackIds:[]}]);setPlaylistName('');}
 function addToPlaylist(track:Track){if(!playlists.length){setTab('Playlists');return;}const choice=window.prompt('Add to which playlist? Enter its number:\n'+playlists.map((p,i)=>`${i+1}. ${p.name}`).join('\n'));const index=Number(choice)-1;if(Number.isInteger(index)&&index>=0&&index<playlists.length){const id=playlists[index].id;setPlaylists(old=>old.map(p=>p.id===id?{...p,trackIds:p.trackIds.includes(track.id)?p.trackIds:[...p.trackIds,track.id]}:p));}}
 const filtered=useMemo(()=>tracks.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(query.toLowerCase())),[tracks,query]);
 const radioTracks=useMemo(()=>stations.map(s=>({id:s.stationuuid,title:s.name,artist:s.tags||'Live radio',url:s.url_resolved,cover:s.favicon,source:'radio' as const,country:s.country,countrycode:s.countrycode,language:s.language,tags:s.tags})),[stations]);
 useEffect(()=>{const el=audio.current;if(el)el.volume=muted?0:volume;if(nativePlatform&&current&&nativeReady.current)void AudioPlayer.setVolume({audioId:nativeAudioId,volume:muted?0:volume}).catch(()=>{});},[volume,muted,nativePlatform]);
 useEffect(()=>{if(current?.source==='radio')setProgress(0);},[current]);
 async function loadStations(){
  setLoading(true);setError('');
  try{
   const searchKeys=query.trim()?['name','language','country','tag']:['name'];
   const results=await Promise.all(searchKeys.map(async key=>{
    const params=new URLSearchParams({order:'votes',reverse:'true',limit:'35',hidebroken:'true'});
    if(query.trim())params.set(key,query.trim());
    if(country)params.set('country',country);
    if(language)params.set('language',language);
    const response=await fetch(`${API}/stations/search?${params.toString()}`);
    if(!response.ok)throw new Error('Radio directory unavailable');
    return await response.json() as Station[];
   }));
   const unique=new Map<string,Station>();
   results.flat().forEach(station=>{if(station.url_resolved)unique.set(station.stationuuid,station)});
   setStations(Array.from(unique.values()).slice(0,60));
  }catch{setError('Could not reach the free global radio directory. Check your connection and try again.')}
  finally{setLoading(false)}
 }
 useEffect(()=>{loadStations()},[]);
 useEffect(()=>{const id=window.setTimeout(()=>{if(tab==='Discover'||tab==='Home')loadStations()},450);return()=>window.clearTimeout(id)},[query,country,language]);
 function playTrack(t:Track){setCurrent(t);setPlaying(true);setTab(t.source==='radio'?'Discover':tab);}
 useEffect(()=>{
  const el=audio.current;if(!current)return;
  if(nativePlatform){
   let cancelled=false;nativeReady.current=false;
   (async()=>{
    try{
     try{await AudioPlayer.destroy({audioId:nativeAudioId})}catch{}
     await AudioPlayer.create({audioId:nativeAudioId,audioSource:current.url,friendlyTitle:current.title,artistName:current.artist,albumTitle:current.country||'VYBE Music',useForNotification:true,artworkSource:current.cover||undefined,showSeekBackward:true,showSeekForward:true});
     await AudioPlayer.onAudioReady({audioId:nativeAudioId},async()=>{if(cancelled)return;nativeReady.current=true;setNativeActive(true);await AudioPlayer.setVolume({audioId:nativeAudioId,volume:muted?0:volume}).catch(()=>{});if(playingRef.current)await AudioPlayer.play({audioId:nativeAudioId}).catch(()=>{});});
     await AudioPlayer.onAudioEnd({audioId:nativeAudioId},()=>next());
     await AudioPlayer.onPlaybackStatusChange({audioId:nativeAudioId},event=>setPlaying(event.status==='playing'));
     await AudioPlayer.initialize({audioId:nativeAudioId});
    }catch{if(!cancelled){nativeReady.current=false;setNativeActive(false);setPlaying(false);setError('Native background playback could not start. Please reinstall the latest VYBE build and try again.')}}
   })();
   return()=>{cancelled=true;nativeReady.current=false;setNativeActive(false);void AudioPlayer.pause({audioId:nativeAudioId}).catch(()=>{});void AudioPlayer.destroy({audioId:nativeAudioId}).catch(()=>{});};
  }
  if(el){el.src=current.url;if(playing)el.play().catch(()=>{setPlaying(false);setError('Playback was blocked or this stream is unavailable. Tap Play to try again.')});}
 },[current,nativePlatform]);
 useEffect(()=>{const el=audio.current;if(nativePlatform&&current){if(nativeReady.current)void (playing?AudioPlayer.play({audioId:nativeAudioId}):AudioPlayer.pause({audioId:nativeAudioId})).catch(()=>{});return;}if(!el)return;if(playing){el.play().catch(()=>setPlaying(false));}else el.pause();},[playing,current,nativePlatform]);
 async function saveAudiusDownload(track:AudiusTrack,blob:Blob){
  const id=crypto.randomUUID();
  const safeName=track.title.replace(/[^a-zA-Z0-9._-]/g,'_');
  let url=URL.createObjectURL(blob);
  if(nativePlatform){
   const base64=await blobToBase64(blob);
   const saved=await Filesystem.writeFile({path:`music/${id}-${safeName}.mp3`,data:base64,directory:Directory.Data,recursive:true});
   url=saved.uri;
  }else{
   const link=document.createElement('a');link.href=url;link.download=`${safeName}.mp3`;link.click();
  }
  const added:Track={id,title:track.title,artist:track.artist,url,cover:track.cover,source:'audius',downloadable:true,permalink:track.permalink,genre:track.genre};
  setTracks(old=>[added,...old]);
 }
 async function importFiles(list:FileList|null){if(!list)return;const added=await Promise.all(Array.from(list).filter(f=>f.type.startsWith('audio/')).map(async f=>{const id=crypto.randomUUID();let url=URL.createObjectURL(f);if(nativePlatform){const base64=await blobToBase64(f);const saved=await Filesystem.writeFile({path:`music/${id}-${f.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`,data:base64,directory:Directory.Data,recursive:true});url=saved.uri;}return{id,title:f.name.replace(/\\.[^.]+$/,''),artist:'Your device',url,cover:'',source:'local' as const}}));setTracks(old=>[...old,...added]);if(!current&&added[0])playTrack(added[0]);}
 function enqueue(track:Track){setQueue(old=>[...old,track]);setQueueOpen(true);}
 function next(){if(queue.length){const [first,...rest]=queue;setQueue(rest);playTrack(first);return;}const all=[...tracks,...radioTracks];if(!current||!all.length)return;const i=all.findIndex(t=>t.id===current.id);playTrack(all[(i+1+all.length)%all.length]);}
 function previous(){const all=[...tracks,...queue,...radioTracks];if(!current||!all.length)return;const i=all.findIndex(t=>t.id===current.id);playTrack(all[(i-1+all.length)%all.length]);}
 function toggleLike(id:string){setLiked(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);}
 async function findLyrics(track:Track|null=current){
  if(!track)return;setLyricsOpen(true);setLyricsLoading(true);setLyricsError('');setLyrics(null);setLyricsLine('');
  try{
   const params=new URLSearchParams({track_name:track.title,artist_name:track.source==='local'?'':track.artist});
   const r=await fetch(`https://lrclib.net/api/search?${params.toString()}`,{headers:{'Lrclib-Client':'VYBE-Music/0.2 (https://github.com/Manojsgh91/VYBE-Music)'}});
   if(!r.ok)throw new Error('Lyrics service is temporarily unavailable.');
   const found:Lyrics[]=await r.json();const match=found[0];
   if(!match)throw new Error('No lyrics were found for this track.');
   setLyrics(match);
  }catch(e){setLyricsError(e instanceof Error?e.message:'Could not load lyrics.')}
  finally{setLyricsLoading(false)}
 }
 useEffect(()=>{
  if(!lyrics?.syncedLyrics)return;
  const lines=lyrics.syncedLyrics.split('\n').map(line=>{const m=line.match(/^\[(\d{2}):(\d{2}(?:\.\d{1,2})?)\](.*)$/);return m?{time:Number(m[1])*60+Number(m[2]),text:m[3].trim()}:null}).filter((x):x is {time:number;text:string}=>!!x);
  const active=lines.filter(line=>line.time<=progress).at(-1);setLyricsLine(active?.text||'');
 },[progress,lyrics]);
 useEffect(()=>{
  if(!nativePlatform||!nativeActive||!current)return;
  let cancelled=false;
  const timer=window.setInterval(async()=>{try{const [time,total]=await Promise.all([AudioPlayer.getCurrentTime({audioId:nativeAudioId}),AudioPlayer.getDuration({audioId:nativeAudioId})]);if(!cancelled){setProgress(time.currentTime);setDuration(total.duration)}}catch{}},1000);
  return()=>{cancelled=true;window.clearInterval(timer)};
 },[nativePlatform,nativeActive,current]);
 useEffect(()=>{
  if(!('mediaSession' in navigator))return;
  const session=navigator.mediaSession;
  if(current){session.metadata=new MediaMetadata({title:current.title,artist:current.artist,album:current.country||'VYBE Music',artwork:current.cover?[{src:current.cover}]:[]});session.playbackState=playing?'playing':'paused';}
  const handlers:[MediaSessionAction,(details?:any)=>void][]=[['play',()=>setPlaying(true)],['pause',()=>setPlaying(false)],['nexttrack',next],['previoustrack',previous]];
  handlers.forEach(([action,handler])=>{try{session.setActionHandler(action,handler)}catch{}});
  return()=>{handlers.forEach(([action])=>{try{session.setActionHandler(action,null)}catch{}})};
 },[current,playing]);
 const shownStations=radioTracks.filter(t=>!query.trim()||(t.title+' '+t.country+' '+t.language+' '+t.tags).toLowerCase().includes(query.toLowerCase()));
 return <div className="app-shell"><audio ref={audio} onTimeUpdate={e=>setProgress(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(e.currentTarget.duration||0)} onEnded={next}/>
 <aside className={mobileMenu?'sidebar open':'sidebar'}><div className="brand"><div className="brand-mark"><Music2 size={22}/></div><span>VYBE<span className="brand-light">.</span></span><button className="close-menu" onClick={()=>setMobileMenu(false)}><X/></button></div><div className="nav-label">MENU</div>{[[Home,'Home'],[Radio,'Discover'],[Library,'Your Library'],[Heart,'Liked Songs'],[ListMusic,'Playlists']].map(([Icon,label]:any)=><button key={label} className={'nav-item '+(tab===label?'active':'')} onClick={()=>{setTab(label);setMobileMenu(false)}}><Icon size={19}/>{label}</button>)}<div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Headphones/></div><b>Your sound. Your space.</b><p>Bring your music together in one place.</p><button onClick={()=>fileRef.current?.click()}>Add music <Plus size={15}/></button></div><div className="side-foot">VYBE MUSIC <span>•</span> BETA</div></div></aside>
 <main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileMenu(true)}><Menu/></button><div className="search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search stations, countries and languages"/></div><div className="online"><span/> ONLINE</div><button className="add-btn" onClick={()=>fileRef.current?.click()}><Upload size={16}/> <span>Import music</span></button><input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={e=>importFiles(e.target.files)}/></header>
 <section className="content"><div className="greeting"><div><div className="eyebrow">YOUR PERSONAL SOUNDTRACK</div><h1>{tab==='Home'?'Feel every moment.':tab==='Discover'?'Music from around the world.':tab==='Your Library'?'Your music, together.':tab==='Liked Songs'?'All heart. All sound.':'Make it yours.'}</h1><p>Explore stations by country and language, or play your own music.</p></div><div className="hero-art"><div className="orb orb-one"/><div className="orb orb-two"/><Disc3 size={108} strokeWidth={1.1}/></div></div>
 {error&&<div className="error">{error}</div>}
 {(tab==='Home'||tab==='Discover')&&<><div className="section-head"><div><h2>Discover worldwide</h2><p>Live radio directory with country and language labels</p></div><button className="text-btn" onClick={loadStations}>Refresh <Wifi size={15}/></button></div>
 <div className="discovery-filters"><label><Globe2 size={15}/> <input value={country} onChange={e=>setCountry(e.target.value)} placeholder="Country (e.g. India, Japan, Brazil)"/></label><label><Languages size={15}/><input value={language} onChange={e=>setLanguage(e.target.value)} placeholder="Language (e.g. Hindi, Tamil, English)"/></label><button onClick={()=>{setCountry('');setLanguage('');setQuery('')}}>Clear filters</button></div>
 <div className="country-chips">{['India','United Kingdom','United States','Japan','Brazil','France','Nigeria','South Korea'].map(c=><button key={c} className={country.toLowerCase()===c.toLowerCase()?'chosen':''} onClick={()=>setCountry(country===c?'':c)}>{c}</button>)}</div>
 {loading?<div className="loading"><LoaderCircle className="spin"/> Finding stations...</div>:shownStations.length===0?<div className="empty"><Radio/><b>No matching stations found</b><p>Try another country, language or search term.</p></div>:<div className="station-grid">{shownStations.slice(0,24).map((t,i)=><button className="station-card" key={t.id} onClick={()=>playTrack(t)}><div className="station-cover" style={{background:gradients[i%4]}}>{t.cover&&<img src={t.cover} onError={e=>(e.currentTarget.style.display='none')}/>}<span className="play-overlay"><Play fill="currentColor"/></span></div><div className="station-info"><b>{t.title}</b><small>{[t.country,t.language].filter(Boolean).join(' • ')||'Country/language not supplied'}</small></div></button>)}</div>}
 </>}
 {(tab==='Home'||tab==='Discover')&&<OnlineMusic onPlay={t=>playTrack(t)} onDownloaded={saveAudiusDownload}/>}
 {tab==='Playlists'&&<><div className="section-head library-head"><div><h2>Your playlists</h2><p>Saved on this device and available when you reopen VYBE</p></div></div><form className="playlist-create" onSubmit={e=>{e.preventDefault();createPlaylist()}}><input value={playlistName} onChange={e=>setPlaylistName(e.target.value)} placeholder="Name your playlist" maxLength={50}/><button type="submit" disabled={!playlistName.trim()}><Plus size={16}/> Create playlist</button></form>{playlists.length===0?<div className="empty"><ListMusic/><b>No playlists yet</b><p>Create your first playlist, then add tracks from your library.</p></div>:<div className="playlist-grid">{playlists.map(p=><button className={'playlist-card '+(activePlaylist===p.id?'selected':'')} key={p.id} onClick={()=>setActivePlaylist(activePlaylist===p.id?null:p.id)}><ListMusic/><b>{p.name}</b><small>{p.trackIds.length} tracks</small></button>)}</div>}{activePlaylist&&(()=>{const p=playlists.find(x=>x.id===activePlaylist);if(!p)return null;const items=p.trackIds.map(id=>tracks.find(t=>t.id===id)).filter((t):t is Track=>!!t);return <><div className="section-head"><div><h2>{p.name}</h2><p>{items.length} saved tracks</p></div><button className="text-btn" onClick={()=>setPlaylists(old=>old.filter(x=>x.id!==p.id))}>Delete playlist</button></div>{items.map(t=><div className="track-row" key={t.id}><button className="track-play" onClick={()=>playTrack(t)}><Play size={17}/></button><div className="track-meta"><b>{t.title}</b><small>{t.artist}</small></div><button className="like-btn" onClick={()=>setPlaylists(old=>old.map(x=>x.id===p.id?{...x,trackIds:x.trackIds.filter(id=>id!==t.id)}:x))}><X size={16}/></button></div>)}</>})()}</>}
 {(tab==='Home'||tab==='Your Library'||tab==='Playlists')&&<><div className="section-head library-head"><div><h2>Your library</h2><p>Music imported from your device</p></div><button className="text-btn" onClick={()=>fileRef.current?.click()}>Add tracks <Plus size={15}/></button></div>{tracks.length===0?<div className="empty"><div className="empty-icon"><Library size={27}/></div><b>Your library is waiting</b><p>Import MP3, WAV, FLAC and other audio files from your device.</p><button onClick={()=>fileRef.current?.click()}><Upload size={16}/> Choose audio files</button></div>:<div className="track-list">{filtered.map((t,i)=><div className={'track-row '+(current?.id===t.id?'selected':'')} key={t.id}><button className="track-play" onClick={()=>current?.id===t.id?setPlaying(!playing):playTrack(t)}>{current?.id===t.id&&playing?<Pause size={17}/>:<Play size={17}/>}</button><div className="track-thumb" style={{background:gradients[i%4]}}><Music2 size={18}/></div><div className="track-meta"><b>{t.title}</b><small>{t.artist}</small></div><button className="like-btn" onClick={()=>toggleLike(t.id)}><Heart size={17} fill={liked.includes(t.id)?'currentColor':'none'}/></button><button className="like-btn" title="Add to playlist" onClick={()=>addToPlaylist(t)}><ListMusic size={17}/></button><button className="like-btn" title="Add to queue" onClick={()=>enqueue(t)}><Plus size={17}/></button><button className="like-btn" title="Find lyrics" onClick={()=>findLyrics(t)}><Captions size={18}/></button><span className="track-source">{t.source==='audius'?'DOWNLOADED':'ON DEVICE'}</span></div>)}</div>}</>}
 {tab==='Liked Songs'&&<div className="track-list">{tracks.filter(t=>liked.includes(t.id)).map((t,i)=><div className="track-row" key={t.id}><button className="track-play" onClick={()=>playTrack(t)}><Play size={17}/></button><div className="track-meta"><b>{t.title}</b><small>{t.artist}</small></div></div>)}{liked.length===0&&<div className="empty"><Heart size={30}/><b>No liked songs yet</b><p>Tap the heart beside a track to save it here.</p></div>}</div>}
 <div className="source-note"><Wifi size={15}/> Worldwide stations are listed by Radio Browser. These are live broadcasts, not a complete on-demand catalogue of commercial songs. Language and country are shown when supplied by each station.</div></section></main>
 <footer className="player"><div className="now-playing"><div className="now-art" style={{background:gradients[0]}}>{current?.cover?<img src={current.cover}/>:<Music2/>}</div><div className="now-meta"><b>{current?.title||'Nothing playing yet'}</b><small>{current?.artist||'Choose a station or import music'}</small></div>{current&&<><button className={'like-btn '+(liked.includes(current.id)?'liked':'')} onClick={()=>toggleLike(current.id)}><Heart size={18} fill={liked.includes(current.id)?'currentColor':'none'}/></button><button className="like-btn" title="Lyrics" onClick={()=>findLyrics(current)}><Captions size={19}/></button><button className="like-btn" title="Open queue" onClick={()=>setQueueOpen(true)}><ListMusic size={19}/></button></>}</div><div className="controls"><div className="control-buttons"><button onClick={previous} aria-label="Previous"><SkipBack/></button><button className="main-play" onClick={()=>current?setPlaying(!playing):radioTracks[0]&&playTrack(radioTracks[0])}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button><button onClick={next} aria-label="Next"><SkipForward/></button></div><div className="timeline"><span>{formatTime(progress)}</span><input type="range" min="0" max={duration||100} value={Math.min(progress,duration||100)} onChange={e=>{if(audio.current&&current?.source==='local')audio.current.currentTime=Number(e.target.value)}}/><span>{current?.source==='radio'?'LIVE':formatTime(duration)}</span></div></div><div className="volume"><button onClick={()=>setMuted(!muted)}>{muted||volume===0?<VolumeX/>:<Volume2/>}</button><input type="range" min="0" max="1" step=".01" value={muted?0:volume} onChange={e=>{setVolume(Number(e.target.value));setMuted(false)}}/></div></footer>
 {queueOpen&&<div className="lyrics-backdrop" onClick={()=>setQueueOpen(false)}><section className="queue-panel" onClick={e=>e.stopPropagation()}><header><div><span className="eyebrow">UP NEXT</span><h2>Playback queue</h2><p>{queue.length} {queue.length===1?'track':'tracks'} waiting</p></div><button onClick={()=>setQueueOpen(false)}><X/></button></header><div className="queue-actions"><button onClick={()=>setQueue([])} disabled={!queue.length}>Clear queue</button></div>{queue.length?queue.map((t,i)=><div className="queue-row" key={`${t.id}-${i}`}><button className="track-play" onClick={()=>{setQueue(old=>old.filter((_,n)=>n!==i));playTrack(t);setQueueOpen(false)}}><Play size={16}/></button><div className="track-meta"><b>{t.title}</b><small>{t.artist}</small></div><button className="like-btn" title="Remove from queue" onClick={()=>setQueue(old=>old.filter((_,n)=>n!==i))}><X size={16}/></button></div>):<div className="empty"><ListMusic/><b>Your queue is empty</b><p>Use the plus button beside a library track to add it here.</p></div>}</section></div>}{lyricsOpen&&<div className="lyrics-backdrop" onClick={()=>setLyricsOpen(false)}><section className="lyrics-panel" onClick={e=>e.stopPropagation()}><header><div><span className="eyebrow">VYBE LYRICS</span><h2>{current?.title||'Lyrics'}</h2><p>{current?.artist}</p></div><button onClick={()=>setLyricsOpen(false)}><X/></button></header>{lyricsLoading?<div className="loading"><LoaderCircle className="spin"/> Searching lyrics...</div>:lyricsError?<div className="empty"><Captions/><b>Lyrics unavailable</b><p>{lyricsError}</p></div>:lyrics&&<><div className="lyrics-tools">{lyrics.albumName||'Lyrics provided by LRCLIB'} {lyrics.syncedLyrics?' • Timed lyrics available':' • Plain lyrics'}</div>{lyrics.syncedLyrics?<div className="lyrics-text synced"><p className="active-line">{lyricsLine||'Lyrics will follow playback when timestamps are available.'}</p>{lyrics.syncedLyrics.split('\n').map((line,i)=><p key={i}>{line.replace(/^\[[^\]]+\]/,'').trim()}</p>)}</div>:<div className="lyrics-text">{lyrics.plainLyrics||'This track is marked as instrumental.'}</div>}</>}</section></div>}
 </div>
}
async function blobToBase64(file:Blob):Promise<string>{const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Could not read the selected audio file.'));reader.readAsDataURL(file)});return dataUrl.split(',')[1]||''}
function formatTime(n:number){if(!Number.isFinite(n))return '0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
