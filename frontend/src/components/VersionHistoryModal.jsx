import { useState, useEffect } from 'react';
import axios from 'axios';

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function VersionHistoryModal({ documentId, onClose, onRestore, showToast }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [restoring, setRestoring] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await axios.get(`/api/documents/${documentId}`);
        const v = data.document.versions || [];
        setVersions([...v].reverse()); // newest first
      } catch {
        showToast('Archive retrieval failed', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [documentId, showToast]);

  const handleRestore = async (originalIndex) => {
    setRestoring(originalIndex);
    await onRestore(originalIndex);
    setRestoring(null);
  };

  // Map reversed display index back to original index
  const getOriginalIndex = (displayIndex) => {
    return versions.length - 1 - displayIndex;
  };

  return (
    <div className="fixed inset-0 bg-space-950/90 backdrop-blur-md flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="glass-card border border-white/5 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] w-full max-w-5xl h-[85vh] flex flex-col animate-slide-up relative overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-neon-purple/10 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="p-6 border-b border-white/5 flex items-center justify-between flex-shrink-0 relative z-10 bg-space-950/50">
          <div>
            <h2 className="font-display text-2xl text-white font-bold tracking-tight">Temporal Archives</h2>
            <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest mt-1">
              {versions.length} Node iteration{versions.length !== 1 ? 's' : ''} detected
            </p>
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white transition-colors p-2 glass-card rounded-lg hover:bg-white/5">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 min-h-0 relative z-10">
          {/* Version list */}
          <div className="w-80 border-r border-white/5 bg-black/20 overflow-y-auto flex-shrink-0 custom-scroll">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-2 border-neon-purple border-t-transparent rounded-full animate-spin mx-auto shadow-[0_0_15px_rgba(176,38,255,0.5)]" />
              </div>
            ) : versions.length === 0 ? (
              <div className="p-8 text-center text-white/40">
                <div className="w-16 h-16 rounded-full glass-card mx-auto flex items-center justify-center mb-4 border border-white/5">
                  <svg className="w-8 h-8 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <p className="font-mono text-sm tracking-wider">No archives intact</p>
                <p className="mt-2 text-[10px] font-mono tracking-widest uppercase text-white/30">Generate snapshot to populate</p>
              </div>
            ) : (
              <ul className="p-3 space-y-2">
                {versions.map((v, displayIdx) => {
                  const origIdx = getOriginalIndex(displayIdx);
                  const isActive = preview === v;
                  return (
                    <li
                      key={displayIdx}
                      onClick={() => setPreview(v)}
                      className={`p-4 cursor-pointer rounded-xl border transition-all duration-300 relative overflow-hidden group 
                        ${isActive ? 'border-neon-purple/50 bg-neon-purple/10 shadow-[0_0_20px_rgba(176,38,255,0.1)]' : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/10'}`}
                    >
                      {isActive && <div className="absolute left-0 top-0 w-1 h-full bg-neon-purple" />}
                      <div className="flex items-start justify-between">
                        <div className="text-sm font-bold text-white tracking-wide truncate pr-2 group-hover:text-neon-cyan transition-colors">{v.label || `Iteration ${origIdx + 1}`}</div>
                        <div className="text-[10px] font-mono text-white/40 whitespace-nowrap">{formatDate(v.savedAt)}</div>
                      </div>
                      
                      <div className="flex items-center justify-between mt-3">
                        {v.savedBy ? (
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded flex justify-center items-center text-[8px] font-bold border border-white/10" style={{backgroundColor: v.savedBy.color || '#222'}}>
                              {v.savedBy.name?.[0]?.toUpperCase()}
                            </div>
                            <span className="text-[10px] text-white/50 truncate font-mono">{v.savedBy.name}</span>
                          </div>
                        ) : <div/>}

                        {onRestore && isActive && (
                          <button
                            onClick={e => { e.stopPropagation(); handleRestore(origIdx); }}
                            disabled={restoring === origIdx}
                            className="text-[10px] font-bold uppercase tracking-widest text-neon-cyan hover:text-white hover:bg-neon-cyan px-3 py-1.5 rounded bg-neon-cyan/10 border border-neon-cyan/20 transition-all disabled:opacity-50"
                          >
                            {restoring === origIdx ? 'Restoring…' : 'Revert Protocol'}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Preview pane */}
          <div className="flex-1 overflow-y-auto p-8 min-w-0 bg-space-950/80 custom-scroll">
            {preview ? (
              <div className="h-full flex flex-col animate-fade-in">
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="font-display text-2xl text-white font-medium">{preview.label}</h3>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-neon-purple/20 text-neon-purple border border-neon-purple/30 uppercase">Read Only Iteration</span>
                      <span className="text-[11px] font-mono text-white/40 tracking-widest">Hash: {preview._id?.slice(-8) || 'Unknown'}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex-1 relative">
                  <div className="absolute -left-4 top-0 bottom-0 w-1 bg-gradient-to-b from-white/10 via-white/5 to-transparent rounded-full" />
                  <div className="document-editor whitespace-pre-wrap font-[Inter] text-[18px] leading-[1.8] text-white/90 pl-4 w-full h-full pb-10">
                    {preview.content || <span className="text-white/20 italic font-mono uppercase tracking-widest">No data detected in stream</span>}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-white/30 text-sm font-mono tracking-widest uppercase">
                <div className="w-24 h-24 rounded-full border border-white/5 border-t-white/20 animate-spin-slow mb-6 opacity-30" />
                Select iteration to render temporal stream
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
