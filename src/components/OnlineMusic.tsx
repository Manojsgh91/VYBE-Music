import { useEffect, useState } from 'react';
import { Download, ExternalLink, LoaderCircle, Music2, Play, Search, TrendingUp, Sparkles } from 'lucide-react';

const API = 'https://discoveryprovider.audius.co/v1';
const APP_NAME = 'VYBE-Music';

export type AudiusTrack = {
  id: string;
  title: string;
  artist: string;
  url: string;
  cover: string;
  duration?: number;
  source: 'audius';
  downloadable: boolean;
  permalink: string;
  genre?: string;
};

type Props = {
  onPlay: (track: AudiusTrack) => void;
  onDownloaded: (track: AudiusTrack, blob: Blob) => Promise<void>;
};

type ApiTrack = {
  id: string;
  title?: string;
  duration?: number;
  genre?: string;
  permalink?: string;
  downloadable?: boolean;
  artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string } | null;
  user?: { name?: string };
};

function mapTrack(item: ApiTrack): AudiusTrack {
  return {
    id: String(item.id),
    title: item.title || 'Untitled track',
    artist: item.user?.name || 'Audius artist',
    url: `${API}/tracks/${encodeURIComponent(String(item.id))}/stream?app_name=${APP_NAME}`,
    cover: item.artwork?.['480x480'] || item.artwork?.['150x150'] || '',
    duration: item.duration,
    source: 'audius',
    downloadable: item.downloadable === true,
    permalink: item.permalink || `https://audius.co/`,
    genre: item.genre || ''
  };
}

async function requestTracks(path: string): Promise<AudiusTrack[]> {
  const response = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Audius returned ${response.status}`);
  const payload = await response.json();
  const items: ApiTrack[] = Array.isArray(payload.data) ? payload.data : [];
  return items.map(mapTrack).filter(track => track.id);
}

export default function OnlineMusic({ onPlay, onDownloaded }: Props) {
  const [term, setTerm] = useState('');
  const [tracks, setTracks] = useState<AudiusTrack[]>([]);
  const [latest, setLatest] = useState<AudiusTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [latestLoading, setLatestLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadId, setDownloadId] = useState('');
  const [message, setMessage] = useState('');

  async function search(value = term) {
    if (!value.trim()) { setTracks([]); return; }
    setLoading(true); setError(''); setMessage('');
    try {
      const results = await requestTracks(`/tracks/search?query=${encodeURIComponent(value.trim())}&limit=30`);
      setTracks(results);
      if (!results.length) setMessage('No matching Audius tracks were found. Try another artist or title.');
    } catch {
      setError('Audius search is temporarily unavailable. Check your connection and try again.');
    } finally { setLoading(false); }
  }

  async function loadLatest() {
    setLatestLoading(true);
    try {
      const results = await requestTracks('/tracks/latest?limit=18');
      setLatest(results);
    } catch {
      setError('Could not load new releases from Audius right now.');
    } finally { setLatestLoading(false); }
  }

  useEffect(() => { void loadLatest(); }, []);

  async function download(track: AudiusTrack) {
    if (!track.downloadable) return;
    setDownloadId(track.id); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/tracks/${encodeURIComponent(track.id)}/download?app_name=${APP_NAME}`);
      if (!response.ok) throw new Error('This track could not be downloaded.');
      const blob = await response.blob();
      if (!blob.size) throw new Error('The provider returned an empty audio file.');
      await onDownloaded(track, blob);
      setMessage(`Saved “${track.title}” to your VYBE library.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Download failed. Please try again.');
    } finally { setDownloadId(''); }
  }

  const visible = tracks.length ? tracks : latest;
  return <section className="online-music">
    <div className="section-head"><div><h2><Sparkles size={18}/> Find songs online</h2><p>Search independent music and new releases from Audius.</p></div><button className="text-btn" onClick={loadLatest}><TrendingUp size={15}/> Refresh new music</button></div>
    <form className="online-search" onSubmit={e => { e.preventDefault(); void search(); }}>
      <Search size={17}/><input value={term} onChange={e => setTerm(e.target.value)} placeholder="Search songs, artists or genres"/><button type="submit" disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : 'Search'}</button>
    </form>
    {error && <div className="error">{error}</div>}
    {message && <div className="download-message">{message}</div>}
    <div className="online-subhead"><h3>{tracks.length ? 'Search results' : 'Latest releases'}</h3><span>{tracks.length ? `${tracks.length} results` : 'From Audius'}</span></div>
    {loading || (!tracks.length && latestLoading) ? <div className="loading"><LoaderCircle className="spin"/> Finding music...</div> :
      visible.length ? <div className="online-track-grid">{visible.map((track, index) => <article className="online-track" key={track.id}>
        <div className="online-cover">{track.cover ? <img src={track.cover} alt="" loading="lazy"/> : <Music2/>}<button className="online-play" onClick={() => onPlay(track)} aria-label={`Play ${track.title}`}><Play fill="currentColor" size={17}/></button></div>
        <div className="online-track-info"><b title={track.title}>{track.title}</b><small title={track.artist}>{track.artist}</small><small>{track.genre || 'Independent music'}{track.duration ? ` • ${Math.floor(track.duration / 60)}:${String(track.duration % 60).padStart(2, '0')}` : ''}</small></div>
        <div className="online-track-actions">{track.downloadable ? <button onClick={() => void download(track)} disabled={downloadId === track.id} title="Download permitted by artist"><Download size={16}/>{downloadId === track.id ? 'Saving…' : 'Download'}</button> : <span title="Artist has not enabled downloads">Stream only</span>}<a href={track.permalink} target="_blank" rel="noreferrer" title="Open artist track page"><ExternalLink size={14}/></a></div>
      </article>)}</div> : <div className="empty"><Music2/><b>No music loaded</b><p>Search for an artist or song, or refresh the latest releases.</p></div>}
    <p className="online-attribution">Music discovery and playback powered by <a href="https://audius.co" target="_blank" rel="noreferrer">Audius</a>. Downloads appear only when the artist has enabled downloads. Track rights and availability are controlled by the artist and provider.</p>
  </section>;
}
