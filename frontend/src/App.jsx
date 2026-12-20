import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Toaster, toast } from 'sonner';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  FileText,
  MapPin,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Sun,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { Button } from './components/ui/button.jsx';
import { Card } from './components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription as PrimitiveDialogDescription, DialogTitle as PrimitiveDialogTitle } from './components/ui/dialog.jsx';
import { Select } from './components/ui/select.jsx';
import { useAccessibleFormValidation } from './lib/formValidation.js';

const FAANG_COMPANIES = [
  { name: 'Meta', description: 'Global technology company building technologies that help people connect and find communities.' },
  { name: 'Apple', description: 'Consumer technology and software company known for hardware craftsmanship, macOS, and iOS.' },
  { name: 'Amazon', description: 'Cloud computing leader (AWS) and global customer-centric e-commerce enterprise.' },
  { name: 'Netflix', description: 'World-leading streaming entertainment service pioneering high-scale microservice architecture.' },
  { name: 'Google', description: 'Alphabet technology conglomerate organizing world information and powering Gemini AI.' },
];

const JOB_CATEGORIES = ['All', 'Remote', 'Hybrid', 'Engineering', 'Design'];
const EMPTY_JOB = { title: '', companyId: '', location: '', minSalary: '', maxSalary: '', description: '' };
const EMPTY_COMPANY = { name: '', description: '' };
const EMPTY_REVIEW = { title: '', rating: '5', description: '' };
const COMPANY_TONES = ['tone-violet', 'tone-emerald', 'tone-amber', 'tone-cyan', 'tone-rose'];

const RATING_LABELS = {
  '5': 'Excellent',
  '4': 'Good',
  '3': 'Average',
  '2': 'Below average',
  '1': 'Poor',
};

const cx = (...values) => values.filter(Boolean).join(' ');
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
const formatSalary = (job) => [job.minSalary, job.maxSalary].filter(Boolean).join(' – ') || 'Compensation not listed';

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
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

function readStoredColorScheme() {
  try {
    const stored = localStorage.getItem('color-scheme');
    if (stored === 'light' || stored === 'dark') return stored;
    const legacy = localStorage.getItem('orbit-theme');
    if (legacy === 'light' || legacy === 'dark') {
      localStorage.setItem('color-scheme', legacy);
      localStorage.removeItem('orbit-theme');
      return legacy;
    }
  } catch {
    // Storage unavailable (e.g. privacy mode)
  }
  return null;
}

function getSystemPrefersDark() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

function syncDocumentColorScheme(override) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', override ?? 'light dark');
}

function getCompanyRating(company, companyReviews) {
  if (companyReviews.length) {
    const valid = companyReviews.map((review) => Number(review.rating)).filter((num) => Number.isFinite(num) && num > 0);
    if (valid.length) return valid.reduce((sum, num) => sum + num, 0) / valid.length;
  }
  const storedRating = Number(company?.rating);
  return Number.isFinite(storedRating) && storedRating > 0 ? storedRating : null;
}

function CompanyMark({ company, className = '' }) {
  const tone = COMPANY_TONES[Math.abs(Number(company?.id || 0)) % COMPANY_TONES.length];
  return (
    <span
      aria-hidden="true"
      className={cx(
        'grid size-10 shrink-0 place-items-center rounded-[13px] border font-display text-xs font-bold shadow-[var(--glass-highlight-sm)] select-none',
        tone,
        className
      )}
    >
      {initials(company?.name)}
    </span>
  );
}

function SectionLabel({ children, className }) {
  return (
    <div className={cx('text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]', className)}>
      {children}
    </div>
  );
}

function FieldError({ id, message }) {
  return (
    <div id={id} className="field-error">
      <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
      <span>
        <span className="visually-hidden">Error: </span>
        {message}
      </span>
    </div>
  );
}

function Field({ label, id, name, required, errorText, className, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const errorId = errorText ? `${fieldId}-error` : undefined;
  return (
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={fieldId} className="block text-sm font-semibold text-[var(--text-secondary)]">
        {label}
        {required && <span aria-hidden="true" className="ms-1 text-[var(--danger-text)]">*</span>}
      </label>
      <input
        id={fieldId}
        name={name || fieldId}
        required={required}
        data-error={errorId}
        className="field-control"
        {...props}
      />
      {errorText && <FieldError id={errorId} message={errorText} />}
    </div>
  );
}

function TextArea({ label, id, name, required, errorText, className, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const errorId = errorText ? `${fieldId}-error` : undefined;
  return (
    <div className={cx('space-y-1.5', className)}>
      <label htmlFor={fieldId} className="block text-sm font-semibold text-[var(--text-secondary)]">
        {label}
        {required && <span aria-hidden="true" className="ms-1 text-[var(--danger-text)]">*</span>}
      </label>
      <textarea
        id={fieldId}
        name={name || fieldId}
        required={required}
        data-error={errorId}
        className="field-control leading-relaxed"
        {...props}
      />
      {errorText && <FieldError id={errorId} message={errorText} />}
    </div>
  );
}

function RatingBadge({ rating, count }) {
  if (rating === null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
        <Star size={12} aria-hidden="true" />
        <span>Unrated</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning-border)] bg-[var(--warning-bg)] px-2 py-0.5 text-xs font-bold text-[var(--star-active)] tabular-nums">
      <Star size={12} fill="currentColor" aria-hidden="true" />
      <span>{rating.toFixed(1)}</span>
      {typeof count === 'number' && <span className="font-medium text-[var(--text-muted)]">({count})</span>}
    </span>
  );
}

function App() {
  const didLoad = useRef(false);
  const searchInputRef = useRef(null);
  const viewHeadingRef = useRef(null);
  const jobFormRef = useRef(null);
  const companyFormRef = useRef(null);
  const reviewFormRef = useRef(null);

  const [storedScheme, setStoredScheme] = useState(readStoredColorScheme);
  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);
  const [view, setView] = useState(() => {
    const hash = location.hash.replace('#', '');
    return ['dashboard', 'jobs', 'companies'].includes(hash) ? hash : 'dashboard';
  });

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [apiStatus, setApiStatus] = useState('loading');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [jobSort, setJobSort] = useState('newest');
  const [companySearch, setCompanySearch] = useState('');
  const [companySort, setCompanySort] = useState('name');

  const [dialog, setDialog] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [jobForm, setJobForm] = useState(EMPTY_JOB);
  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY);
  const [reviewForm, setReviewForm] = useState(EMPTY_REVIEW);
  const [editingReview, setEditingReview] = useState(null);
  const [reviewFormResetSeq, setReviewFormResetSeq] = useState(0);
  const [saving, setSaving] = useState(false);

  const resolvedTheme = storedScheme ?? (systemDark ? 'dark' : 'light');

  const { announcerRef: jobAnnouncerRef } = useAccessibleFormValidation(
    jobFormRef,
    `${dialogOpen}-${dialog?.kind}-${jobForm.id ?? 'new'}`
  );
  const { announcerRef: companyAnnouncerRef } = useAccessibleFormValidation(
    companyFormRef,
    `${dialogOpen}-${dialog?.kind}-${companyForm.id ?? 'new'}`
  );
  const { announcerRef: reviewAnnouncerRef } = useAccessibleFormValidation(
    reviewFormRef,
    `${dialogOpen}-${dialog?.kind}-${dialog?.record?.id ?? 'none'}-${editingReview?.id ?? 'new'}-${reviewFormResetSeq}`
  );

  // Sync <meta name="color-scheme">, <meta name="theme-color">, and system media/storage listeners
  useEffect(() => {
    syncDocumentColorScheme(storedScheme);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', resolvedTheme === 'light' ? '#eef3fc' : '#060916');
    }
  }, [storedScheme, resolvedTheme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const onSystemChange = (event) => setSystemDark(event.matches);
    media.addEventListener('change', onSystemChange);

    const onStorage = (event) => {
      if (event.key === 'color-scheme' || event.key === null) {
        setStoredScheme(readStoredColorScheme());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      media.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleTheme = () => {
    const currentSystem = systemDark ? 'dark' : 'light';
    const target = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (target !== currentSystem) {
      try {
        localStorage.setItem('color-scheme', target);
      } catch {
        // Ignore storage write failure
      }
      setStoredScheme(target);
      syncDocumentColorScheme(target);
    } else {
      try {
        localStorage.removeItem('color-scheme');
      } catch {
        // Ignore storage remove failure
      }
      setStoredScheme(null);
      syncDocumentColorScheme(null);
    }
  };

  // Document title per active view (MWG accessibility)
  useEffect(() => {
    const titles = {
      dashboard: 'Overview · Orbit Job Ecosystem',
      jobs: 'Job Board · Orbit Job Ecosystem',
      companies: 'Companies · Orbit Job Ecosystem',
    };
    document.title = titles[view] || 'Orbit Job Ecosystem';
  }, [view]);

  const goTo = useCallback((next) => {
    const valid = ['dashboard', 'jobs', 'companies'].includes(next) ? next : 'dashboard';
    if (location.hash !== `#${valid}`) history.replaceState(null, '', `#${valid}`);
    if (valid === view) return;

    const focusHeading = () => {
      requestAnimationFrame(() => viewHeadingRef.current?.focus());
    };

    if (!document.startViewTransition) {
      setView(valid);
      focusHeading();
      return;
    }

    const transition = document.startViewTransition(() => {
      flushSync(() => setView(valid));
    });
    transition.finished.finally(focusHeading);
  }, [view]);

  // Keyboard shortcut: Cmd/Ctrl + K focuses Job Board search; Esc clears active search
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (dialogOpen || confirmOpen) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (view !== 'jobs') goTo('jobs');
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 60);
      }
      if (event.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearch('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, dialogOpen, confirmOpen, goTo]);

  useEffect(() => {
    const updateFromHash = () => {
      const next = location.hash.slice(1) || 'dashboard';
      if (['dashboard', 'jobs', 'companies'].includes(next)) setView(next);
    };
    window.addEventListener('hashchange', updateFromHash);
    return () => window.removeEventListener('hashchange', updateFromHash);
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const loadData = useCallback(async () => {
    setApiStatus('loading');
    setApiError('');
    try {
      let foundCompanies = await api('/companies');
      foundCompanies = Array.isArray(foundCompanies) ? foundCompanies : [];
      const existing = new Set(foundCompanies.map((item) => String(item.name || '').trim().toLowerCase()));
      for (const company of FAANG_COMPANIES) {
        if (!existing.has(company.name.toLowerCase())) {
          await api('/companies', { method: 'POST', body: JSON.stringify(company) });
        }
      }
      const [savedCompanies, savedJobs] = await Promise.all([api('/companies'), api('/jobs')]);
      const companyList = Array.isArray(savedCompanies) ? savedCompanies : [];
      setCompanies(companyList);
      setJobs(Array.isArray(savedJobs) ? savedJobs.filter((job) => job && typeof job === 'object') : []);
      const reviewResponses = await Promise.allSettled(
        companyList.map((company) => api(`/reviews?companyId=${encodeURIComponent(company.id)}`))
      );
      setReviews(
        reviewResponses.flatMap((result, index) =>
          result.status === 'fulfilled' && Array.isArray(result.value)
            ? result.value.map((review) => ({ ...review, companyId: review.companyId ?? companyList[index].id }))
            : []
        )
      );
      setApiStatus('online');
    } catch (error) {
      setCompanies([]);
      setJobs([]);
      setReviews([]);
      setApiStatus('offline');
      setApiError(error.message || 'Gateway unavailable');
      toast.error(`Could not connect to backend microservices. ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!didLoad.current) {
      didLoad.current = true;
      loadData();
    }
  }, [loadData]);

  const companyMap = useMemo(
    () => new Map(companies.map((company) => [String(company.id), company])),
    [companies]
  );

  const linkedCompany = useCallback(
    (job) => job.company || companyMap.get(String(job.companyId)) || null,
    [companyMap]
  );

  const reviewsByCompany = useMemo(() => {
    const grouped = new Map();
    for (const review of reviews) {
      const key = String(review.companyId);
      const list = grouped.get(key) || [];
      list.push(review);
      grouped.set(key, list);
    }
    return grouped;
  }, [reviews]);

  const jobsByCompany = useMemo(() => {
    const grouped = new Map();
    for (const job of jobs) {
      const key = String(job.company?.id ?? job.companyId ?? '');
      if (!key) continue;
      const list = grouped.get(key) || [];
      list.push(job);
      grouped.set(key, list);
    }
    return grouped;
  }, [jobs]);

  const averageEcosystemRating = useMemo(() => {
    const ratings = companies
      .map((company) => getCompanyRating(company, reviewsByCompany.get(String(company.id)) || []))
      .filter((val) => val !== null);
    if (!ratings.length) return null;
    return ratings.reduce((sum, val) => sum + val, 0) / ratings.length;
  }, [companies, reviewsByCompany]);

  const visibleJobs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = jobs.filter((job) => {
      const company = linkedCompany(job);
      if (companyFilter !== 'all' && String(company?.id ?? job.companyId) !== companyFilter) return false;

      const matchesSearch =
        !needle ||
        [job.title, job.description, job.location, company?.name].some((val) =>
          String(val || '').toLowerCase().includes(needle)
        );
      if (!matchesSearch) return false;

      if (activeFilter === 'All') return true;
      if (activeFilter === 'Remote') return (job.location || '').toLowerCase().includes('remote');
      if (activeFilter === 'Hybrid') return (job.location || '').toLowerCase().includes('hybrid');
      if (activeFilter === 'Engineering') return /(engineer|developer|architect|frontend|backend|fullstack|devops)/i.test(job.title || '');
      if (activeFilter === 'Design') return /(design|ui|ux|product design|creative)/i.test(job.title || '');
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (jobSort === 'title') return String(a.title || '').localeCompare(String(b.title || ''));
      if (jobSort === 'company') {
        return String(linkedCompany(a)?.name || '').localeCompare(String(linkedCompany(b)?.name || ''));
      }
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [jobs, search, activeFilter, companyFilter, jobSort, linkedCompany]);

  const visibleCompanies = useMemo(() => {
    const needle = companySearch.trim().toLowerCase();
    const filtered = companies.filter((company) => {
      if (!needle) return true;
      return [company.name, company.description].some((val) => String(val || '').toLowerCase().includes(needle));
    });

    return [...filtered].sort((a, b) => {
      if (companySort === 'rating') {
        const ra = getCompanyRating(a, reviewsByCompany.get(String(a.id)) || []) ?? -1;
        const rb = getCompanyRating(b, reviewsByCompany.get(String(b.id)) || []) ?? -1;
        if (rb !== ra) return rb - ra;
      }
      if (companySort === 'jobs') {
        const ja = (jobsByCompany.get(String(a.id)) || []).length;
        const jb = (jobsByCompany.get(String(b.id)) || []).length;
        if (jb !== ja) return jb - ja;
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [companies, companySearch, companySort, reviewsByCompany, jobsByCompany]);

  const showJobDialog = (jobOrDraft = null) => {
    const isEdit = Boolean(jobOrDraft?.id);
    setJobForm(
      jobOrDraft
        ? {
            title: jobOrDraft.title || '',
            companyId: String(jobOrDraft.company?.id ?? jobOrDraft.companyId ?? ''),
            location: jobOrDraft.location || '',
            minSalary: jobOrDraft.minSalary || '',
            maxSalary: jobOrDraft.maxSalary || '',
            description: jobOrDraft.description || '',
            ...(isEdit ? { id: jobOrDraft.id } : {}),
          }
        : { ...EMPTY_JOB }
    );
    setDialog({ kind: 'job', record: isEdit ? jobOrDraft : null });
    setDialogOpen(true);
  };

  const showJobDetail = (job) => {
    setDialog({ kind: 'jobDetail', record: job });
    setDialogOpen(true);
  };

  const showCompanyDialog = (company = null) => {
    setCompanyForm(
      company ? { name: company.name || '', description: company.description || '', id: company.id } : { ...EMPTY_COMPANY }
    );
    setDialog({ kind: 'company', record: company });
    setDialogOpen(true);
  };

  const showCompanyDetail = (company) => {
    setEditingReview(null);
    setReviewForm({ ...EMPTY_REVIEW });
    setReviewFormResetSeq((seq) => seq + 1);
    setDialog({ kind: 'detail', record: company });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setSaving(false);
  };

  async function saveJob(event) {
    event.preventDefault();
    setSaving(true);
    const { id, ...values } = jobForm;
    const payload = { ...values, companyId: Number(values.companyId) };
    try {
      await api(id ? `/jobs/${encodeURIComponent(id)}` : '/jobs', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      closeDialog();
      await loadData();
      toast.success(id ? 'Job opportunity updated' : 'Job opportunity added to pipeline');
    } catch (error) {
      toast.error(`Could not save the job. ${error.message}`);
      setSaving(false);
    }
  }

  async function saveCompany(event) {
    event.preventDefault();
    setSaving(true);
    const { id, ...payload } = companyForm;
    try {
      await api(id ? `/companies/${encodeURIComponent(id)}` : '/companies', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      closeDialog();
      await loadData();
      toast.success(id ? 'Company profile updated' : 'Company added to radar');
    } catch (error) {
      toast.error(`Could not save the company. ${error.message}`);
      setSaving(false);
    }
  }

  function confirmDeleteJob(job) {
    setConfirmDialog({
      title: 'Delete job opportunity',
      message: `Are you sure you want to remove “${job.title}”? This role will be removed from your active pipeline.`,
      confirmText: 'Delete role',
      action: async () => {
        try {
          await api(`/jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE' });
          if (dialog?.kind === 'jobDetail' && String(dialog.record?.id) === String(job.id)) {
            closeDialog();
          }
          await loadData();
          toast.success('Job deleted successfully');
        } catch (error) {
          toast.error(`Could not delete the job. ${error.message}`);
        }
      },
    });
    setConfirmOpen(true);
  }

  function confirmDeleteCompany(company) {
    setConfirmDialog({
      title: 'Delete company profile',
      message: `Are you sure you want to delete ${company.name}? Linked jobs and insights may become unlinked.`,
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
      },
    });
    setConfirmOpen(true);
  }

  async function saveReview(event) {
    event.preventDefault();
    if (!dialog?.record?.id) return;
    setSaving(true);
    const id = editingReview?.id;
    const payload = { ...reviewForm, rating: Number(reviewForm.rating) || 5, companyId: dialog.record.id };
    try {
      const endpoint = id ? `/reviews/${encodeURIComponent(id)}` : `/reviews?companyId=${encodeURIComponent(dialog.record.id)}`;
      await api(endpoint, { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setEditingReview(null);
      setReviewForm({ ...EMPTY_REVIEW });
      setReviewFormResetSeq((seq) => seq + 1);
      await loadData();
      setSaving(false);
      toast.success(id ? 'Review updated' : 'Insight logged');
    } catch (error) {
      toast.error(`Could not save the review. ${error.message}`);
      setSaving(false);
    }
  }

  function confirmDeleteReview(review) {
    setConfirmDialog({
      title: 'Delete review note',
      message: `Are you sure you want to delete “${review.title || 'this first-hand review'}”?`,
      confirmText: 'Delete review',
      action: async () => {
        try {
          await api(`/reviews/${encodeURIComponent(review.id)}`, { method: 'DELETE' });
          await loadData();
          toast.success('Review deleted');
        } catch (error) {
          toast.error(`Could not delete the review. ${error.message}`);
        }
      },
    });
    setConfirmOpen(true);
  }

  function editReview(review) {
    setEditingReview(review);
    setReviewForm({
      title: review.title || '',
      rating: String(review.rating || '5'),
      description: review.description || '',
    });
  }

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: Sparkles },
    { id: 'jobs', label: 'Job board', icon: BriefcaseBusiness, count: jobs.length },
    { id: 'companies', label: 'Companies', icon: Building2, count: companies.length },
  ];

  const selectedCompany =
    dialog?.kind === 'detail' ? companyMap.get(String(dialog.record?.id)) || dialog.record : null;
  const selectedCompanyReviews = selectedCompany ? reviewsByCompany.get(String(selectedCompany.id)) || [] : [];
  const selectedCompanyJobs = selectedCompany ? jobsByCompany.get(String(selectedCompany.id)) || [] : [];
  const selectedCompanyRating = selectedCompany ? getCompanyRating(selectedCompany, selectedCompanyReviews) : null;

  const selectedJob =
    dialog?.kind === 'jobDetail'
      ? jobs.find((item) => String(item.id) === String(dialog.record?.id)) || dialog.record
      : null;
  const selectedJobCompany = selectedJob ? linkedCompany(selectedJob) : null;
  const selectedJobReviews = selectedJobCompany ? reviewsByCompany.get(String(selectedJobCompany.id)) || [] : [];
  const selectedJobCompanyRating = selectedJobCompany ? getCompanyRating(selectedJobCompany, selectedJobReviews) : null;

  const hasActiveJobFilters = search.trim() !== '' || activeFilter !== 'All' || companyFilter !== 'all';

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Atmospheric Apple mesh wallpaper canvas */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="ambient-base absolute inset-0" />
        <div className="ambient-orb-primary absolute start-[4%] -top-36 h-[560px] w-[660px] rounded-full" />
        <div className="ambient-orb-secondary absolute end-[0%] top-20 h-[520px] w-[580px] rounded-full" />
        <div className="ambient-orb-tertiary absolute bottom-[-6%] start-[38%] h-[460px] w-[540px] rounded-full" />
        <div className="ambient-orb-quaternary absolute bottom-[8%] start-[-6%] h-[440px] w-[500px] rounded-full" />
        <div className="ambient-sheen absolute inset-0" />
        <div className="noise-overlay absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1600px]">
        {/* Desktop Floating Glass Sidebar */}
        <aside className="sidebar-glass orbit-scroll sticky top-4 my-4 ms-4 hidden h-[calc(100dvh-2rem)] w-[264px] shrink-0 flex-col overflow-y-auto rounded-[28px] px-4 py-6 lg:flex">
          <a
            className="mb-9 flex items-center gap-3 rounded-xl px-2 py-1 focus-visible:outline-2"
            href="#dashboard"
            onClick={(event) => {
              event.preventDefault();
              goTo('dashboard');
            }}
            aria-label="Orbit home"
          >
            <span className="brand-symbol" aria-hidden="true">
              <span />
            </span>
            <span className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              orbit<span className="text-[var(--accent)]">.</span>
            </span>
          </a>

          <SectionLabel className="mb-3 px-3">Workspace</SectionLabel>
          <nav className="grid gap-1.5" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cx('nav-item', isActive && 'nav-item-active')}
                >
                  <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="ms-auto rounded-full border border-[var(--border-subtle)] bg-[var(--surface-pill)] px-2 py-0.5 text-xs font-semibold text-[var(--text-muted)] shadow-[var(--glass-highlight-sm)] tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto space-y-5">
            <div className="sidebar-note relative overflow-hidden rounded-2xl p-4">
              <div className="tone-violet mb-3 grid size-8 place-items-center rounded-xl border">
                <Sparkles size={15} aria-hidden="true" />
              </div>
              <div className="text-sm font-bold text-[var(--text-primary)]">Keep momentum</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                Track roles, company ratings, and interview notes across your microservices cluster.
              </p>
              <button
                type="button"
                className="mt-3 inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-[var(--accent-text)] transition hover:underline"
                onClick={() => showJobDialog()}
              >
                Add an opportunity <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="glass-subcard grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold text-[var(--text-secondary)]">
                JD
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">Engineering Candidate</div>
                <div className="truncate text-xs text-[var(--text-muted)]">Spring Microservices MS</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Floating Frosted Glass Header */}
          <div className="topbar-scrim sticky top-0 z-20 px-4 pt-3.5 pb-1.5 sm:px-8 lg:px-10">
            <header className="topbar-glass flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-2 sm:px-5">
              <div className="flex items-center gap-2.5">
                <a
                  href="#dashboard"
                  onClick={(event) => {
                    event.preventDefault();
                    goTo('dashboard');
                  }}
                  className="flex items-center gap-2 lg:hidden"
                  aria-label="Orbit home"
                >
                  <span className="brand-symbol size-7 rounded-[10px]" aria-hidden="true">
                    <span />
                  </span>
                  <span className="font-display text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                    orbit<span className="text-[var(--accent)]">.</span>
                  </span>
                </a>
                <span className="hidden font-display text-xs font-bold text-[var(--text-muted)] lg:inline">Workspace</span>
                <ChevronRight size={14} className="text-[var(--text-muted)]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {view === 'dashboard' ? 'Overview' : view === 'jobs' ? 'Job board' : 'Companies'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={cx(
                    'status-badge hidden sm:inline-flex',
                    apiStatus === 'online' ? 'status-online' : apiStatus === 'offline' ? 'status-offline' : 'status-loading'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'size-1.5 rounded-full bg-current',
                      apiStatus === 'loading' && 'animate-pulse'
                    )}
                  />
                  {apiStatus === 'online' ? 'Cluster Online' : apiStatus === 'offline' ? 'API Offline' : 'Connecting'}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={toggleTheme}
                  aria-label={resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
                  className="gap-1.5"
                >
                  {resolvedTheme === 'dark' ? (
                    <Sun size={14} aria-hidden="true" />
                  ) : (
                    <Moon size={14} aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="icon"
                  onClick={loadData}
                  aria-label="Refresh cluster data"
                >
                  <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
                </Button>
              </div>
            </header>
          </div>

          {/* Mobile Segmented Glass Navigation */}
          <nav aria-label="Mobile" className="px-4 pt-2 sm:px-8 lg:hidden">
            <div className="glass-tray grid grid-cols-3 gap-1 rounded-2xl p-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cx('mobile-nav', isActive && 'mobile-nav-active')}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {loading && (
            <div className="px-4 pt-1 sm:px-8 lg:px-10">
              <progress aria-label="Loading workspace data" className="orbit-progress" />
            </div>
          )}

          <main id="main-content" className="view-stage min-w-0 flex-1 px-5 pb-12 pt-5 sm:px-8 sm:pt-6 lg:px-10">
            {apiStatus === 'offline' && !loading && (
              <div
                role="alert"
                className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)] backdrop-blur-md shadow-[var(--glass-highlight-sm)]"
              >
                <div className="flex items-center gap-2.5">
                  <WifiOff size={17} aria-hidden="true" className="shrink-0" />
                  <div>
                    <span className="font-semibold">Backend microservices unreachable.</span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      Ensure API Gateway (<code>:8084</code>), Eureka, and domain services are running. {apiError}
                    </span>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={loadData}>
                  <RefreshCw size={13} aria-hidden="true" /> Retry connection
                </Button>
              </div>
            )}

            {view === 'dashboard' && (
              <>
                <section className="hero-panel relative isolate overflow-hidden rounded-[28px] px-6 py-7 sm:px-9 sm:py-9">
                  <div className="hero-noise absolute inset-0 -z-10" aria-hidden="true" />
                  <div className="hero-glow absolute -end-10 -top-36 -z-10 size-[420px] rounded-full" aria-hidden="true" />
                  <div className="orbit-ring end-14 top-10 hidden sm:block" aria-hidden="true" />

                  <div className="relative max-w-[660px]">
                    <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-bold tracking-wider text-[var(--accent-text)] shadow-[var(--glass-highlight-sm)]">
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                      <span>ENTERPRISE PIPELINE ARCHITECTURE</span>
                    </div>
                    <h1 id="view-heading" tabIndex={-1} className="hero-title max-w-[620px] font-display font-bold text-[var(--text-primary)] outline-none">
                      {greeting}, <span className="gradient-text">good things are in motion.</span>
                    </h1>
                    <p className="mt-3 max-w-[54ch] text-sm leading-6 text-[var(--text-secondary)] sm:text-base">
                      High-velocity application tracking powered by JobMS, CompanyMS, and ReviewMS microservices connected via Spring Cloud Gateway.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <Button onClick={() => showJobDialog()}>
                        <Plus size={16} aria-hidden="true" /> Add an opportunity
                      </Button>
                      <Button variant="ghost" onClick={() => goTo('jobs')}>
                        Explore pipeline <ArrowRight size={15} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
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
                      <StatCard
                        label="Tracked opportunities"
                        value={jobs.length}
                        caption="Active positions in pipeline"
                        icon={BriefcaseBusiness}
                        tone="violet"
                        aurora="aurora-violet"
                        onClick={() => goTo('jobs')}
                      />
                      <StatCard
                        label="Companies on radar"
                        value={companies.length}
                        caption="Organizations in database"
                        icon={Building2}
                        tone="cyan"
                        aurora="aurora-cyan"
                        onClick={() => goTo('companies')}
                      />
                      <StatCard
                        label="First-hand insights"
                        value={reviews.length}
                        caption={
                          averageEcosystemRating !== null
                            ? `Avg ${averageEcosystemRating.toFixed(1)} ★ across rated companies`
                            : 'Interview & culture notes'
                        }
                        icon={FileText}
                        tone="amber"
                        aurora="aurora-amber"
                        onClick={() => goTo('companies')}
                      />
                    </>
                  )}
                </div>

                <section className="scroll-reveal mt-10">
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <SectionLabel>Active shortlist</SectionLabel>
                      <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                        Recent opportunities
                      </h2>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => goTo('jobs')}>
                      View all ({jobs.length}) <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </div>
                  <Card className="overflow-hidden">
                    {loading ? (
                      <div className="divide-y divide-[var(--border-subtle)]">
                        <SkeletonJobRow />
                        <SkeletonJobRow />
                        <SkeletonJobRow />
                      </div>
                    ) : jobs.length ? (
                      <ul className="divide-y divide-[var(--border-subtle)]">
                        {jobs.slice(0, 5).map((job) => (
                          <JobRow
                            key={job.id}
                            job={job}
                            company={linkedCompany(job)}
                            onView={() => showJobDetail(job)}
                            onEdit={() => showJobDialog(job)}
                            onDelete={() => confirmDeleteJob(job)}
                          />
                        ))}
                      </ul>
                    ) : (
                      <EmptyState
                        icon={BriefcaseBusiness}
                        title="Your next opportunity starts here"
                        description="Add a role to start building an industry-grade shortlist."
                        action="Add your first job"
                        onAction={() => showJobDialog()}
                      />
                    )}
                  </Card>
                </section>

                <section className="scroll-reveal mt-9">
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <SectionLabel>On your radar</SectionLabel>
                      <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                        Companies to know
                      </h2>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => goTo('companies')}>
                      Browse all ({companies.length}) <ArrowRight size={14} aria-hidden="true" />
                    </Button>
                  </div>
                  <CompanyGrid
                    companies={companies.slice(0, 3)}
                    jobsByCompany={jobsByCompany}
                    reviewsByCompany={reviewsByCompany}
                    onSelect={showCompanyDetail}
                    onAdd={() => showCompanyDialog()}
                    loading={loading}
                  />
                </section>
              </>
            )}

            {view === 'jobs' && (
              <>
                <PageHeading
                  kicker="Opportunity pipeline"
                  title="Your job board"
                  description="Every role tracked across your distributed microservices."
                  headingRef={viewHeadingRef}
                  action={
                    <Button onClick={() => showJobDialog()}>
                      <Plus size={16} aria-hidden="true" /> Add a job
                    </Button>
                  }
                />

                <search aria-label="Filter job opportunities" className="mt-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                      <label className="search-control">
                        <Search size={16} aria-hidden="true" className="shrink-0" />
                        <input
                          ref={searchInputRef}
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.nativeEvent?.isComposing || event.keyCode === 229) return;
                            if (event.key === 'Enter') event.preventDefault();
                          }}
                          placeholder="Search roles, companies, locations…"
                          aria-label="Search job opportunities"
                        />
                        {search ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch('');
                              searchInputRef.current?.focus();
                            }}
                            className="grid min-h-7 min-w-7 place-items-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                            aria-label="Clear search text"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        ) : (
                          <kbd aria-hidden="true">⌘K</kbd>
                        )}
                      </label>

                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        <label htmlFor="filter-company" className="visually-hidden">
                          Filter by company
                        </label>
                        <Select
                          id="filter-company"
                          value={companyFilter}
                          onValueChange={setCompanyFilter}
                          placeholder={null}
                          className="min-w-[140px] flex-1 sm:w-auto sm:flex-none"
                          items={[
                            { value: 'all', label: 'All companies' },
                            ...companies.map((company) => ({ value: String(company.id), label: company.name })),
                          ]}
                        />

                        <label htmlFor="sort-jobs" className="visually-hidden">
                          Sort jobs
                        </label>
                        <Select
                          id="sort-jobs"
                          value={jobSort}
                          onValueChange={setJobSort}
                          placeholder={null}
                          className="min-w-[130px] flex-1 sm:w-auto sm:flex-none"
                          items={[
                            { value: 'newest', label: 'Newest first' },
                            { value: 'title', label: 'Title A–Z' },
                            { value: 'company', label: 'Company A–Z' },
                          ]}
                        />
                      </div>
                    </div>

                    <div className="pt-0.5 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                      {visibleJobs.length} {visibleJobs.length === 1 ? 'role matches' : 'roles match'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="glass-tray inline-flex flex-wrap items-center gap-1 rounded-2xl p-1 sm:rounded-full" role="group" aria-label="Category filters">
                      {JOB_CATEGORIES.map((tag) => {
                        const active = activeFilter === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setActiveFilter(tag)}
                            className={cx(
                              'min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition',
                              active
                                ? 'border-[var(--border-glass)] bg-[var(--surface-pill)] text-[var(--accent-text)] shadow-[var(--glass-highlight-sm),var(--shadow-pill)]'
                                : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                            )}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    {hasActiveJobFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setActiveFilter('All');
                          setCompanyFilter('all');
                        }}
                        className="ms-1 min-h-8 rounded-full px-2.5 text-xs font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </search>

                <Card className="mt-4 overflow-hidden">
                  {loading ? (
                    <div className="divide-y divide-[var(--border-subtle)]">
                      <SkeletonJobRow />
                      <SkeletonJobRow />
                      <SkeletonJobRow />
                      <SkeletonJobRow />
                    </div>
                  ) : visibleJobs.length ? (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {visibleJobs.map((job) => (
                        <JobRow
                          key={job.id}
                          job={job}
                          company={linkedCompany(job)}
                          onView={() => showJobDetail(job)}
                          onEdit={() => showJobDialog(job)}
                          onDelete={() => confirmDeleteJob(job)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <EmptyState
                      icon={Search}
                      title={jobs.length ? 'No matching roles' : 'Your shortlist is waiting'}
                      description={
                        jobs.length
                          ? 'Try another search term or clear the active filter.'
                          : 'Add the roles you want to keep close.'
                      }
                      action={jobs.length ? 'Clear filters' : 'Add a job'}
                      onAction={() => {
                        if (jobs.length) {
                          setSearch('');
                          setActiveFilter('All');
                          setCompanyFilter('all');
                        } else {
                          showJobDialog();
                        }
                      }}
                    />
                  )}
                </Card>
              </>
            )}

            {view === 'companies' && (
              <>
                <PageHeading
                  kicker="Organization profiles"
                  title="Companies"
                  description="Context, cultures, open opportunities, and ratings across prospective employers."
                  headingRef={viewHeadingRef}
                  action={
                    <Button onClick={() => showCompanyDialog()}>
                      <Plus size={16} aria-hidden="true" /> Add a company
                    </Button>
                  }
                />

                <search aria-label="Filter companies" className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                    <label className="search-control">
                      <Search size={16} aria-hidden="true" className="shrink-0" />
                      <input
                        type="search"
                        value={companySearch}
                        onChange={(event) => setCompanySearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.nativeEvent?.isComposing || event.keyCode === 229) return;
                          if (event.key === 'Enter') event.preventDefault();
                        }}
                        placeholder="Search companies or notes…"
                        aria-label="Search companies"
                      />
                      {companySearch && (
                        <button
                          type="button"
                          onClick={() => setCompanySearch('')}
                          className="grid min-h-7 min-w-7 place-items-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                          aria-label="Clear company search"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      )}
                    </label>
                    <label htmlFor="sort-companies" className="visually-hidden">
                      Sort companies
                    </label>
                    <Select
                      id="sort-companies"
                      value={companySort}
                      onValueChange={setCompanySort}
                      placeholder={null}
                      className="w-auto min-w-[170px]"
                      items={[
                        { value: 'name', label: 'Name A–Z' },
                        { value: 'rating', label: 'Highest rated' },
                        { value: 'jobs', label: 'Most opportunities' },
                      ]}
                    />
                  </div>
                  <div className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    {visibleCompanies.length} {visibleCompanies.length === 1 ? 'company' : 'companies'}
                  </div>
                </search>

                <div className="mt-5">
                  <CompanyGrid
                    companies={visibleCompanies}
                    jobsByCompany={jobsByCompany}
                    reviewsByCompany={reviewsByCompany}
                    onSelect={showCompanyDetail}
                    onAdd={() => {
                      if (companySearch) setCompanySearch('');
                      else showCompanyDialog();
                    }}
                    emptyActionLabel={companySearch ? 'Clear search' : undefined}
                    loading={loading}
                    large
                  />
                </div>
              </>
            )}
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-5 py-5 text-xs text-[var(--text-muted)] sm:px-8 lg:px-10">
            <span>JobApplicationMS Distributed Ecosystem · Spring Cloud & React 19</span>
            <span className="font-display font-bold tracking-wide text-[var(--text-secondary)]">
              ORBIT <span className="text-[var(--accent)]" aria-hidden="true">✦</span>
            </span>
          </footer>
        </div>
      </div>

      {/* Primary Modal Dialog: Job Form, Job Details, Company Form, Company Profile */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className={dialog?.kind === 'detail' ? 'sm:p-7' : undefined}>
          {dialog?.kind === 'job' && (
            <>
              <ModalHeader
                kicker="Opportunity"
                title={dialog.record ? 'Edit job' : 'Add a job'}
                description="Keep the role details handy while you explore."
              />
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Fields marked <span aria-hidden="true" className="text-[var(--danger-text)]">*</span> are required.
              </p>
              <form ref={jobFormRef} onSubmit={saveJob} className="mt-2.5 space-y-3">
                <div ref={jobAnnouncerRef} aria-live="polite" className="visually-hidden" />
                <Field
                  label="Job title"
                  name="title"
                  required
                  autoFocus
                  maxLength={120}
                  placeholder="e.g. Senior Backend Engineer"
                  errorText="Job title is required."
                  value={jobForm.title}
                  onChange={(event) => setJobForm({ ...jobForm, title: event.target.value })}
                />
                <div className="space-y-1.5">
                  <label htmlFor="job-company-select" className="block text-sm font-semibold text-[var(--text-secondary)]">
                    Company <span aria-hidden="true" className="text-[var(--danger-text)]">*</span>
                  </label>
                  <Select
                    id="job-company-select"
                    name="companyId"
                    required
                    data-error="job-company-error"
                    value={jobForm.companyId}
                    onValueChange={(companyId) => setJobForm({ ...jobForm, companyId })}
                    placeholder="Choose a company"
                    items={companies.map((company) => ({ value: company.id, label: company.name }))}
                  />
                  <FieldError id="job-company-error" message="Please choose a company." />
                </div>
                <Field
                  label="Location"
                  name="location"
                  maxLength={120}
                  placeholder="e.g. Bengaluru · Hybrid"
                  value={jobForm.location}
                  onChange={(event) => setJobForm({ ...jobForm, location: event.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Minimum salary"
                    name="minSalary"
                    maxLength={40}
                    placeholder="e.g. ₹24 LPA"
                    value={jobForm.minSalary}
                    onChange={(event) => setJobForm({ ...jobForm, minSalary: event.target.value })}
                  />
                  <Field
                    label="Maximum salary"
                    name="maxSalary"
                    maxLength={40}
                    placeholder="e.g. ₹36 LPA"
                    value={jobForm.maxSalary}
                    onChange={(event) => setJobForm({ ...jobForm, maxSalary: event.target.value })}
                  />
                </div>
                <TextArea
                  label="Description"
                  name="description"
                  maxLength={2000}
                  placeholder="Key requirements, interview stages, or tech stack notes…"
                  value={jobForm.description}
                  onChange={(event) => setJobForm({ ...jobForm, description: event.target.value })}
                />
                <div className="flex justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                  <Button variant="ghost" onClick={closeDialog}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving} disabled={saving}>
                    {saving ? 'Saving…' : dialog.record ? 'Save changes' : 'Save job'}
                  </Button>
                </div>
              </form>
              {!companies.length && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2 text-xs text-[var(--warning-text)]">
                  <span>Add a company before saving a job.</span>
                  <button
                    type="button"
                    onClick={() => showCompanyDialog()}
                    className="font-bold underline"
                  >
                    Add company
                  </button>
                </div>
              )}
            </>
          )}

          {dialog?.kind === 'jobDetail' && selectedJob && (
            <>
              <ModalHeader
                kicker="Role overview"
                title={selectedJob.title || 'Untitled role'}
                description={selectedJobCompany ? selectedJobCompany.name : 'Unassigned company'}
                icon={<CompanyMark company={selectedJobCompany} className="size-11 rounded-2xl text-sm" />}
              />

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {selectedJob.location && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-pill)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--glass-highlight-sm)]">
                    <MapPin size={13} aria-hidden="true" />
                    {selectedJob.location}
                  </span>
                )}
                <span className="inline-flex items-center rounded-full border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-text)] shadow-[var(--glass-highlight-sm)]">
                  {formatSalary(selectedJob)}
                </span>
                {selectedJobCompany && <RatingBadge rating={selectedJobCompanyRating} count={selectedJobReviews.length} />}
              </div>

              <div className="glass-subcard mt-5 rounded-2xl p-4">
                <SectionLabel>Role notes</SectionLabel>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                  {selectedJob.description || 'No description added yet. Edit this role to capture tech stack, interview notes, or key criteria.'}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                {selectedJobCompany ? (
                  <Button variant="secondary" size="sm" onClick={() => showCompanyDetail(selectedJobCompany)}>
                    <Building2 size={14} aria-hidden="true" /> View company profile
                  </Button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => showJobDialog(selectedJob)}>
                    <Pencil size={14} aria-hidden="true" /> Edit role
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => confirmDeleteJob(selectedJob)}
                    aria-label={`Delete ${selectedJob.title || 'role'}`}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </Button>
                </div>
              </div>
            </>
          )}

          {dialog?.kind === 'company' && (
            <>
              <ModalHeader
                kicker="Company"
                title={dialog.record ? 'Edit company' : 'Add a company'}
                description="Save organization notes and cultural observations."
              />
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                Fields marked <span aria-hidden="true" className="text-[var(--danger-text)]">*</span> are required.
              </p>
              <form ref={companyFormRef} onSubmit={saveCompany} className="mt-3 space-y-4">
                <div ref={companyAnnouncerRef} aria-live="polite" className="visually-hidden" />
                <Field
                  label="Company name"
                  name="name"
                  required
                  autoFocus
                  maxLength={120}
                  placeholder="e.g. Stripe, Inc."
                  errorText="Company name is required."
                  value={companyForm.name}
                  onChange={(event) => setCompanyForm({ ...companyForm, name: event.target.value })}
                />
                <TextArea
                  label="About this company"
                  name="description"
                  maxLength={2000}
                  placeholder="Mission, engineering culture, compensation bands…"
                  value={companyForm.description}
                  onChange={(event) => setCompanyForm({ ...companyForm, description: event.target.value })}
                />
                <div className="flex justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                  <Button variant="ghost" onClick={closeDialog}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving} disabled={saving}>
                    {saving ? 'Saving…' : 'Save company'}
                  </Button>
                </div>
              </form>
            </>
          )}

          {dialog?.kind === 'detail' && selectedCompany && (
            <>
              <ModalHeader
                kicker="Company profile"
                title={selectedCompany.name}
                description={selectedCompany.description || 'No company notes yet.'}
                icon={<CompanyMark company={selectedCompany} className="size-11 rounded-2xl text-sm" />}
              />

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <RatingBadge rating={selectedCompanyRating} count={selectedCompanyReviews.length} />
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => showCompanyDialog(selectedCompany)}>
                    <Pencil size={13} aria-hidden="true" /> Edit company
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    aria-label={`Delete ${selectedCompany.name}`}
                    onClick={() => confirmDeleteCompany(selectedCompany)}
                  >
                    <Trash2 size={13} aria-hidden="true" /> Delete
                  </Button>
                </div>
              </div>

              {/* Linked Opportunities */}
              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <SectionLabel>Open pipeline</SectionLabel>
                    <h2 className="mt-0.5 font-display text-base font-bold text-[var(--text-primary)]">
                      Tracked roles <span className="ms-1 text-xs font-medium text-[var(--text-muted)]">({selectedCompanyJobs.length})</span>
                    </h2>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => showJobDialog({ companyId: String(selectedCompany.id) })}
                  >
                    <Plus size={13} aria-hidden="true" /> Add role
                  </Button>
                </div>
                {selectedCompanyJobs.length ? (
                  <ul className="mt-3 space-y-2">
                    {selectedCompanyJobs.map((job) => (
                      <li key={job.id}>
                        <button
                          type="button"
                          onClick={() => showJobDetail(job)}
                          className="glass-subcard flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-start transition hover:border-[var(--border-hover)] hover:bg-[var(--surface-pill)]"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-[var(--text-primary)]">
                              {job.title || 'Untitled role'}
                            </span>
                            <span className="block truncate text-xs text-[var(--text-muted)]">
                              {[job.location, formatSalary(job)].filter(Boolean).join(' · ')}
                            </span>
                          </span>
                          <ArrowUpRight size={15} className="shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                    No active roles linked to {selectedCompany.name} yet.
                  </p>
                )}
              </div>

              {/* Company Reviews */}
              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <div className="flex items-end justify-between">
                  <div>
                    <SectionLabel>First-hand notes</SectionLabel>
                    <h2 className="mt-0.5 font-display text-base font-bold text-[var(--text-primary)]">
                      Company reviews{' '}
                      <span className="ms-1 text-xs font-medium text-[var(--text-muted)]">({selectedCompanyReviews.length})</span>
                    </h2>
                  </div>
                  {editingReview && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingReview(null);
                        setReviewForm({ ...EMPTY_REVIEW });
                        setReviewFormResetSeq((seq) => seq + 1);
                      }}
                    >
                      New review
                    </Button>
                  )}
                </div>

                <div className="orbit-scroll mt-3 max-h-56 space-y-2 overflow-y-auto pe-1">
                  {selectedCompanyReviews.length ? (
                    <ul className="space-y-2">
                      {selectedCompanyReviews.map((review) => (
                        <ReviewCard
                          key={review.id}
                          review={review}
                          onEdit={() => editReview(review)}
                          onDelete={() => confirmDeleteReview(review)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                      No reviews yet. Add a note to remember your interview or culture experience.
                    </div>
                  )}
                </div>

                <form ref={reviewFormRef} onSubmit={saveReview} className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <div ref={reviewAnnouncerRef} aria-live="polite" className="visually-hidden" />
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {editingReview ? 'Edit review' : 'Add a review'}
                  </div>
                  <Field
                    label="Review title"
                    name="reviewTitle"
                    required
                    maxLength={120}
                    placeholder="e.g. Great system design round"
                    errorText="Review title is required."
                    value={reviewForm.title}
                    onChange={(event) => setReviewForm({ ...reviewForm, title: event.target.value })}
                  />
                  <fieldset className="space-y-1.5">
                    <legend className="text-sm font-semibold text-[var(--text-secondary)]">Rating</legend>
                    <div className="flex flex-wrap items-center gap-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const valStr = String(starVal);
                        const checked = reviewForm.rating === valStr;
                        const active = Number(reviewForm.rating) >= starVal;
                        return (
                          <label
                            key={starVal}
                            className="relative grid min-h-9 min-w-9 cursor-pointer place-items-center rounded-lg border border-transparent p-1 text-[var(--star-active)] transition hover:bg-[var(--surface-subtle)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus-ring-color)]"
                          >
                            <input
                              type="radio"
                              name="rating"
                              value={valStr}
                              checked={checked}
                              onChange={(event) => setReviewForm({ ...reviewForm, rating: event.target.value })}
                              className="visually-hidden"
                              aria-label={`${starVal} star${starVal > 1 ? 's' : ''} (${RATING_LABELS[valStr]})`}
                            />
                            <Star
                              size={20}
                              aria-hidden="true"
                              fill={active ? 'currentColor' : 'transparent'}
                              className={active ? 'text-[var(--star-active)]' : 'text-[var(--text-muted)] opacity-50'}
                            />
                          </label>
                        );
                      })}
                      <span className="ms-2 text-xs font-medium text-[var(--text-muted)]">
                        {RATING_LABELS[reviewForm.rating] || 'Select rating'}
                      </span>
                    </div>
                  </fieldset>
                  <TextArea
                    label="Your notes"
                    name="reviewDescription"
                    required
                    maxLength={1500}
                    placeholder="What stood out about the interview or team?"
                    errorText="Review notes are required."
                    value={reviewForm.description}
                    onChange={(event) => setReviewForm({ ...reviewForm, description: event.target.value })}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setEditingReview(null);
                        setReviewForm({ ...EMPTY_REVIEW });
                        setReviewFormResetSeq((seq) => seq + 1);
                      }}
                    >
                      Clear
                    </Button>
                    <Button type="submit" loading={saving} disabled={saving}>
                      {saving ? 'Saving…' : editingReview ? 'Update review' : 'Save review'}
                    </Button>
                  </div>
                </form>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog (stacked cleanly in top layer above any primary dialog) */}
      <Dialog open={confirmOpen} onOpenChange={(open) => !open && setConfirmOpen(false)}>
        <DialogContent className="max-w-[440px] p-6 sm:p-7">
          <div className="flex items-start gap-4 pe-6">
            <div className="tone-rose grid size-11 shrink-0 place-items-center rounded-2xl border">
              <Trash2 size={20} aria-hidden="true" />
            </div>
            <div>
              <PrimitiveDialogTitle className="font-display text-lg font-bold text-[var(--text-primary)]">
                {confirmDialog?.title}
              </PrimitiveDialogTitle>
              <PrimitiveDialogDescription className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                {confirmDialog?.message}
              </PrimitiveDialogDescription>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2.5">
            <Button variant="ghost" size="sm" autoFocus onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={saving}
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await confirmDialog?.action();
                  setConfirmOpen(false);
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

      <Toaster theme={resolvedTheme} position="bottom-right" richColors toastOptions={{ className: 'orbit-toast' }} />
    </div>
  );
}

function ModalHeader({ kicker, title, description, icon }) {
  return (
    <div className="pe-8">
      <div className="flex items-start gap-3">
        {icon}
        <div className="min-w-0">
          <SectionLabel>{kicker}</SectionLabel>
          <PrimitiveDialogTitle className="mt-1">{title}</PrimitiveDialogTitle>
          {description && <PrimitiveDialogDescription className="mt-1">{description}</PrimitiveDialogDescription>}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, caption, icon: Icon, tone, aurora, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="stat-card group relative overflow-hidden rounded-[1.25rem] p-5 text-start"
    >
      <div className={cx('mb-5 grid size-9 place-items-center rounded-xl border', `tone-${tone}`)}>
        <Icon size={16} aria-hidden="true" />
      </div>
      <div className="font-display text-3xl font-bold leading-none tracking-tight text-[var(--text-primary)] tabular-nums">
        {value}
      </div>
      <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">{label}</div>
      <div className="mt-1 text-xs text-[var(--text-muted)]">{caption}</div>
      <div className={cx('stat-aurora', aurora)} aria-hidden="true" />
      <ArrowUpRight
        size={15}
        aria-hidden="true"
        className="absolute end-4 top-4 text-[var(--text-muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]"
      />
    </button>
  );
}

function SkeletonCard() {
  return (
    <Card className="skeleton min-h-[164px] p-5" aria-hidden="true">
      <div className="size-9 rounded-xl bg-[var(--surface-subtle)]" />
      <div className="mt-5 h-7 w-14 rounded bg-[var(--surface-subtle)]" />
      <div className="mt-2 h-3.5 w-32 rounded bg-[var(--surface-subtle)]" />
      <div className="mt-1.5 h-3 w-40 rounded bg-[var(--surface-subtle)]" />
    </Card>
  );
}

function SkeletonJobRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4" aria-hidden="true">
      <div className="size-9 rounded-xl bg-[var(--surface-subtle)]" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-44 rounded bg-[var(--surface-subtle)]" />
        <div className="h-3 w-28 rounded bg-[var(--surface-subtle)]" />
      </div>
      <div className="hidden h-3 w-24 rounded bg-[var(--surface-subtle)] sm:block" />
    </div>
  );
}

function SkeletonCompanyTile() {
  return (
    <div className="skeleton rounded-[18px] border border-[var(--border-subtle)] p-5" aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-[var(--surface-subtle)]" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-28 rounded bg-[var(--surface-subtle)]" />
          <div className="h-3 w-20 rounded bg-[var(--surface-subtle)]" />
        </div>
      </div>
      <div className="mt-4 space-y-1.5">
        <div className="h-3 w-full rounded bg-[var(--surface-subtle)]" />
        <div className="h-3 w-3/4 rounded bg-[var(--surface-subtle)]" />
      </div>
    </div>
  );
}

function PageHeading({ kicker, title, description, action, headingRef }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <SectionLabel>{kicker}</SectionLabel>
        <h1
          id="view-heading"
          ref={headingRef}
          tabIndex={-1}
          className="page-title mt-1.5 font-display font-bold text-[var(--text-primary)] outline-none"
        >
          {title}
        </h1>
        <p className="mt-2 max-w-[60ch] text-sm text-[var(--text-secondary)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

function JobRow({ job, company, onView, onEdit, onDelete }) {
  const title = job.title || 'Untitled role';
  return (
    <li className="job-row group px-4 py-3.5 sm:px-5">
      <article className="job-row-inner">
        <CompanyMark company={company} className="size-9 rounded-xl" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onView}
            className="job-row-trigger block max-w-full truncate text-start text-sm font-bold text-[var(--text-primary)] transition hover:text-[var(--accent-text)]"
          >
            {title}
          </button>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
            <span className="truncate font-medium text-[var(--text-secondary)]">{company?.name || 'Unknown company'}</span>
            {job.location && (
              <span className="inline-flex items-center gap-1 truncate">
                <span aria-hidden="true">·</span>
                <MapPin size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{job.location}</span>
              </span>
            )}
          </div>
          {job.description && (
            <p className="mt-1 hidden truncate text-xs text-[var(--text-muted)] md:block">{job.description}</p>
          )}
        </div>

        <div className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums sm:min-w-[140px] sm:text-end">
          {formatSalary(job)}
        </div>

        <div className="job-actions flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            aria-label={`Edit ${title}`}
          >
            <Pencil size={14} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label={`Delete ${title}`}
            className="hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
          >
            <Trash2 size={14} aria-hidden="true" />
          </Button>
        </div>
      </article>
    </li>
  );
}

function CompanyGrid({
  companies,
  jobsByCompany,
  reviewsByCompany,
  onSelect,
  onAdd,
  emptyActionLabel,
  loading = false,
  large = false,
}) {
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
        <EmptyState
          icon={Building2}
          title={emptyActionLabel ? 'No matching companies' : 'Your company list is ready'}
          description={
            emptyActionLabel
              ? 'Try another search query or clear the filter.'
              : 'FAANG companies are added automatically. Add another company whenever you like.'
          }
          action={emptyActionLabel || 'Add a company'}
          onAction={onAdd}
        />
      </Card>
    );
  }

  return (
    <ul className={cx('grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3', large && 'xl:grid-cols-3')}>
      {companies.map((company) => {
        const companyJobs = jobsByCompany.get(String(company.id)) || [];
        const companyReviews = reviewsByCompany.get(String(company.id)) || [];
        const rating = getCompanyRating(company, companyReviews);

        return (
          <li key={company.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(company)}
              className="company-tile group h-full text-start"
            >
              <div className="flex w-full items-center gap-3">
                <CompanyMark company={company} className={large ? 'size-11' : ''} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[var(--text-primary)]">{company.name}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                    {companyJobs.length} {companyJobs.length === 1 ? 'opportunity' : 'opportunities'}
                  </div>
                </div>
                <ArrowUpRight
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--text-muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-text)]"
                />
              </div>

              <p className="mt-3.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[var(--text-secondary)]">
                {company.description || 'No company notes yet. Add details to remember.'}
              </p>

              <div className="mt-auto flex w-full items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <RatingBadge rating={rating} count={companyReviews.length} />
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)]">
                  Explore profile <ArrowRight size={12} aria-hidden="true" />
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ReviewCard({ review, onEdit, onDelete }) {
  const rating = Math.max(0, Math.min(5, Number(review.rating) || 0));
  const title = review.title || 'Company review';
  return (
    <li className="glass-subcard rounded-2xl p-3.5">
      <article>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">{title}</div>
            <div className="mt-1 flex items-center gap-0.5 text-[var(--star-active)]" aria-label={`Rated ${rating} out of 5 stars`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  size={13}
                  aria-hidden="true"
                  fill={index < rating ? 'currentColor' : 'transparent'}
                  className={index < rating ? 'text-[var(--star-active)]' : 'text-[var(--text-muted)] opacity-40'}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${title}`}
              onClick={onEdit}
              className="min-h-8 min-w-8"
            >
              <Pencil size={13} aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${title}`}
              onClick={onDelete}
              className="min-h-8 min-w-8 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
            >
              <Trash2 size={13} aria-hidden="true" />
            </Button>
          </div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{review.description}</p>
      </article>
    </li>
  );
}

function EmptyState({ icon: Icon, title, description, action, onAction }) {
  return (
    <div className="px-5 py-12 text-center">
      <div className="tone-violet mx-auto grid size-11 place-items-center rounded-2xl border shadow-[var(--glass-highlight)]">
        <Icon size={18} aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>
      <Button variant="secondary" size="sm" className="mt-4" onClick={onAction}>
        {action} <ArrowRight size={13} aria-hidden="true" />
      </Button>
    </div>
  );
}

export default App;
