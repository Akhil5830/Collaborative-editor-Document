import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex text-space-surface bg-space-950 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-neon-cyan/20 blur-[120px] rounded-full mix-blend-screen animate-pulse-soft" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-neon-purple/20 blur-[120px] rounded-full mix-blend-screen animate-pulse-soft" style={{ animationDelay: '1s'}} />

      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-16 z-10 border-r border-space-border/50 glass-card">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wMykiLz48L3N2Zz4=')] opacity-30" />
        <div className="relative z-10">
          <div className="font-display text-5xl text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple font-bold italic tracking-tight mb-2">CollabDocs</div>
          <div className="text-neon-cyan/70 font-mono text-sm tracking-[0.2em] uppercase">Connect. Create. Sync.</div>
        </div>
        <div className="relative z-10">
          <blockquote className="font-display text-3xl text-white font-medium leading-tight mb-6 mt-12 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">
            "Experience real-time,<br/>lightning fast collaboration."
          </blockquote>
          <div className="text-space-border/80 text-lg hover:text-white transition-colors duration-500 font-light">Join the unified workspace revolution.</div>
        </div>
        <div className="relative z-10 flex gap-4 items-center mt-12">
          <div className="flex -space-x-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`w-8 h-8 rounded-full border border-space-950 flex items-center justify-center ` + (i===1 ? 'bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/40' : i===2 ? 'bg-neon-purple/20 text-neon-purple hover:bg-neon-purple/40' : 'bg-neon-pink/20 text-neon-pink hover:bg-neon-pink/40')} style={{ zIndex: 4-i, backdropFilter: 'blur(4px)' }}>
                <span className="text-xs font-bold">{i}</span>
              </div>
            ))}
          </div>
          <span className="text-white/50 text-sm font-medium tracking-wide">Live tracking enabled</span>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8 z-10 relative">
        <div className="w-full max-w-md animate-slide-up">
          <div className="lg:hidden mb-12 text-center">
            <div className="font-display text-4xl text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan to-neon-purple font-bold italic">CollabDocs</div>
          </div>

          <div className="glass-card p-10 rounded-2xl border border-white/5 relative overflow-hidden group">
            {/* Hover flare on card */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-neon-cyan/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            <h1 className="font-display text-3xl text-white mb-2 font-semibold">Welcome back</h1>
            <p className="text-white/50 mb-8 font-light text-sm">Initialize your session to continue</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-6 text-sm animate-fade-in flex items-center gap-3 font-medium">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-white/70 text-xs uppercase tracking-wider font-semibold mb-2 ml-1">Secure Email</label>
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
                <label className="block text-white/70 text-xs uppercase tracking-wider font-semibold mb-2 ml-1">Passcode</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full px-5 py-4 glass-input rounded-xl text-white placeholder-white/20 transition-all font-mono text-sm tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-neon w-full py-4 font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed group/btn overflow-hidden relative z-10"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-3">
                    <span className="w-5 h-5 border-2 border-white/80 border-t-transparent rounded-full animate-spin shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    Authenticating…
                  </span>
                ) : (
                  <span className="relative z-10 flex items-center justify-center gap-2 tracking-wide">
                    Initialize Session
                    <svg className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </span>
                )}
              </button>
            </form>

            <div className="mt-8 text-center text-white/40 text-sm font-medium">
              New to the network?{' '}
              <Link to="/signup" className="text-neon-cyan hover:text-neon-purple transition-colors duration-300 ml-1 drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]">
                Create identity
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
