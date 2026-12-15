import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Toaster, toast } from 'sonner';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, Check, ChevronRight,
  CircleHelp, Command, ExternalLink, FileText, Filter, Layers3, Loader2, MapPin, Moon, MoreHorizontal,
  Pencil, Plus, RefreshCw, Search, Sparkles, Star, Sun, Trash2, TrendingUp, Users, X,
} from 'lucide-react';
import { Button } from './components/ui/button.jsx';
import { Card } from './components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription as PrimitiveDialogDescription, DialogTitle as PrimitiveDialogTitle } from './components/ui/dialog.jsx';
import { Select } from './components/ui/select.jsx';

const faangCompanies = [
  { name: 'Meta', description: 'Global technology company building technologies that help people connect and find communities.' },
  { name: 'Apple', description: 'Consumer technology and software company known for hardware craftsmanship, macOS, and iOS.' },
  { name: 'Amazon', description: 'Cloud computing leader (AWS) and global customer-centric e-commerce enterprise.' },
  { name: 'Netflix', description: 'World-leading streaming entertainment service pioneering high-scale microservice architecture.' },
  { name: 'Google', description: 'Alphabet technology conglomerate organizing world information and powering Gemini AI.' },
];

const emptyJob = { title: '', companyId: '', location: '', minSalary: '', maxSalary: '', description: '' };
const emptyCompany = { name: '', description: '' };
const emptyReview = { title: '', rating: '5', description: '' };

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  });
  if (!response.ok) {
    const message = await response.text().catch(() => '');
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  const body = await response.text();
  if (!body) return null;
  try { return JSON.parse(body); } catch { return body; }
}

const cx = (...values) => values.filter(Boolean).join(' ');
const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
const formatSalary = job => [job.minSalary, job.maxSalary].filter(Boolean).join(' – ') || 'Compensation not listed';
const companyColors = [
  'from-violet-400/25 to-indigo-400/10 text-violet-200 border-violet-300/20',
  'from-emerald-400/25 to-teal-400/10 text-emerald-200 border-emerald-300/20',
  'from-amber-400/25 to-orange-400/10 text-amber-200 border-amber-300/20',
  'from-cyan-400/25 to-blue-400/10 text-cyan-200 border-cyan-300/20',
  'from-rose-400/25 to-pink-400/10 text-rose-200 border-rose-300/20'
];

function CompanyMark({ company, className = '' }) {
  const tone = Math.abs(Number(company?.id || 0)) % companyColors.length;
  return (
    <span className={cx('grid size-10 shrink-0 place-items-center rounded-[13px] border bg-gradient-to-br font-display text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,.2)] select-none', companyColors[tone], className)}>
      {initials(company?.name)}
    </span>
  );
}

function SectionLabel({ children, className }) {
  return <div className={cx('text-[10px] font-bold uppercase tracking-[.18em] text-white/40 select-none', className)}>{children}</div>;
}

function Field({ label, id, className, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={fieldId} className="block text-xs font-semibold text-white/75">{label}</label>
      <input id={fieldId} className="field-control" {...props} />
    </div>
  );
}

function TextArea({ label, id, className, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={fieldId} className="block text-xs font-semibold text-white/75">{label}</label>
      <textarea id={fieldId} className="field-control min-h-24 resize-y leading-relaxed" {...props} />
    </div>
  );
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(value);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const start = display;
    const end = value;
    if (start === end) return;
    const startTime = performance.now();
    const duration = 350;

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);
      setDisplay(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    const req = requestAnimationFrame(step);
    return () => cancelAnimationFrame(req);
  }, [value, reduceMotion]);

  return <span>{display}</span>;
}

function App() {
  const reduceMotion = useReducedMotion();
  const didLoad = useRef(false);
  const searchInputRef = useRef(null);

  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('orbit-theme') === 'light' ? 'light' : 'dark');
  const [view, setView] = useState(() => location.hash.replace('#', '') || 'dashboard');
  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [apiStatus, setApiStatus] = useState('loading');
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [jobForm, setJobForm] = useState(emptyJob);
  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [reviewForm, setReviewForm] = useState(emptyReview);
  const [editingReview, setEditingReview] = useState(null);
  const [saving, setSaving] = useState(false);

  const muiTheme = useMemo(() => createTheme({
    palette: { mode: themeMode, primary: { main: themeMode === 'dark' ? '#b5abff' : '#6355cf' }, background: { paper: themeMode === 'dark' ? '#12162a' : '#ffffff' } },
    typography: { fontFamily: 'DM Sans, sans-serif' },
    shape: { borderRadius: 12 },
  }), [themeMode]);

  useEffect(() => {
    localStorage.setItem('orbit-theme', themeMode);
    document.documentElement.dataset.theme = themeMode;
    document.documentElement.style.colorScheme = themeMode;
  }, [themeMode]);

  // Update page title
  useEffect(() => {
    const titles = {
      dashboard: 'Overview · Orbit Job Ecosystem',
      jobs: 'Job Board · Orbit Job Ecosystem',
      companies: 'Companies · Orbit Job Ecosystem',
    };
    document.title = titles[view] || 'Orbit · Modern Career Architecture';
  }, [view]);

  // Keyboard shortcut listener: Cmd/Ctrl + K to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (view !== 'jobs') {
          goTo('jobs');
        }
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 50);
      }
      if (e.key === 'Escape') {
        if (document.activeElement === searchInputRef.current) {
          setSearch('');
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const loadData = useCallback(async () => {
    setApiStatus('loading');
    try {
      let foundCompanies = await api('/companies');
      foundCompanies = Array.isArray(foundCompanies) ? foundCompanies : [];
      const existing = new Set(foundCompanies.map(item => String(item.name || '').trim().toLowerCase()));
      for (const company of faangCompanies) {
        if (!existing.has(company.name.toLowerCase())) await api('/companies', { method: 'POST', body: JSON.stringify(company) });
      }
      const [savedCompanies, savedJobs] = await Promise.all([api('/companies'), api('/jobs')]);
      const companyList = Array.isArray(savedCompanies) ? savedCompanies : [];
      setCompanies(companyList);
      setJobs(Array.isArray(savedJobs) ? savedJobs : []);
      const reviewResponses = await Promise.allSettled(companyList.map(company => api(`/reviews?companyId=${encodeURIComponent(company.id)}`)));
      setReviews(reviewResponses.flatMap((result, index) => result.status === 'fulfilled' && Array.isArray(result.value)
        ? result.value.map(review => ({ ...review, companyId: review.companyId ?? companyList[index].id })) : []));
      setApiStatus('online');
    } catch (error) {
      setCompanies([]); setJobs([]); setReviews([]); setApiStatus('offline');
      toast.error(`Could not connect to backend microservices. ${error.message}`);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!didLoad.current) { didLoad.current = true; loadData(); }
  }, [loadData]);

  useEffect(() => {
    const update = () => setView(location.hash.slice(1) || 'dashboard');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const goTo = next => {
    const valid = ['dashboard', 'jobs', 'companies'].includes(next) ? next : 'dashboard';
    setView(valid);
    if (location.hash !== `#${valid}`) history.replaceState(null, '', `#${valid}`);
  };

  const companyById = id => companies.find(company => String(company.id) === String(id)) || null;
  const linkedCompany = job => job.company || companyById(job.companyId);

  const visibleJobs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return jobs.filter(job => {
      const matchesSearch = !needle || [job.title, job.description, job.location, linkedCompany(job)?.name].some(value => String(value || '').toLowerCase().includes(needle));
      if (!matchesSearch) return false;
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Remote') return (job.location || '').toLowerCase().includes('remote');
      if (activeFilter === 'Hybrid') return (job.location || '').toLowerCase().includes('hybrid');
      if (activeFilter === 'Engineering') return /(engineer|developer|architect|frontend|backend|fullstack|devops)/i.test(job.title || '');
      if (activeFilter === 'Design') return /(design|ui|ux|product design|creative)/i.test(job.title || '');
      return true;
    });
  }, [jobs, search, companies, activeFilter]);

  const showJobDialog = job => {
    setJobForm(job ? { title: job.title || '', companyId: String(job.company?.id ?? job.companyId ?? ''), location: job.location || '', minSalary: job.minSalary || '', maxSalary: job.maxSalary || '', description: job.description || '', id: job.id } : { ...emptyJob });
    setDialog({ kind: 'job', record: job || null });
  };
  const showCompanyDialog = company => {
    setCompanyForm(company ? { name: company.name || '', description: company.description || '', id: company.id } : { ...emptyCompany });
    setDialog({ kind: 'company', record: company || null });
  };
  const showCompanyDetail = company => { setEditingReview(null); setReviewForm({ ...emptyReview }); setDialog({ kind: 'detail', record: company }); };
  const closeDialog = () => { setDialog(null); setSaving(false); };

  async function saveJob(event) {
    event.preventDefault(); setSaving(true);
    const { id, ...values } = jobForm;
    const payload = { ...values, companyId: Number(values.companyId) };
    try {
      await api(id ? `/jobs/${encodeURIComponent(id)}` : '/jobs', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      closeDialog(); await loadData(); toast.success(id ? 'Job opportunity updated' : 'Job opportunity added to pipeline');
    } catch (error) { toast.error(`Could not save the job. ${error.message}`); setSaving(false); }
  }

  async function saveCompany(event) {
    event.preventDefault(); setSaving(true);
    const { id, ...payload } = companyForm;
    try {
      await api(id ? `/companies/${encodeURIComponent(id)}` : '/companies', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      closeDialog(); await loadData(); toast.success(id ? 'Company profile updated' : 'Company added to radar');
    } catch (error) { toast.error(`Could not save the company. ${error.message}`); setSaving(false); }
  }

  function confirmDeleteJob(job) {
    setConfirmDialog({
      title: 'Delete job opportunity',
      message: `Are you sure you want to remove “${job.title}”? This role will be removed from your active pipeline.`,
      confirmText: 'Delete role',
      action: async () => {
        try {
          await api(`/jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE' });
          await loadData();
          toast.success('Job deleted successfully');
        } catch (error) {
          toast.error(`Could not delete the job. ${error.message}`);
        }
      }
    });
  }

  function confirmDeleteCompany(company) {
    setConfirmDialog({
      title: 'Delete company profile',
      message: `Are you sure you want to delete ${company.name}? Linked jobs and insights may be orphaned.`,
      confirmText: 'Delete company',
      action: async () => {
        try {
          await api(`/companies/${encodeURIComponent(company.id)}`, { method: 'DELETE' });
          closeDialog();
          await loadData();
          toast.success('Company deleted successfully');
        } catch (error) {
          toast.error(`Could not delete the company. ${error.message}`);
        }
      }
    });
  }

  async function saveReview(event) {
    event.preventDefault(); setSaving(true);
    const id = editingReview?.id;
    const payload = { ...reviewForm, rating: Number(reviewForm.rating) || 5, companyId: dialog.record.id };
    try {
      const endpoint = id ? `/reviews/${encodeURIComponent(id)}` : `/reviews?companyId=${encodeURIComponent(dialog.record.id)}`;
      await api(endpoint, { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setEditingReview(null); setReviewForm({ ...emptyReview }); await loadData(); setSaving(false); toast.success(id ? 'Review updated' : 'Insight logged');
    } catch (error) { toast.error(`Could not save the review. ${error.message}`); setSaving(false); }
  }

  function confirmDeleteReview(review) {
    setConfirmDialog({
      title: 'Delete review note',
      message: `Are you sure you want to delete this first-hand review?`,
      confirmText: 'Delete review',
      action: async () => {
        try {
          await api(`/reviews/${encodeURIComponent(review.id)}`, { method: 'DELETE' });
          await loadData();
          toast.success('Review deleted');
        } catch (error) {
          toast.error(`Could not delete the review. ${error.message}`);
        }
      }
    });
  }

  function editReview(review) { setEditingReview(review); setReviewForm({ title: review.title || '', rating: String(review.rating || '5'), description: review.description || '' }); }

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: Layers3 },
    { id: 'jobs', label: 'Job board', icon: BriefcaseBusiness, count: jobs.length },
    { id: 'companies', label: 'Companies', icon: Building2, count: companies.length },
  ];
  const selectedCompany = dialog?.kind === 'detail' ? dialog.record : null;
  const selectedReviews = selectedCompany ? reviews.filter(review => String(review.companyId) === String(selectedCompany.id)) : [];

  return (
    <ThemeProvider theme={muiTheme}>
      <div className={cx('app-root relative min-h-screen overflow-hidden bg-[#060813] text-white selection:bg-violet-300/30', themeMode === 'light' && 'theme-light')}>
        {/* Accessibility Skip Link */}
        <a href="#main-content" className="skip-link">Skip to main content</a>

        {/* Zero-overhead static Apple ambient lighting + noise overlay */}
        <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden="true">
          <div className="ambient-base absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-15%,rgba(95,80,225,0.18),transparent_55%),linear-gradient(180deg,#070914_0%,#060813_100%)]" />
          <div className="absolute left-[5%] -top-32 h-[480px] w-[560px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(135,115,255,0.14),transparent_65%)]" />
          <div className="absolute right-[2%] top-36 h-[440px] w-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.08),transparent_65%)]" />
          <div className="absolute bottom-10 left-[35%] h-[380px] w-[460px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.07),transparent_65%)]" />
          <div className="ambient-grid absolute inset-0 opacity-[0.12]" />
          <div className="noise-overlay absolute inset-0" />
        </div>

        <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px]">
          {/* Apple Glass Sidebar */}
          <aside className="sidebar-glass sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col px-5 py-7 lg:flex">
            <a className="mb-10 flex items-center gap-3 px-2 focus:outline-none" href="#dashboard" onClick={event => { event.preventDefault(); goTo('dashboard'); }} aria-label="Orbit Home">
              <span className="brand-symbol"><span /></span>
              <span className="font-display text-[22px] font-extrabold tracking-[-1.3px]">orbit<span className="text-violet-300">.</span></span>
            </a>
            <SectionLabel className="mb-3 px-3">Workspace</SectionLabel>
            <nav className="grid gap-1.5" aria-label="Main navigation">
              {navItems.map(item => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => goTo(item.id)} className={cx('nav-item', view === item.id && 'nav-item-active')}>
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.count > 0 && <span className="ml-auto text-[10px] text-white/40">{item.count}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="mt-auto">
              <div className="sidebar-note relative overflow-hidden rounded-2xl border border-violet-200/[.12] bg-white/[.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
                <div className="mb-3 grid size-8 place-items-center rounded-xl bg-violet-300/[.14] text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,.2)]">
                  <Sparkles size={15} />
                </div>
                <div className="text-xs font-bold text-white/90">A little momentum</div>
                <p className="mt-1.5 text-[10px] leading-relaxed text-white/45">Keep your opportunities close. Your next step may be one note away.</p>
                <button className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-violet-200 hover:text-violet-100 transition" onClick={() => showJobDialog()}>
                  Add an opportunity <ArrowRight size={12} />
                </button>
              </div>
              <div className="mt-5 flex items-center gap-3 border-t border-white/[.07] pt-5">
                <div className="grid size-9 place-items-center rounded-xl bg-white/[.07] text-[10px] font-bold text-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">JD</div>
                <div>
                  <div className="text-[11px] font-semibold text-white/90">Engineering Candidate</div>
                  <div className="mt-0.5 text-[9px] text-white/40">Spring Microservices MS</div>
                </div>
                <MoreHorizontal size={17} className="ml-auto text-white/30" />
              </div>
            </div>
          </aside>

          <main id="main-content" className="min-w-0 flex-1 px-5 sm:px-8 lg:px-12">
            {/* Sticky Frosted Header */}
            <header className="sticky top-0 z-20 -mx-5 flex h-[64px] items-center justify-between border-b border-white/[.07] bg-[#060813]/80 px-5 backdrop-blur-xl [-webkit-backdrop-filter:blur(20px)] sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
              <div className="flex items-center gap-3">
                <span className="font-display text-xs font-bold text-white/35">Workspace</span>
                <ChevronRight size={13} className="text-white/20" />
                <span className="text-xs font-semibold text-white/80">{view === 'dashboard' ? 'Overview' : view === 'jobs' ? 'Job board' : 'Companies'}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={cx('status-badge hidden sm:inline-flex', apiStatus === 'online' ? 'status-online' : apiStatus === 'offline' ? 'status-offline' : 'status-loading')}>
                  <i className={cx('size-1.5 rounded-full', apiStatus === 'online' ? 'bg-emerald-400' : apiStatus === 'offline' ? 'bg-rose-400' : 'bg-amber-400 animate-ping')} />
                  {apiStatus === 'online' ? 'Cluster Online' : apiStatus === 'offline' ? 'API Offline' : 'Connecting'}
                </span>
                <Tooltip title={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} arrow>
                  <IconButton className="theme-toggle" aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setThemeMode(mode => mode === 'dark' ? 'light' : 'dark')} size="small" sx={{ color: themeMode === 'dark' ? 'rgba(255,255,255,.65)' : '#596078', border: themeMode === 'dark' ? '1px solid rgba(255,255,255,.12)' : '1px solid rgba(75,78,120,.18)', borderRadius: '11px', width: 34, height: 34, '&:hover': { bgcolor: themeMode === 'dark' ? 'rgba(255,255,255,.08)' : 'rgba(91,78,190,.08)', color: themeMode === 'dark' ? '#ffe3a5' : '#5848bb' } }}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span key={themeMode} initial={reduceMotion ? false : { opacity: 0, rotate: -40, scale: 0.8 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, rotate: 40, scale: 0.8 }} transition={{ duration: 0.15 }} className="grid place-items-center">
                        {themeMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                      </motion.span>
                    </AnimatePresence>
                  </IconButton>
                </Tooltip>
                <Tooltip title="Refresh cluster state" arrow>
                  <IconButton aria-label="Refresh data" onClick={loadData} size="small" sx={{ color: themeMode === 'dark' ? 'rgba(255,255,255,.65)' : '#596078', border: themeMode === 'dark' ? '1px solid rgba(255,255,255,.12)' : '1px solid rgba(75,78,120,.18)', borderRadius: '11px', width: 34, height: 34, '&:hover': { bgcolor: themeMode === 'dark' ? 'rgba(255,255,255,.08)' : 'rgba(91,78,190,.08)', color: themeMode === 'dark' ? '#c6c2ff' : '#5848bb' } }}>
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                  </IconButton>
                </Tooltip>
                <div className="grid size-8 place-items-center rounded-[11px] border border-white/[.12] bg-white/[.06] text-[10px] font-bold text-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,.14)] select-none">JD</div>
              </div>
            </header>

            <div className="lg:hidden">
              <div className="flex gap-1 overflow-x-auto border-b border-white/[.06] py-3">
                {navItems.map(item => {
                  const Icon = item.icon;
                  return (
                    <button key={item.id} onClick={() => goTo(item.id)} className={cx('mobile-nav', view === item.id && 'mobile-nav-active')}>
                      <Icon size={14} />{item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {loading && <LinearProgress sx={{ height: 2, bgcolor: themeMode === 'dark' ? 'rgba(255,255,255,.04)' : 'rgba(45,51,82,.08)', '& .MuiLinearProgress-bar': { bgcolor: themeMode === 'dark' ? '#aaa4ff' : '#7063d5' } }} />}

            {/* Instant, buttery-smooth fluid view transition (No mode='wait' freezing) */}
            <div className="relative pb-10 pt-6 sm:pt-8">
              <motion.div
                key={view}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="will-change-transform"
              >
                {view === 'dashboard' && (
                  <>
                    <section className="hero-panel relative isolate overflow-hidden rounded-[26px] px-6 py-7 sm:px-9 sm:py-9">
                      <div className="hero-noise absolute inset-0 -z-10" />
                      <div className="hero-glow absolute -right-10 -top-36 -z-10 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(140,120,255,.24),rgba(103,103,226,.06)_45%,transparent_70%)]" />
                      <div className="orbit-ring right-14 top-10" />
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[.25] to-transparent" aria-hidden="true" />

                      <div className="relative max-w-[640px]">
                        <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-violet-200/[.15] bg-white/[.06] px-3 py-1.5 text-[9px] font-bold tracking-[.15em] text-violet-100/90 shadow-[inset_0_1px_0_rgba(255,255,255,.14)]">
                          <span className="size-1.5 animate-pulse rounded-full bg-violet-300" /> ENTERPRISE PIPELINE ARCHITECTURE
                        </div>
                        <h1 className="max-w-[600px] font-display text-[32px] font-bold leading-[1.14] tracking-[-1.6px] text-white sm:text-[42px]">
                          {greeting}, <span className="gradient-text">good things are in motion.</span>
                        </h1>
                        <p className="mt-3 max-w-[460px] text-sm leading-6 text-white/55">
                          High-velocity application tracking powered by JobMS, CompanyMS, and ReviewMS microservices connected via Spring Cloud Gateway.
                        </p>
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <Button onClick={() => showJobDialog()}><Plus size={16} /> Add an opportunity</Button>
                          <button onClick={() => goTo('jobs')} className="inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-white/60 transition hover:bg-white/[.07] hover:text-white active:scale-[.98]">
                            Explore pipeline <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="absolute bottom-0 right-0 h-px w-[60%] bg-gradient-to-l from-violet-200/25 via-violet-200/10 to-transparent" />
                    </section>

                    <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
                      {loading ? (
                        <>
                          <SkeletonCard />
                          <SkeletonCard />
                          <SkeletonCard />
                        </>
                      ) : (
                        <>
                          <StatCard label="Tracked opportunities" value={jobs.length} caption="Active positions in pipeline" icon={BriefcaseBusiness} accent="violet" index={0} />
                          <StatCard label="Companies on radar" value={companies.length} caption="Organizations in database" icon={Building2} accent="cyan" index={1} />
                          <StatCard label="First-hand insights" value={reviews.length} caption="Interview & culture notes" icon={FileText} accent="amber" index={2} />
                        </>
                      )}
                    </div>

                    <section className="mt-10 scroll-reveal">
                      <div className="mb-4 flex items-end justify-between">
                        <div>
                          <SectionLabel>ACTIVE SHORTLIST</SectionLabel>
                          <h2 className="mt-1.5 font-display text-lg font-bold tracking-[-.4px]">Recent opportunities</h2>
                        </div>
                        <button onClick={() => goTo('jobs')} className="inline-flex items-center gap-1.5 pb-0.5 text-[11px] font-semibold text-violet-200/80 transition hover:text-violet-100">
                          View all ({jobs.length}) <ArrowRight size={13} />
                        </button>
                      </div>
                      <Card className="overflow-hidden">
                        {loading ? (
                          <div className="divide-y divide-white/[.05]">
                            <SkeletonJobRow />
                            <SkeletonJobRow />
                            <SkeletonJobRow />
                          </div>
                        ) : jobs.length ? (
                          <div className="divide-y divide-white/[.05]">
                            {jobs.slice(0, 5).map((job, index) => (
                              <JobRow key={job.id} job={job} company={linkedCompany(job)} index={index} onEdit={() => showJobDialog(job)} onDelete={() => confirmDeleteJob(job)} />
                            ))}
                          </div>
                        ) : (
                          <EmptyState icon={BriefcaseBusiness} title="Your next opportunity starts here" description="Add a role to start building an industry-grade shortlist." action="Add your first job" onAction={() => showJobDialog()} />
                        )}
                      </Card>
                    </section>

                    <section className="mt-9 scroll-reveal">
                      <div className="mb-4 flex items-end justify-between">
                        <div>
                          <SectionLabel>ON YOUR RADAR</SectionLabel>
                          <h2 className="mt-1.5 font-display text-lg font-bold tracking-[-.4px]">Companies to know</h2>
                        </div>
                        <button onClick={() => goTo('companies')} className="inline-flex items-center gap-1.5 pb-0.5 text-[11px] font-semibold text-violet-200/80 transition hover:text-violet-100">
                          Browse all ({companies.length}) <ArrowRight size={13} />
                        </button>
                      </div>
                      <CompanyGrid companies={companies.slice(0, 3)} jobs={jobs} reviews={reviews} onSelect={showCompanyDetail} onAdd={() => showCompanyDialog()} loading={loading} />
                    </section>
                  </>
                )}

                {view === 'jobs' && (
                  <>
                    <PageHeading kicker="OPPORTUNITY PIPELINE" title="Your job board" description="Every role tracked across your distributed microservices." action={<Button onClick={() => showJobDialog()}><Plus size={16} /> Add a job</Button>} />
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="search-control">
                          <Search size={15} />
                          <input
                            ref={searchInputRef}
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            placeholder="Search roles, companies, locations…"
                            aria-label="Search job opportunities"
                          />
                          {search ? (
                            <button
                              type="button"
                              onClick={() => { setSearch(''); searchInputRef.current?.focus(); }}
                              className="rounded p-1 text-white/40 hover:text-white transition"
                              aria-label="Clear search text"
                            >
                              <X size={13} />
                            </button>
                          ) : (
                            <kbd>⌘ K</kbd>
                          )}
                        </label>
                        {/* Quick category filter tags */}
                        <div className="hidden sm:flex items-center gap-1.5">
                          {['All', 'Remote', 'Hybrid', 'Engineering', 'Design'].map(tag => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setActiveFilter(tag)}
                              className={cx(
                                'h-7 rounded-lg px-2.5 text-[11px] font-semibold transition select-none',
                                activeFilter === tag
                                  ? 'bg-violet-400/20 text-violet-200 border border-violet-300/30'
                                  : 'text-white/45 hover:text-white/80 hover:bg-white/[.04]'
                              )}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-white/40">{visibleJobs.length} {visibleJobs.length === 1 ? 'role matches' : 'roles match'}</span>
                    </div>
                    <Card className="mt-3.5 overflow-hidden">
                      {loading ? (
                        <div className="divide-y divide-white/[.05]">
                          <SkeletonJobRow />
                          <SkeletonJobRow />
                          <SkeletonJobRow />
                          <SkeletonJobRow />
                        </div>
                      ) : visibleJobs.length ? (
                        <div className="divide-y divide-white/[.05]">
                          {visibleJobs.map((job, index) => (
                            <JobRow key={job.id} job={job} company={linkedCompany(job)} index={index} onEdit={() => showJobDialog(job)} onDelete={() => confirmDeleteJob(job)} />
                          ))}
                        </div>
                      ) : (
                        <EmptyState icon={Search} title={jobs.length ? 'No matching roles' : 'Your shortlist is waiting'} description={jobs.length ? 'Try another search term or clear the active filter.' : 'Add the roles you want to keep close.'} action={jobs.length ? 'Clear filters' : 'Add a job'} onAction={() => { setSearch(''); setActiveFilter('All'); }} />
                      )}
                    </Card>
                  </>
                )}

                {view === 'companies' && (
                  <>
                    <PageHeading kicker="ORGANIZATION PROFILES" title="Companies" description="Context, cultures, and ratings across prospective employers." action={<Button onClick={() => showCompanyDialog()}><Plus size={16} /> Add a company</Button>} />
                    <div className="mt-7">
                      <CompanyGrid companies={companies} jobs={jobs} reviews={reviews} onSelect={showCompanyDetail} onAdd={() => showCompanyDialog()} loading={loading} large />
                    </div>
                  </>
                )}
              </motion.div>
            </div>

            <footer className="flex h-16 items-center justify-between border-t border-white/[.06] text-[10px] text-white/35">
              <span>JobApplicationMS Distributed Ecosystem · Spring Cloud & React 19</span>
              <span className="font-display font-bold tracking-wide">ORBIT <span className="text-violet-300">✦</span></span>
            </footer>
          </main>
        </div>

        {/* Modal Dialog: Add / Edit Job, Company, Details */}
        <Dialog open={Boolean(dialog)} onOpenChange={open => !open && closeDialog()}>
          {dialog?.kind === 'job' && (
            <DialogContent>
              <DialogTitle kicker="OPPORTUNITY" title={dialog.record ? 'Edit job' : 'Add a job'} description="Keep the role details handy while you explore." />
              <form onSubmit={saveJob} className="mt-6 space-y-4">
                <Field label="Job title" required autoFocus maxLength={120} placeholder="e.g. Senior Backend Engineer" value={jobForm.title} onChange={event => setJobForm({ ...jobForm, title: event.target.value })} />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-white/75">Company</label>
                  <Select value={jobForm.companyId} onValueChange={companyId => setJobForm({ ...jobForm, companyId })} placeholder="Choose a company" items={companies.map(company => ({ value: company.id, label: company.name }))} />
                </div>
                <Field label="Location" maxLength={120} placeholder="e.g. Bengaluru · Hybrid" value={jobForm.location} onChange={event => setJobForm({ ...jobForm, location: event.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Minimum salary" maxLength={40} placeholder="e.g. ₹24 LPA" value={jobForm.minSalary} onChange={event => setJobForm({ ...jobForm, minSalary: event.target.value })} />
                  <Field label="Maximum salary" maxLength={40} placeholder="e.g. ₹36 LPA" value={jobForm.maxSalary} onChange={event => setJobForm({ ...jobForm, maxSalary: event.target.value })} />
                </div>
                <TextArea label="Description" maxLength={2000} placeholder="Key requirements, interview stages, or tech stack notes…" value={jobForm.description} onChange={event => setJobForm({ ...jobForm, description: event.target.value })} />
                <div className="flex justify-end gap-2.5 border-t border-white/[.08] pt-4">
                  <Button variant="ghost" type="button" onClick={closeDialog}>Cancel</Button>
                  <Button type="submit" loading={saving} disabled={saving || !jobForm.companyId}>{saving ? 'Saving…' : dialog.record ? 'Save changes' : 'Save job'}</Button>
                </div>
              </form>
              {!companies.length && <p className="mt-3 text-xs text-amber-200/80">Add a company before saving a job.</p>}
            </DialogContent>
          )}

          {dialog?.kind === 'company' && (
            <DialogContent>
              <DialogTitle kicker="COMPANY" title={dialog.record ? 'Edit company' : 'Add a company'} description="Save organization notes and cultural observations." />
              <form onSubmit={saveCompany} className="mt-6 space-y-4">
                <Field label="Company name" required autoFocus maxLength={120} placeholder="e.g. Stripe, Inc." value={companyForm.name} onChange={event => setCompanyForm({ ...companyForm, name: event.target.value })} />
                <TextArea label="About this company" maxLength={2000} placeholder="Mission, engineering culture, compensation bands…" value={companyForm.description} onChange={event => setCompanyForm({ ...companyForm, description: event.target.value })} />
                <div className="flex justify-end gap-2.5 border-t border-white/[.08] pt-4">
                  <Button variant="ghost" type="button" onClick={closeDialog}>Cancel</Button>
                  <Button type="submit" loading={saving} disabled={saving}>{saving ? 'Saving…' : 'Save company'}</Button>
                </div>
              </form>
            </DialogContent>
          )}

          {dialog?.kind === 'detail' && selectedCompany && (
            <DialogContent className="sm:p-7">
              <DialogTitle kicker="COMPANY PROFILE" title={selectedCompany.name} description={selectedCompany.description || 'No company notes yet.'} icon={<CompanyMark company={selectedCompany} className="size-11 rounded-2xl text-sm" />} />
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => showCompanyDialog(selectedCompany)}><Pencil size={13} /> Edit company</Button>
                <Button variant="danger" size="sm" onClick={() => confirmDeleteCompany(selectedCompany)}><Trash2 size={13} /></Button>
              </div>
              <div className="mt-7 flex items-end justify-between border-b border-white/[.08] pb-3">
                <div>
                  <SectionLabel>FIRST-HAND NOTES</SectionLabel>
                  <h3 className="mt-1 font-display text-base font-bold text-white">Company reviews <span className="ml-1 text-xs font-medium text-white/40">{selectedReviews.length}</span></h3>
                </div>
                <Button size="sm" variant="secondary" onClick={() => { setEditingReview(null); setReviewForm({ ...emptyReview }); }}>
                  <Plus size={13} /> Add review
                </Button>
              </div>
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                {selectedReviews.length ? (
                  selectedReviews.map(review => (
                    <ReviewCard key={review.id} review={review} onEdit={() => editReview(review)} onDelete={() => confirmDeleteReview(review)} />
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/40">
                    No reviews yet. Add a note to remember your interview or culture experience.
                  </div>
                )}
              </div>
              <form onSubmit={saveReview} className="mt-4 space-y-3 border-t border-white/[.08] pt-4">
                <div className="text-xs font-bold text-white/80">{editingReview ? 'Edit review' : 'Add a review'}</div>
                <Field label="Review title" required maxLength={120} placeholder="e.g. Great system design round" value={reviewForm.title} onChange={event => setReviewForm({ ...reviewForm, title: event.target.value })} />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-white/75">Rating</label>
                  <div className="flex items-center gap-1.5 py-1">
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const active = Number(reviewForm.rating) >= starVal;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewForm({ ...reviewForm, rating: String(starVal) })}
                          className="rounded p-1 text-amber-300 hover:scale-110 transition"
                          aria-label={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                        >
                          <Star size={18} fill={active ? 'currentColor' : 'transparent'} className={active ? '' : 'text-white/20'} />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-medium text-white/50">
                      {reviewForm.rating === '5' ? 'Excellent' : reviewForm.rating === '4' ? 'Good' : reviewForm.rating === '3' ? 'Average' : reviewForm.rating === '2' ? 'Below Average' : 'Poor'}
                    </span>
                  </div>
                </div>
                <TextArea label="Your notes" required maxLength={1500} placeholder="What stood out about the interview or team?" value={reviewForm.description} onChange={event => setReviewForm({ ...reviewForm, description: event.target.value })} />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" type="button" onClick={() => { setEditingReview(null); setReviewForm({ ...emptyReview }); }}>Clear</Button>
                  <Button type="submit" loading={saving} disabled={saving || !reviewForm.rating}>{saving ? 'Saving…' : editingReview ? 'Update review' : 'Save review'}</Button>
                </div>
              </form>
            </DialogContent>
          )}
        </Dialog>

        {/* Confirmation Modal (Apple Glass Alert) */}
        <Dialog open={Boolean(confirmDialog)} onOpenChange={open => !open && setConfirmDialog(null)}>
          <DialogContent className="max-w-[440px] p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-rose-300/20 bg-rose-500/10 text-rose-200 shadow-[inset_0_1px_0_rgba(255,100,100,.15)]">
                <Trash2 size={20} />
              </div>
              <div>
                <PrimitiveDialogTitle className="font-display text-base font-bold text-white">{confirmDialog?.title}</PrimitiveDialogTitle>
                <PrimitiveDialogDescription className="mt-1.5 text-xs leading-relaxed text-white/50">
                  {confirmDialog?.message}
                </PrimitiveDialogDescription>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <Button variant="ghost" size="sm" onClick={() => setConfirmDialog(null)}>Cancel</Button>
              <Button
                variant="danger"
                size="sm"
                loading={saving}
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await confirmDialog?.action();
                    setConfirmDialog(null);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {confirmDialog?.confirmText || 'Delete'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Toaster theme={themeMode} position="bottom-right" richColors toastOptions={{ className: 'orbit-toast' }} />
      </div>
    </ThemeProvider>
  );
}

function DialogTitle({ kicker, title, description, icon }) {
  return (
    <div className="pr-7">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <SectionLabel>{kicker}</SectionLabel>
          <PrimitiveDialogTitle className="mt-1.5 font-display text-xl font-bold tracking-[-.6px]">{title}</PrimitiveDialogTitle>
          <PrimitiveDialogDescription className="mt-1.5 text-xs leading-relaxed text-white/45">{description}</PrimitiveDialogDescription>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, caption, icon: Icon, accent, index }) {
  const tones = {
    violet: 'text-violet-200 bg-violet-400/[.12] border-violet-300/[.2]',
    cyan: 'text-cyan-200 bg-cyan-400/[.12] border-cyan-300/[.2]',
    amber: 'text-amber-200 bg-amber-400/[.12] border-amber-300/[.2]'
  };
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="will-change-transform"
    >
      <Card className="stat-card group relative overflow-hidden p-4 sm:p-5">
        <div className={cx('mb-5 grid size-8 place-items-center rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,.2)]', tones[accent])}>
          <Icon size={15} />
        </div>
        <div className="font-display text-[30px] font-bold leading-none tracking-[-1px]">
          <AnimatedNumber value={value} />
        </div>
        <div className="mt-2 text-[11px] font-semibold text-white/80">{label}</div>
        <div className="mt-1 text-[10px] text-white/40">{caption}</div>
        <div className={cx('stat-aurora', `aurora-${accent}`)} />
        <ArrowUpRight className="absolute right-4 top-4 size-3.5 text-white/25 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white/60" />
      </Card>
    </motion.div>
  );
}

function SkeletonCard() {
  return (
    <Card className="skeleton min-h-[160px] p-5">
      <div className="size-8 rounded-xl bg-white/10" />
      <div className="mt-5 h-7 w-12 rounded bg-white/10" />
      <div className="mt-2 h-3 w-28 rounded bg-white/10" />
      <div className="mt-1 h-2.5 w-36 rounded bg-white/5" />
    </Card>
  );
}

function SkeletonJobRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="size-9 rounded-xl bg-white/10" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3 w-40 rounded bg-white/10" />
        <div className="h-2.5 w-24 rounded bg-white/5" />
      </div>
      <div className="hidden h-3 w-20 rounded bg-white/5 sm:block" />
    </div>
  );
}

function SkeletonCompanyTile() {
  return (
    <div className="skeleton rounded-[18px] border border-white/10 p-5">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-white/10" />
        <div className="space-y-1.5">
          <div className="h-3 w-28 rounded bg-white/10" />
          <div className="h-2 w-16 rounded bg-white/5" />
        </div>
      </div>
      <div className="mt-4 space-y-1">
        <div className="h-2.5 w-full rounded bg-white/5" />
        <div className="h-2.5 w-3/4 rounded bg-white/5" />
      </div>
    </div>
  );
}

function PageHeading({ kicker, title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <SectionLabel>{kicker}</SectionLabel>
        <h1 className="mt-2 font-display text-[32px] font-bold tracking-[-1.3px] text-white sm:text-[38px]">{title}</h1>
        <p className="mt-2 text-sm text-white/50">{description}</p>
      </div>
      {action}
    </div>
  );
}

function JobRow({ job, company, index, onEdit, onDelete }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: Math.min(index * 0.03, 0.15), duration: 0.18 }}
      className="job-row group flex min-w-0 items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5"
    >
      <CompanyMark company={company} className="size-9 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold text-white/90">{job.title || 'Untitled role'}</div>
        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[10px] text-white/40">
          <span className="truncate">{company?.name || 'Unknown company'}</span>
          {job.location && (
            <>
              <span className="text-white/20">·</span>
              <MapPin size={10} className="shrink-0" />
              <span className="truncate">{job.location}</span>
            </>
          )}
        </div>
        {job.description && <div className="mt-1 hidden truncate text-[10px] text-white/30 md:block">{job.description}</div>}
      </div>
      <div className="hidden min-w-[135px] text-right text-[10px] font-medium text-white/60 sm:block">
        {formatSalary(job)}
      </div>
      <div className="job-actions flex gap-1">
        <Tooltip title="Edit role" arrow>
          <IconButton aria-label="Edit job" onClick={onEdit} size="small" sx={{ color: 'rgba(255,255,255,.6)', width: 30, height: 30, '&:hover': { color: '#d5d2ff', bgcolor: 'rgba(172,161,255,.12)' } }}>
            <Pencil size={13} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete role" arrow>
          <IconButton aria-label="Delete job" onClick={onDelete} size="small" sx={{ color: 'rgba(255,255,255,.4)', width: 30, height: 30, '&:hover': { color: '#ff9b9b', bgcolor: 'rgba(255,100,100,.1)' } }}>
            <Trash2 size={13} />
          </IconButton>
        </Tooltip>
      </div>
    </motion.article>
  );
}

function CompanyGrid({ companies, jobs, reviews, onSelect, onAdd, loading = false, large = false }) {
  const reduceMotion = useReducedMotion();
  if (loading) {
    return (
      <div className={cx('grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3', large && 'xl:grid-cols-3')}>
        <SkeletonCompanyTile />
        <SkeletonCompanyTile />
        <SkeletonCompanyTile />
      </div>
    );
  }
  if (!companies.length) {
    return (
      <Card className="p-2">
        <EmptyState icon={Building2} title="Your company list is ready" description="FAANG companies are added automatically. Add another company whenever you like." action="Add a company" onAction={onAdd} />
      </Card>
    );
  }
  return (
    <div className={cx('grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3', large && 'xl:grid-cols-3')}>
      {companies.map((company, index) => {
        const jobCount = jobs.filter(job => String((job.company || {}).id ?? job.companyId) === String(company.id)).length;
        const reviewCount = reviews.filter(review => String(review.companyId) === String(company.id)).length;
        return (
          <motion.button
            key={company.id}
            onClick={() => onSelect(company)}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.03, 0.12), duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="company-tile text-left select-none"
          >
            <div className="flex items-center gap-3">
              <CompanyMark company={company} className={large ? 'size-11' : ''} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-white/85">{company.name}</div>
                <div className="mt-1 text-[10px] text-white/40">{jobCount} {jobCount === 1 ? 'opportunity' : 'opportunities'}</div>
              </div>
              <ArrowUpRight size={14} className="text-white/25 transition group-hover:text-violet-200" />
            </div>
            <p className="mt-4 line-clamp-2 min-h-8 text-[10px] leading-relaxed text-white/45">
              {company.description || 'No company notes yet. Add details to remember.'}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-white/[.07] pt-3 text-[9px] text-white/40">
              <span>{reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}</span>
              <span className="font-semibold text-violet-200/80">Explore profile <ArrowRight size={10} className="ml-1 inline" /></span>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}

function ReviewCard({ review, onEdit, onDelete }) {
  const rating = Math.max(0, Math.min(5, Number(review.rating) || 0));
  return (
    <article className="rounded-xl border border-white/[.08] bg-white/[.03] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-white/85">{review.title || 'Company review'}</div>
          <div className="mt-1 flex gap-0.5 text-amber-300">
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={11} fill={index < rating ? 'currentColor' : 'transparent'} className={index < rating ? '' : 'text-white/20'} />
            ))}
          </div>
        </div>
        <div className="flex gap-1">
          <button aria-label="Edit review" onClick={onEdit} className="rounded-md p-1.5 text-white/40 hover:bg-white/[.08] hover:text-white transition"><Pencil size={12} /></button>
          <button aria-label="Delete review" onClick={onDelete} className="rounded-md p-1.5 text-white/40 hover:bg-rose-400/15 hover:text-rose-200 transition"><Trash2 size={12} /></button>
        </div>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-white/55">{review.description}</p>
    </article>
  );
}

function EmptyState({ icon: Icon, title, description, action, onAction }) {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto grid size-11 place-items-center rounded-2xl border border-violet-200/15 bg-violet-200/[.08] text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,.2)]">
        <Icon size={18} />
      </div>
      <h3 className="mt-4 font-display text-sm font-bold text-white/85">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-[11px] leading-relaxed text-white/45">{description}</p>
      <Button variant="secondary" size="sm" className="mt-4" onClick={onAction}>{action} <ArrowRight size={12} /></Button>
    </div>
  );
}

export default App;
