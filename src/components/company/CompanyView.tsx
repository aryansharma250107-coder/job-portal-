import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Company,
  CompanyEmployee,
  CompanyVerification,
  CustomUser,
  ROLE_LABELS,
  UserRole,
  VerificationStatus,
} from '../../types/models';
import { formatShortDate, Modal, SectionHeader, StatTile, StatusIndicator } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface EmployeeRow extends CompanyEmployee {
  user: CustomUser;
}

export function CompanyView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const canEdit = user.role === UserRole.COMPANY_ADMIN || user.role === UserRole.SUPER_ADMIN;
  const [company, setCompany] = useState<Company | null>(null);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [verifications, setVerifications] = useState<CompanyVerification[]>([]);
  const [metrics, setMetrics] = useState({
    activeJobs: 0,
    totalApplications: 0,
    shortlisted: 0,
    interviews: 0,
    hires: 0,
  });
  const [saving, setSaving] = useState(false);

  // Add Employee Modal
  const [empModal, setEmpModal] = useState(false);
  const [empForm, setEmpForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    jobTitle: 'Technical Recruiter',
    department: 'Talent Acquisition',
    role: UserRole.RECRUITER as typeof UserRole.HR_MANAGER | typeof UserRole.RECRUITER,
    password: '',
  });

  // Verification Request Modal
  const [verModal, setVerModal] = useState(false);
  const [regNum, setRegNum] = useState('');
  const [docName, setDocName] = useState('');
  const [verNotes, setVerNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<{
        company: Company;
        employees: EmployeeRow[];
        verifications: CompanyVerification[];
        metrics: typeof metrics;
      }>('/api/companies/mine');
      setCompany(data.company);
      setEmployees(data.employees);
      setVerifications(data.verifications);
      setMetrics(data.metrics);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveCompany = async () => {
    if (!company) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ company: Company }>(`/api/companies/${company.id}`, {
        method: 'PUT',
        body: JSON.stringify(company),
      });
      setCompany(res.company);
      onToast('success', 'Company profile saved.');
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    try {
      await apiRequest(`/api/companies/${company.id}/employees`, {
        method: 'POST',
        body: JSON.stringify(empForm),
      });
      onToast('success', `${empForm.firstName} ${empForm.lastName} added to your team.`);
      setEmpModal(false);
      setEmpForm({
        firstName: '',
        lastName: '',
        email: '',
        jobTitle: 'Technical Recruiter',
        department: 'Talent Acquisition',
        role: UserRole.RECRUITER,
        password: '',
      });
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    try {
      await apiRequest(`/api/companies/${company.id}/verifications`, {
        method: 'POST',
        body: JSON.stringify({
          registrationNumber: regNum,
          taxDocumentName: docName,
          notes: verNotes,
        }),
      });
      onToast('success', 'Verification documents submitted to Super Admin.');
      setVerModal(false);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  if (!company) return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Company Management & Team"
        description="Maintain employer profile details, verification documentation, and HR/recruiter accounts."
        action={
          canEdit && (
            <div className="flex items-center gap-2">
              {company.verificationStatus !== VerificationStatus.VERIFIED && (
                <button
                  onClick={() => setVerModal(true)}
                  className="px-3.5 py-2 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Request Verification
                </button>
              )}
              <button
                onClick={handleSaveCompany}
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )
        }
      />
      <FeatureVideoBanner videoId="rec-company" user={user} />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatTile label="Active Vacancies" value={metrics.activeJobs} />
        <StatTile label="Total Applications" value={metrics.totalApplications} />
        <StatTile label="Shortlisted" value={metrics.shortlisted} />
        <StatTile label="Scheduled Interviews" value={metrics.interviews} />
        <StatTile label="Selected Hires" value={metrics.hires} />
      </div>

      {/* Company Profile Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-sm font-bold font-display"
              style={{ backgroundColor: company.brandColor }}
            >
              {company.logoInitials}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 font-display">{company.name}</h2>
              <p className="text-xs text-slate-500">{company.industry} · Founded {company.foundedYear}</p>
            </div>
          </div>
          {company.verificationStatus === VerificationStatus.VERIFIED ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> Verified Employer
            </span>
          ) : (
            <StatusIndicator tone="warning" label={`Verification ${company.verificationStatus}`} />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input disabled={!canEdit} value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
            <input disabled={!canEdit} value={company.industry} onChange={(e) => setCompany({ ...company, industry: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Size</label>
            <input disabled={!canEdit} value={company.size} onChange={(e) => setCompany({ ...company, size: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
            <input disabled={!canEdit} value={company.location} onChange={(e) => setCompany({ ...company, location: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headquarters</label>
            <input disabled={!canEdit} value={company.headquarters} onChange={(e) => setCompany({ ...company, headquarters: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
            <input disabled={!canEdit} value={company.website} onChange={(e) => setCompany({ ...company, website: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">About Company</label>
          <textarea disabled={!canEdit} rows={3} value={company.description} onChange={(e) => setCompany({ ...company, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Culture &amp; Operating Principles</label>
          <textarea disabled={!canEdit} rows={2} value={company.culture} onChange={(e) => setCompany({ ...company, culture: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50" />
        </div>
      </div>

      {/* Employee & HR Account Roster */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 font-display">HR &amp; Recruiting Team</h3>
            <p className="text-xs text-slate-500">Manage Company Admins, HR Managers, and Recruiters with scoped company access.</p>
          </div>
          {canEdit && (
            <button
              onClick={() => setEmpModal(true)}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Add HR / Recruiter
            </button>
          )}
        </div>
        <div className="overflow-x-auto jc-scroll">
          <table className="w-full text-sm text-left min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-6 py-3">Name &amp; Email</th>
                <th className="px-4 py-3">Title &amp; Department</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-6 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="px-6 py-3">
                    <p className="font-semibold text-slate-900">{emp.user.firstName} {emp.user.lastName}</p>
                    <p className="text-xs text-slate-500">{emp.user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {emp.jobTitle} · {emp.department}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">
                    {ROLE_LABELS[emp.role]}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-500 tabular-nums">
                    {formatShortDate(emp.joinedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {verifications.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Verification Submission Log</h3>
          <div className="divide-y divide-slate-100">
            {verifications.map((v) => (
              <div key={v.id} className="py-2.5 flex items-center justify-between text-xs gap-4">
                <div>
                  <p className="font-medium text-slate-900 font-mono">{v.registrationNumber} · {v.taxDocumentName}</p>
                  <p className="text-slate-500">{v.reviewNotes || v.notes}</p>
                </div>
                <StatusIndicator
                  tone={v.status === VerificationStatus.VERIFIED ? 'success' : v.status === VerificationStatus.REJECTED ? 'danger' : 'warning'}
                  label={v.status}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      <Modal open={empModal} onClose={() => setEmpModal(false)} title="Create HR / Recruiter Account">
        <form onSubmit={handleAddEmployee} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
              <input required value={empForm.firstName} onChange={(e) => setEmpForm({ ...empForm, firstName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
              <input required value={empForm.lastName} onChange={(e) => setEmpForm({ ...empForm, lastName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
            <input required type="email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={empForm.role}
                onChange={(e) => setEmpForm({ ...empForm, role: e.target.value as typeof UserRole.HR_MANAGER | typeof UserRole.RECRUITER })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={UserRole.HR_MANAGER}>HR Manager</option>
                <option value={UserRole.RECRUITER}>Recruiter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input required value={empForm.jobTitle} onChange={(e) => setEmpForm({ ...empForm, jobTitle: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input required value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Temporary Password (8+)</label>
              <input required minLength={8} type="password" value={empForm.password} onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEmpModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Add Team Member</button>
          </div>
        </form>
      </Modal>

      {/* Request Verification Modal */}
      <Modal open={verModal} onClose={() => setVerModal(false)} title="Submit Company Verification">
        <form onSubmit={handleSubmitVerification} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Business Registration Number</label>
            <input required value={regNum} onChange={(e) => setRegNum(e.target.value)} placeholder="e.g. DE-CORP-994210" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Incorporation / Tax Document Filename</label>
            <input required value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="Certificate_of_Incorporation.pdf" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reviewer Notes</label>
            <textarea rows={3} value={verNotes} onChange={(e) => setVerNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVerModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg">Submit for Review</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
