import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Passcode must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Identity creation failed. Please re-try.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex text-space-surface bg-space-950 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-neon-purple/20 blur-[120px] rounded-full mix-blend-screen animate-pulse-soft" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-neon-cyan/20 blur-[150px] rounded-full mix-blend-screen animate-pulse-soft" style={{ animationDelay: '2s'}} />

      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-16 z-10 border-r border-space-border/50 glass-card">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wMykiLz48L3N2Zz4=')] opacity-30" />
        <div className="relative z-10">
          <div className="font-display text-5xl text-transparent bg-clip-text bg-gradient-to-r from-neon-purple to-neon-cyan font-bold italic tracking-tight mb-2">CollabDocs</div>
          <div className="text-neon-purple/70 font-mono text-sm tracking-[0.2em] uppercase">The Future of Writing</div>
        </div>
        <div className="relative z-10 space-y-8 mt-12">
          {[
            { icon: '⚡', title: 'Real-time sync', desc: 'Edits propagate immediately across the grid' },
            { icon: '🔒', title: 'Granular access', desc: 'Control your document permutations' },
            { icon: '📜', title: 'Time travel', desc: 'Instantly revert to previous chronological nodes' },
          ].map((f, i) => (
            <div key={f.title} className="flex gap-5 items-start bg-white/5 p-4 rounded-xl border border-white/5 backdrop-blur-sm hover:bg-white/10 transition-colors animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-gradient-to-br from-white/10 to-transparent flex items-center justify-center border border-white/10 text-2xl shadow-[0_0_15px_rgba(255,255,255,0.05)]">
                {f.icon}
              </div>
              <div>
                <div className="text-white font-medium text-lg tracking-wide">{f.title}</div>
                <div className="text-white/40 text-sm mt-1">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="relative z-10 mt-12 text-white/30 text-xs font-mono tracking-widest uppercase">System Operational // Level 1 Auth</div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 z-10 relative">
        <div className="w-full max-w-md animate-slide-up">
          <div className="lg:hidden mb-12 text-center">
            <div className="font-display text-4xl text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple font-bold italic">CollabDocs</div>
          </div>

          <div className="glass-card p-10 rounded-2xl border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-neon-purple/20 blur-[50px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
            
            <h1 className="font-display text-3xl text-white mb-2 font-semibold tracking-tight">Generate Identity</h1>
            <p className="text-white/50 mb-8 font-light text-sm">Join the collaborative network</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-6 text-sm animate-fade-in flex items-center gap-3 font-medium">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-white/70 text-xs uppercase tracking-wider font-semibold mb-2 ml-1">Alias / Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Cipher"
                  className="w-full px-5 py-4 glass-input rounded-xl text-white placeholder-white/20 transition-all font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-white/70 text-xs uppercase tracking-wider font-semibold mb-2 ml-1">Comm-Link (Email)</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="agent@network.com"
                  className="w-full px-5 py-4 glass-input rounded-xl text-white placeholder-white/20 transition-all font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-white/70 text-xs uppercase tracking-wider font-semibold mb-2 ml-1">Secure Passcode</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Min. 6 characters"
                  className="w-full px-5 py-4 glass-input rounded-xl text-white placeholder-white/20 transition-all font-mono text-sm tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-neon w-full py-4 mt-2 font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed group/btn overflow-hidden relative z-10"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-3">
                    <span className="w-5 h-5 border-2 border-white/80 border-t-transparent rounded-full animate-spin shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    Connecting…
                  </span>
                ) : (
                  <span className="relative z-10 flex items-center justify-center gap-2 tracking-wide">
                    Establish Connection
                    <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </span>
                )}
              </button>
            </form>

            <div className="mt-8 text-center text-white/40 text-sm font-medium">
              Existing identity?{' '}
              <Link to="/login" className="text-neon-purple hover:text-neon-cyan transition-colors duration-300 ml-1 drop-shadow-[0_0_8px_rgba(176,38,255,0.5)]">
                Initialize session
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
