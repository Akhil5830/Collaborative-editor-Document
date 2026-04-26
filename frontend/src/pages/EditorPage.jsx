import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import ShareModal from '../components/ShareModal';
import VersionHistoryModal from '../components/VersionHistoryModal';

const AUTO_SAVE_INTERVAL = 5000;

let socket = null;

function Avatar({ name, color, size = 7 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
  return (
    <div
      className={`w-${size} h-${size} rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 border-2 border-space-950 shadow-[0_0_10px_rgba(255,255,255,0.2)]`}
      style={{ backgroundColor: color || '#8e7e6a' }}
      title={name}
    >
      {initials}
    </div>
  );
}

function formatSaveTime(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function EditorPage() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [document, setDocument] = useState(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [saveStatus, setSaveStatus] = useState('saved');
  const [lastSaved, setLastSaved] = useState(null);
  const [showShare, setShowShare] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [toast, setToast] = useState(null);
  const [wordCount, setWordCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState({});
  const [canEdit, setCanEdit] = useState(false);

  const textareaRef = useRef(null);
  const autoSaveRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const contentRef = useRef('');
  const titleRef = useRef('');
  const isRemoteChange = useRef(false);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    if (!token) return;

    if (!socket || !socket.connected) {
      socket = io('/', {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
      });
    }

    socket.on('connect', () => {
      socket.emit('join-document', { documentId: id });
    });

    if (socket.connected) {
      socket.emit('join-document', { documentId: id });
    }

    socket.on('document-loaded', ({ content: c, title: t }) => {
      isRemoteChange.current = true;
      setContent(c);
      setTitle(t);
      contentRef.current = c;
      titleRef.current = t;
      setWordCount(c.trim() ? c.trim().split(/\s+/).length : 0);
      setTimeout(() => { isRemoteChange.current = false; }, 50);
    });

    socket.on('document-updated', ({ content: c, userId }) => {
      if (userId === user?._id?.toString()) return;
      isRemoteChange.current = true;
      setContent(c);
      contentRef.current = c;
      setWordCount(c.trim() ? c.trim().split(/\s+/).length : 0);
      setSaveStatus('unsaved');
      setTimeout(() => { isRemoteChange.current = false; }, 50);
    });

    socket.on('user-typing', ({ userId, name, isTyping }) => {
      setTypingUsers(prev => {
        const next = { ...prev };
        if (isTyping) next[userId] = name;
        else delete next[userId];
        return next;
      });
    });

    socket.on('title-updated', ({ title: t, userId }) => {
      if (userId === user?._id?.toString()) return;
      setTitle(t);
      titleRef.current = t;
    });

    socket.on('active-users', (users) => {
      setActiveUsers(users);
    });

    socket.on('user-left', ({ name }) => {
      showToast(`${name} disconnected`, 'info');
    });

    socket.on('save-confirmed', ({ savedAt }) => {
      setSaveStatus('saved');
      setLastSaved(savedAt);
    });

    socket.on('save-error', () => {
      setSaveStatus('unsaved');
    });

    socket.on('error', ({ message }) => {
      setError(message);
      setLoading(false);
    });

    socket.on('cursor-updated', ({ userId, name, color, cursor }) => {
      // Logic handled via state later if we were doing true cursor overlays
      // For now, at least show who is active.
    });

    socket.on('typing', ({ userId, name }) => {
      // Could show a "X is typing" notification
    });

    return () => {
      socket.emit('leave-document', { documentId: id });
      socket.off('document-loaded');
      socket.off('document-updated');
      socket.off('title-updated');
      socket.off('active-users');
      socket.off('user-left');
      socket.off('save-confirmed');
      socket.off('save-error');
      socket.off('error');
      socket.off('connect');
      socket.off('cursor-updated');
      socket.off('typing');
    };
  }, [id, token, user, showToast]);

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const { data } = await axios.get(`/api/documents/${id}`);
        setDocument(data.document);
        const ownerId = data.document.owner._id?.toString() || data.document.owner;
        const currentUserId = user?._id?.toString();
        const editable = ownerId === currentUserId ||
          data.document.collaborators?.some(c => (c.user._id?.toString() || c.user?.toString()) === currentUserId && c.role === 'editor');
        setCanEdit(!!editable);
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load document');
        setLoading(false);
      }
    };
    fetchDoc();
  }, [id, user]);

  useEffect(() => {
    if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    autoSaveRef.current = setInterval(() => {
      if (saveStatus === 'unsaved' && socket?.connected) {
        setSaveStatus('saving');
        socket.emit('auto-save', {
          documentId: id,
          content: contentRef.current,
          title: titleRef.current,
        });
      }
    }, AUTO_SAVE_INTERVAL);
    return () => clearInterval(autoSaveRef.current);
  }, [id, saveStatus]);

  const handleContentChange = useCallback((e) => {
    if (!canEdit) return;
    const newContent = e.target.value;
    setContent(newContent);
    contentRef.current = newContent;
    setWordCount(newContent.trim() ? newContent.trim().split(/\s+/).length : 0);
    setSaveStatus('unsaved');
    if (socket?.connected) {
      socket.emit('document-change', { documentId: id, content: newContent });
      
      // Emit typing
      socket.emit('typing', { documentId: id, isTyping: true });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', { documentId: id, isTyping: false });
      }, 2000);
    }
  }, [id, canEdit]);

  const handleCursorMove = useCallback(() => {
    if (!socket?.connected || !textareaRef.current) return;
    const { selectionStart, selectionEnd } = textareaRef.current;
    socket.emit('cursor-move', { 
      documentId: id, 
      cursor: { start: selectionStart, end: selectionEnd } 
    });
  }, [id]);

  const handleTitleChange = useCallback((e) => {
    if (!canEdit) return;
    const newTitle = e.target.value;
    setTitle(newTitle);
    titleRef.current = newTitle;
    setSaveStatus('unsaved');
    if (socket?.connected) {
      socket.emit('title-change', { documentId: id, title: newTitle });
    }
  }, [id, canEdit]);

  const handleManualSave = useCallback(() => {
    if (!canEdit || !socket?.connected) return;
    setSaveStatus('saving');
    socket.emit('auto-save', {
      documentId: id,
      content: contentRef.current,
      title: titleRef.current,
    });
  }, [id, canEdit]);

  const handleSaveVersion = useCallback(() => {
    if (!canEdit || !socket?.connected) return;
    const label = `Snapshot — ${new Date().toLocaleString()}`;
    socket.emit('save-version', { documentId: id, label });
    showToast('Snapshot archived');
  }, [id, canEdit, showToast]);

  const handleRestoreVersion = useCallback(async (versionIndex) => {
    try {
      const { data } = await axios.post(`/api/documents/${id}/versions/${versionIndex}/restore`);
      const restored = data.document.content;
      isRemoteChange.current = true;
      setContent(restored);
      contentRef.current = restored;
      setWordCount(restored.trim() ? restored.trim().split(/\s+/).length : 0);
      setSaveStatus('saved');
      if (socket?.connected) {
        socket.emit('document-change', { documentId: id, content: restored });
      }
      setTimeout(() => { isRemoteChange.current = false; }, 50);
      setShowVersions(false);
      showToast('Node iteration restored');
    } catch {
      showToast('Restoration failed', 'error');
    }
  }, [id, showToast]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleManualSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleManualSave]);

  if (loading) return (
    <div className="min-h-screen bg-space-950 flex items-center justify-center">
      <div className="text-center">
        <div className="font-display text-3xl text-neon-cyan font-bold mb-4 tracking-widest animate-pulse">CONNECTING...</div>
        <div className="w-8 h-8 border-2 border-neon-cyan/80 border-t-transparent rounded-full animate-spin mx-auto shadow-[0_0_15px_rgba(0,240,255,0.5)]" />
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-space-950 flex items-center justify-center">
      <div className="text-center glass-card p-12 rounded-2xl border border-red-500/20 max-w-md w-full relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-transparent" />
        <div className="font-display text-4xl text-white mb-2 font-bold tracking-tight">Access Denied</div>
        <p className="text-red-400/80 mb-8 font-mono text-sm uppercase tracking-wider">{error}</p>
        <button onClick={() => navigate('/dashboard')} className="btn-neon w-full py-3 rounded-xl font-bold border-red-500/50 hover:border-red-500 bg-red-500/10">
          Return to Grid
        </button>
      </div>
    </div>
  );

  const SaveIndicator = () => {
    if (saveStatus === 'saving') return (
      <span className="flex items-center gap-2 text-neon-cyan text-[10px] uppercase font-mono tracking-widest">
        <span className="w-3 h-3 border border-neon-cyan border-t-transparent rounded-full animate-spin" />
        Syncing
      </span>
    );
    if (saveStatus === 'unsaved') return (
      <span className="text-amber-500 text-[10px] uppercase font-mono tracking-widest flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Pending
      </span>
    );
    return (
      <span className="text-white/40 text-[10px] uppercase font-mono tracking-widest">
        Sync complete {lastSaved ? `[${formatSaveTime(lastSaved)}]` : ''}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-space-950 text-white flex flex-col relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] bg-neon-cyan/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-neon-purple/5 blur-[150px] rounded-full pointer-events-none" />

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

      {/* Top Toolbar */}
      <header className="glass-card border-b border-white/5 sticky top-0 z-40 backdrop-blur-xl bg-space-950/80">
        <div className="flex items-center justify-between px-6 py-4 gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <button
              onClick={() => navigate('/dashboard')}
              className="text-white/50 hover:text-neon-cyan transition-colors flex-shrink-0 p-2 glass-card rounded-lg hover:border-neon-cyan/50"
              title="Return to Grid"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div className="w-px h-6 bg-white/10 flex-shrink-0 mx-2" />
            <input
              value={title}
              onChange={handleTitleChange}
              disabled={!canEdit}
              className="font-display text-2xl font-semibold text-white bg-transparent border border-transparent hover:border-white/10 hover:bg-white/5 focus:border-neon-cyan/50 focus:bg-space-950 outline-none min-w-0 w-full max-w-xl truncate disabled:cursor-default rounded-lg px-3 py-1.5 transition-all"
              placeholder="Untitled Node"
              maxLength={200}
            />
          </div>

          <div className="flex items-center gap-4 flex-shrink-0">
            <div className="hidden md:flex items-center px-4 py-1.5 glass-card rounded-full border-white/5">
              <SaveIndicator />
            </div>

            {canEdit && (
              <button
                onClick={handleSaveVersion}
                className="hidden sm:flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/70 hover:text-neon-cyan transition-colors px-3 py-2 rounded-lg hover:bg-neon-cyan/10 border border-transparent hover:border-neon-cyan/30"
                title="Archive current state"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Snapshot
              </button>
            )}

            <button
              onClick={() => setShowVersions(true)}
              className="hidden sm:flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/70 hover:text-neon-purple transition-colors px-3 py-2 rounded-lg hover:bg-neon-purple/10 border border-transparent hover:border-neon-purple/30"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Archives
            </button>

            {/* Active Users */}
            <div className="flex items-center -space-x-2 ml-2">
              {activeUsers.slice(0, 5).map((u, i) => (
                <div key={i} style={{ zIndex: 10 - i }} className="hover:-translate-y-1 transition-transform">
                  <Avatar name={u.name} color={u.color} size={8} />
                </div>
              ))}
              {activeUsers.length > 5 && (
                <div className="w-8 h-8 rounded-full glass-card border-2 border-space-950 flex items-center justify-center text-[10px] text-white/70 font-bold" style={{ zIndex: 5 }}>
                  +{activeUsers.length - 5}
                </div>
              )}
            </div>

            {document?.owner?._id === user?._id && (
              <button
                onClick={() => setShowShare(true)}
                className="btn-neon flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl ml-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Share
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Editor Area */}
      <div className="flex-1 overflow-y-auto relative z-10 custom-scroll">
        <div className="max-w-4xl mx-auto px-6 sm:px-12 py-12 md:py-20 lg:py-24">
          {!canEdit && (
            <div className="mb-10 flex items-center gap-3 text-sm text-neon-pink bg-neon-pink/10 border border-neon-pink/30 rounded-xl px-5 py-4 font-mono">
              <svg className="w-5 h-5 flex-shrink-0 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              SYSTEM NOTICE: View-only clearance level. Edits disabled.
            </div>
          )}

          <div className="relative group">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleContentChange}
              onSelect={handleCursorMove}
              onClick={handleCursorMove}
              onKeyUp={handleCursorMove}
              disabled={!canEdit}
              placeholder={canEdit ? "Initialize transmission...\n\nData is synchronized across the grid in real-time." : "No data stream available."}
              className="document-editor w-full bg-transparent resize-none border-none outline-none disabled:cursor-default"
              style={{ minHeight: '600px', fontSize: '18px', lineHeight: '1.8' }}
              spellCheck="false"
            />
          </div>
          
          {Object.keys(typingUsers).length > 0 && (
            <div className="fixed bottom-20 left-12 z-30 animate-fade-in flex flex-col gap-2">
              {Object.entries(typingUsers).map(([uid, name]) => (
                <div key={uid} className="flex items-center gap-2 px-3 py-1.5 glass-card border-neon-cyan/20 rounded-full text-[10px] font-mono text-neon-cyan uppercase tracking-widest whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                  {name} is updating stream...
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Status Bar */}
      <footer className="glass-card border-t border-white/5 px-6 py-3 flex items-center justify-between text-[10px] text-white/40 font-mono uppercase tracking-widest relative z-20">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-neon-cyan rounded-full" /> {wordCount} Words</span>
          <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-neon-purple rounded-full" /> {content.length} Chars</span>
        </div>
        <div className="flex items-center gap-6">
          {activeUsers.length > 0 && (
            <span className="text-neon-cyan">{activeUsers.length} Active Node{activeUsers.length !== 1 ? 's' : ''}</span>
          )}
          {canEdit && (
            <span className="hidden sm:flex items-center gap-2">
              <span className="border border-white/20 rounded px-1.5 py-0.5 text-white/60 bg-white/5">⌘</span>
              <span className="border border-white/20 rounded px-1.5 py-0.5 text-white/60 bg-white/5">S</span>
              <span className="ml-1">Lock state</span>
            </span>
          )}
        </div>
      </footer>

      {showShare && (
        <ShareModal
          document={document}
          onClose={() => setShowShare(false)}
          onUpdate={setDocument}
          showToast={showToast}
        />
      )}
      {showVersions && (
        <VersionHistoryModal
          documentId={id}
          onClose={() => setShowVersions(false)}
          onRestore={canEdit ? handleRestoreVersion : null}
          showToast={showToast}
        />
      )}
    </div>
  );
}
