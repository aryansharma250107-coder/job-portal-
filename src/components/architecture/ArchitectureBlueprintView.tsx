import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SectionHeader } from '../ui/Primitives';

interface DjangoFile {
  path: string;
  content: string;
}

const API_CONTRACT = [
  ['POST', '/api/auth/register/', 'Public', 'Register Job Seeker, Company, or HR Manager'],
  ['POST', '/api/auth/login/', 'Public', 'Verify password hash and issue JWT Bearer token'],
  ['GET / PUT', '/api/profile/me/', 'Authenticated', 'Read/update user profile, links, privacy, and completion %'],
  ['GET', '/api/jobs/', 'Public / Staff', 'Paginated search with keyword, salary, mode, category filters'],
  ['POST / PUT / DELETE', '/api/jobs/:id/', 'Company / HR / Admin', 'Full vacancy lifecycle CRUD with moderation rule'],
  ['GET / POST / DELETE', '/api/job-alerts/', 'Authenticated', 'Personalized job alerts management'],
  ['GET / POST', '/api/companies/:id/reviews/', 'Public / Authenticated', 'Company reviews and 1–5 star ratings'],
  ['POST', '/api/applications/', 'Job Seeker', 'Submit application with composite duplicate guard'],
  ['PATCH', '/api/applications/:id/stage/', 'Recruiter / HR / Admin', '7-stage ATS transition, rubric score, and history'],
  ['GET / POST', '/api/assessments/', 'Auth / Staff', 'Randomized assessments + HR question bank authoring'],
  ['POST', '/api/ai/rank-candidates/', 'Company / HR / Admin', 'Explainable 60/20/20 candidate ranking (never auto-rejects)'],
  ['POST', '/api/ai/improve-summary/', 'Authenticated', 'AI resume summary improver with explicit fallback notice'],
  ['GET / POST / DELETE', '/api/admin/taxonomy/', 'Super Admin', 'Categories, industries, and master skills CRUD'],
  ['GET / POST / PATCH', '/api/admin/announcements/', 'Public / Super Admin', 'Audience-scoped platform announcements'],
  ['GET', '/api/admin/subscriptions/', 'Super Admin', 'Subscription tiers, MRR, ARR, and billing status'],
];

export function ArchitectureBlueprintView() {
  const [files, setFiles] = useState<DjangoFile[]>([]);
  const [activePath, setActivePath] = useState('core/models.py');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiRequest<{ files: DjangoFile[] }>('/api/architecture/django-files')
      .then((res) => {
        setFiles(res.files);
        if (res.files.length && !res.files.some((f) => f.path === 'core/models.py')) {
          setActivePath(res.files[0].path);
        }
      })
      .catch(() => {});
  }, []);

  const activeFile = files.find((f) => f.path === activePath) || null;

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'file.py';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="HireSmart AI Django & MySQL Backend Blueprint"
        description="Browse, copy, and download the complete Python/Django/DRF/MySQL backend included in /django_backend/."
      />

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-sm text-blue-950 leading-relaxed space-y-2">
        <p className="font-semibold">Honest Runtime Disclosure</p>
        <p className="text-xs leading-relaxed">
          This hosted browser-preview runtime executes Node.js/Vite and cannot run Python/Django or MySQL server daemons directly. To honor your architecture strictly, the complete production-ready <strong>Python + Django + DRF + MySQL 8.0</strong> codebase is generated inside <code className="font-mono bg-blue-100/80 px-1 rounded">/django_backend/</code> and inspectable below. The interactive live preview runs on an API-compatible Express adapter with salted <strong>scrypt</strong> hashing, <strong>JWT RBAC</strong>, persistent storage, and server-side <strong>Gemini AI</strong> (with explicit rule-based fallback notices).
        </p>
      </div>

      {/* Interactive Source File Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 p-3 space-y-1 max-h-[540px] overflow-y-auto jc-scroll">
          <p className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            /django_backend ({files.length} files)
          </p>
          {files.map((f) => (
            <button
              key={f.path}
              onClick={() => setActivePath(f.path)}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-mono flex items-center gap-2 transition-colors ${
                activePath === f.path
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 shrink-0 opacity-75" />
              <span className="truncate">{f.path}</span>
            </button>
          ))}
        </div>
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col bg-slate-950 text-slate-100">
          <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-300 truncate">{activeFile?.path || 'Loading...'}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                disabled={!activeFile}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={handleDownload}
                disabled={!activeFile}
                className="px-2.5 py-1 text-xs rounded-md bg-blue-700 hover:bg-blue-600 text-white inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>
          <pre className="p-4 text-[11px] font-mono leading-relaxed overflow-auto max-h-[490px] jc-scroll">
            {activeFile?.content || 'Loading Django source files...'}
          </pre>
        </div>
      </div>

      {/* API Contract Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">REST API Contract (DRF-Compatible)</h3>
        </div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
            <tr>
              <th className="px-6 py-2.5">Method</th>
              <th className="px-4 py-2.5">Endpoint</th>
              <th className="px-4 py-2.5">RBAC Permission</th>
              <th className="px-6 py-2.5">Purpose</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {API_CONTRACT.map(([method, endpoint, perm, desc]) => (
              <tr key={endpoint}>
                <td className="px-6 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap">{method}</td>
                <td className="px-4 py-2.5 font-mono text-blue-800 whitespace-nowrap">{endpoint}</td>
                <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{perm}</td>
                <td className="px-6 py-2.5 text-slate-600">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
