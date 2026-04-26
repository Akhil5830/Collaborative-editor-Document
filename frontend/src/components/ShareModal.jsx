import { useState } from 'react';
import axios from 'axios';

export default function ShareModal({ document, onClose, onUpdate, showToast }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const collaborators = document?.collaborators || [];
  const shareLink = document?.shareToken
    ? `${window.location.origin}/document/${document._id}?token=${document.shareToken}`
    : null;

  const handleShare = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post(`/api/documents/${document._id}/share`, { email, role });
      onUpdate(data.document);
      setEmail('');
      showToast(`Transmission link sent to ${email}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Access provision failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLink = async () => {
    try {
      const { data } = await axios.post(`/api/documents/${document._id}/share`, {});
      onUpdate(data.document);
      showToast('Public link generated');
    } catch {
      showToast('Link generation failed', 'error');
    }
  };

  const handleRemove = async (userId) => {
    try {
      const { data } = await axios.delete(`/api/documents/${document._id}/collaborators/${userId}`);
      onUpdate(data.document);
      showToast('Node disconnected');
    } catch {
      showToast('Disconnection failed', 'error');
    }
  };

  const handleCopyLink = () => {
    if (shareLink) {
      navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const collab = collaborators.find(c => c.user._id === userId);
      if (!collab) return;
      const { data } = await axios.post(`/api/documents/${document._id}/share`, {
        email: collab.user.email,
        role: newRole,
      });
      onUpdate(data.document);
    } catch {
      showToast('Clearance update failed', 'error');
    }
  };

  return (
    <div className="fixed inset-0 bg-space-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="glass-card rounded-2xl border border-white/5 w-full max-w-md animate-slide-up relative overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="absolute top-0 right-[-20%] w-64 h-64 bg-neon-cyan/20 blur-[80px] rounded-full pointer-events-none" />
        
        <div className="p-6 border-b border-white/5 relative z-10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-white font-bold tracking-tight">Access Control</h2>
            <p className="text-white/40 text-[10px] uppercase font-mono tracking-widest mt-1">Manage grid access protocols</p>
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white transition-colors p-2 glass-card rounded-lg hover:bg-white/5">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-8 relative z-10">
          {/* Add collaborator */}
          <form onSubmit={handleShare} className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-white/60 text-xs font-bold uppercase tracking-widest font-mono">Provision Access</label>
            </div>
            {error && <p className="text-red-400 text-xs bg-red-400/10 px-3 py-2 rounded-lg border border-red-400/20">{error}</p>}
            <div className="flex gap-3">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="unit@network.com"
                className="flex-1 px-4 py-3 glass-input rounded-xl focus:outline-none focus:ring-1 focus:ring-neon-cyan transition-all font-mono text-sm text-white placeholder-white/20"
              />
              <select
                value={role}
                onChange={e => setRole(e.target.value)}
                className="px-4 py-3 glass-input rounded-xl focus:outline-none focus:ring-1 focus:ring-neon-cyan text-sm font-mono text-white appearance-none min-w-[120px]"
                style={{ backgroundColor: '#1A1A1A' }}
              >
                <option value="editor">EDITOR</option>
                <option value="viewer">VIEWER</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-neon w-full py-3 text-sm font-bold uppercase tracking-wider rounded-xl disabled:opacity-50"
            >
              {loading ? 'Transmitting…' : 'Dispatch Access Request'}
            </button>
          </form>

          {/* Current collaborators */}
          {collaborators.length > 0 && (
            <div>
              <h3 className="text-[10px] font-bold text-neon-cyan uppercase tracking-widest mb-4 font-mono">
                Authorized Nodes ({collaborators.length})
              </h3>
              <ul className="space-y-3 max-h-48 overflow-y-auto custom-scroll pr-2">
                {collaborators.map(c => (
                  <li key={c.user._id} className="flex items-center justify-between gap-3 p-3 glass-card bg-white/5 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-inner"
                        style={{ backgroundColor: c.user.color || '#8e7e6a' }}
                      >
                        {c.user.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm text-white font-medium truncate">{c.user.name}</div>
                        <div className="text-xs text-white/40 truncate font-mono">{c.user.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <select
                        value={c.role}
                        onChange={e => handleRoleChange(c.user._id, e.target.value)}
                        className="text-[10px] font-mono tracking-widest border border-white/10 rounded-lg px-2 py-1.5 focus:outline-none text-white uppercase bg-space-950"
                      >
                        <option value="editor">EDITOR</option>
                        <option value="viewer">VIEWER</option>
                      </select>
                      <button
                        onClick={() => handleRemove(c.user._id)}
                        className="text-white/30 hover:text-red-400 hover:bg-red-400/10 p-1.5 rounded-lg transition-colors"
                        title="Revoke Access"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Share link */}
          <div className="pt-4 border-t border-white/5">
            <h3 className="text-[10px] font-bold text-white/60 uppercase tracking-widest mb-3 font-mono">Public Relay Link</h3>
            {shareLink ? (
              <div className="flex gap-2">
                <input
                  value={shareLink}
                  readOnly
                  className="flex-1 px-4 py-3 text-xs glass-input rounded-xl text-white/70 font-mono truncate cursor-text selection:bg-neon-cyan/30"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-6 py-3 border border-white/20 hover:border-neon-cyan/50 hover:bg-neon-cyan/10 hover:text-neon-cyan rounded-xl text-xs text-white font-bold uppercase tracking-wider transition-all whitespace-nowrap"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            ) : (
              <button
                onClick={handleGenerateLink}
                className="w-full py-3 border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/10 text-xs font-bold uppercase tracking-widest rounded-xl transition-all"
              >
                Generate Relay Link
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
