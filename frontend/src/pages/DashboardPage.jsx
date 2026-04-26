import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

function formatDate(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function Avatar({ name, color, size = 8 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
  return (
    <div
      className={`w-${size} h-${size} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 border-2 border-space-950 shadow-[0_0_10px_rgba(255,255,255,0.2)]`}
      style={{ backgroundColor: color || '#8e7e6a' }}
      title={name}
    >
      {initials}
    </div>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchDocuments = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/documents');
      setDocuments(data.documents);
    } catch {
      showToast('Sys error: Failed to load nodes', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const createDocument = async () => {
    setCreating(true);
    try {
      const { data } = await axios.post('/api/documents', { title: 'Untitled Node' });
      navigate(`/document/${data.document._id}`);
    } catch {
      showToast('Sys error: Failed to initialize node', 'error');
      setCreating(false);
    }
  };

  const deleteDocument = async (id) => {
    try {
      await axios.delete(`/api/documents/${id}`);
      setDocuments(prev => prev.filter(d => d._id !== id));
      setDeleteId(null);
      showToast('Node purged successfully');
    } catch (err) {
      showToast(err.response?.data?.message || 'Purge failed', 'error');
      setDeleteId(null);
    }
  };

  const filtered = documents.filter(d =>
    d.title.toLowerCase().includes(search.toLowerCase())
  );

  const myDocs = filtered.filter(d => (d.owner?._id?.toString() || d.owner?.toString()) === user?._id?.toString());
  const sharedDocs = filtered.filter(d => (d.owner?._id?.toString() || d.owner?.toString()) !== user?._id?.toString());

  return (
    <div className="min-h-screen bg-space-950 text-white relative overflow-hidden flex flex-col">
      {/* Background Decor */}
      <div className="absolute top-[-20%] left-[10%] w-[800px] h-[800px] bg-neon-cyan/5 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[10%] w-[600px] h-[600px] bg-neon-purple/10 blur-[150px] rounded-full pointer-events-none" />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-4 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.5)] text-sm font-medium animate-slide-up backdrop-blur-md border
          ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'glass-card text-neon-cyan border-neon-cyan/30'}`}>
          <div className="flex items-center gap-3">
            {toast.type === 'error' ? '⚠️' : '⚡'}
            {toast.message}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="glass-card border-b border-white/5 sticky top-0 z-40 backdrop-blur-xl bg-space-950/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4 group cursor-pointer" onClick={() => navigate('/dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 flex items-center justify-center border border-white/10 group-hover:border-neon-cyan/50 transition-colors">
              <span className="font-display font-bold italic text-white">C</span>
            </div>
            <span className="font-display text-2xl text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple font-bold italic tracking-tight hidden sm:block">CollabDocs</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 px-2 py-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer border border-transparent hover:border-white/10">
              <Avatar name={user?.name} color={user?.color} size={9} />
              <div className="hidden sm:block text-left mr-2">
                <div className="text-white font-medium text-sm leading-tight">{user?.name}</div>
                <div className="text-white/40 text-xs font-mono uppercase tracking-widest">{user?.email?.split('@')[0]}</div>
              </div>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <button
              onClick={logout}
              className="text-white/50 hover:text-neon-pink text-sm font-medium transition-colors flex items-center gap-2 group"
            >
              Disconnect
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 flex-1 w-full relative z-10">
        {/* Hero Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 animate-fade-in">
          <div>
            <div className="text-neon-cyan/70 font-mono text-xs uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse" /> Keep alive signal active
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-white font-light tracking-tight">
              Welcome to the Grid,<br />
              <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">{user?.name}</span>
            </h1>
          </div>
          <button
            onClick={createDocument}
            disabled={creating}
            className="btn-neon px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            {creating ? (
              <><span className="w-5 h-5 border-2 border-white/80 border-t-transparent rounded-full animate-spin" /> initializing…</>
            ) : (
              <><span className="text-xl leading-none group-hover:rotate-90 transition-transform duration-300">＋</span> Initialize Node</>
            )}
          </button>
        </div>

        {/* Search */}
        <div className="mb-12 relative max-w-xl animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neon-cyan/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search nodes in grid..."
            className="w-full pl-12 pr-4 py-4 glass-input rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-neon-cyan transition-all font-mono text-sm"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 glass-card rounded-2xl animate-pulse bg-white/5 border border-white/5" />
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-32 rounded-3xl glass-card border border-white/5 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-neon-cyan/5 opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />
            <div className="relative z-10">
              <div className="w-24 h-24 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(0,240,255,0.1)]">
                <svg className="w-10 h-10 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h2 className="text-2xl font-display text-white mb-2">Sector Empty</h2>
              <p className="text-white/40 text-sm font-mono uppercase tracking-widest mb-8">No nodes detected in this quadrant</p>
              <button
                onClick={createDocument}
                className="btn-neon px-8 py-3 rounded-xl font-bold flex items-center gap-2 mx-auto"
              >
                Launch First Node
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-16 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            {myDocs.length > 0 && (
              <section>
                <div className="flex items-center gap-4 mb-6">
                  <h2 className="text-xs font-bold text-neon-cyan uppercase tracking-widest font-mono">My Grid</h2>
                  <div className="h-px bg-gradient-to-r from-neon-cyan/50 to-transparent flex-1" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myDocs.map(doc => (
                    <DocCard key={doc._id} doc={doc} user={user} onOpen={() => navigate(`/document/${doc._id}`)} onDelete={() => setDeleteId(doc._id)} isOwner />
                  ))}
                </div>
              </section>
            )}
            {sharedDocs.length > 0 && (
              <section>
                <div className="flex items-center gap-4 mb-6">
                  <h2 className="text-xs font-bold text-neon-purple uppercase tracking-widest font-mono">Shared Cluster</h2>
                  <div className="h-px bg-gradient-to-r from-neon-purple/50 to-transparent flex-1" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sharedDocs.map(doc => (
                    <DocCard key={doc._id} doc={doc} user={user} onOpen={() => navigate(`/document/${doc._id}`)} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Delete confirm modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-space-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setDeleteId(null)}>
          <div className="glass-card border border-red-500/30 rounded-2xl p-8 max-w-sm w-full animate-slide-up relative overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500" />
            <h3 className="font-display text-2xl text-white mb-2 font-bold">Purge Node?</h3>
            <p className="text-white/60 text-sm mb-8 font-light">This action is irreversible. The node and all its historical iterations will be permanently erased from the grid.</p>
            <div className="flex gap-4">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-3 glass-input rounded-xl hover:bg-white/10 transition-colors text-sm font-bold text-white uppercase tracking-wider">
                Abort
              </button>
              <button onClick={() => deleteDocument(deleteId)} className="flex-1 py-3 bg-red-500/20 border border-red-500/50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all text-sm font-bold shadow-[0_0_15px_rgba(255,0,0,0.3)] uppercase tracking-wider">
                Exterminate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DocCard({ doc, user, onOpen, onDelete, isOwner }) {
  const collab = doc.collaborators || [];
  const role = !isOwner
    ? collab.find(c => c.user?._id === user?._id)?.role
    : 'owner';

  return (
    <div 
      className="group glass-card rounded-2xl p-6 border border-white/5 hover:border-neon-cyan/50 hover:shadow-[0_0_30px_rgba(0,240,255,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col h-[180px]" 
      onClick={onOpen}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-full opacity-50 group-hover:from-neon-cyan/10 transition-colors" />
      
      <div className="flex items-start justify-between mb-auto relative z-10">
        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-neon-cyan/10 group-hover:border-neon-cyan/30 transition-colors">
          <svg className="w-5 h-5 text-white/50 group-hover:text-neon-cyan transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        
        {isOwner && onDelete && (
          <button
            onClick={e => { e.stopPropagation(); onDelete(); }}
            className="opacity-0 group-hover:opacity-100 p-2 text-white/30 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
            title="Purge Node"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      <div className="relative z-10 mt-4">
        <h3 className="font-display text-xl text-white font-medium leading-tight mb-3 line-clamp-1 group-hover:text-neon-cyan transition-colors">{doc.title || 'Untitled Node'}</h3>

        <div className="flex items-center justify-between">
          <div className="flex items-center -space-x-2">
            <div className="relative z-[3]" title={doc.owner?.name}>
              <Avatar name={doc.owner?.name} color={doc.owner?.color} size={6} />
            </div>
            {collab.slice(0, 2).map((c, i) => (
              <div key={c.user?._id} className="relative" style={{ zIndex: 2 - i }} title={c.user?.name}>
                <Avatar name={c.user?.name} color={c.user?.color} size={6} />
              </div>
            ))}
            {collab.length > 2 && (
              <div className="w-6 h-6 rounded-full glass-card border-2 border-space-950 flex items-center justify-center text-white/60 text-[10px] uppercase font-bold relative z-[0]">
                +{collab.length - 2}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {role && role !== 'owner' && (
              <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-white/5 border border-white/10 text-white/50 rounded-md font-mono">
                {role}
              </span>
            )}
            <span className="text-xs text-white/40 font-mono tracking-wide">{formatDate(doc.updatedAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
