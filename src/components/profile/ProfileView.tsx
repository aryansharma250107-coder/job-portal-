import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Certification,
  CustomUser,
  Education,
  Experience,
  ProjectItem,
  Skill,
  UserProfile,
  WorkMode,
} from '../../types/models';
import { SectionHeader } from '../ui/Primitives';

export function ProfileView({
  onToast,
  onUserUpdated,
}: {
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onUserUpdated: (user: CustomUser) => void;
}) {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [educations, setEducations] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [completion, setCompletion] = useState(0);
  const [saving, setSaving] = useState(false);

  // Quick add states
  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<Skill['proficiency']>('Advanced');
  const [newEdu, setNewEdu] = useState({ institution: '', degree: '', fieldOfStudy: '', startYear: '2020', endYear: '2024' });
  const [newExp, setNewExp] = useState({ company: '', title: '', location: '', startDate: '2023-01', endDate: 'Present', description: '' });
  const [newCert, setNewCert] = useState({ name: '', issuer: '', issueYear: '2025' });
  const [newProj, setNewProj] = useState({ title: '', role: '', techStack: '', description: '' });

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<{
        user: CustomUser;
        profile: UserProfile;
        educations: Education[];
        experiences: Experience[];
        skills: Skill[];
        certifications: Certification[];
        projects: ProjectItem[];
        completionPercent: number;
      }>('/api/profile/me');
      setUser(data.user);
      setProfile(data.profile);
      setEducations(data.educations);
      setExperiences(data.experiences);
      setSkills(data.skills);
      setCertifications(data.certifications);
      setProjects(data.projects);
      setCompletion(data.completionPercent);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveProfile = async () => {
    if (!user || !profile) return;
    setSaving(true);
    try {
      const res = await apiRequest<{
        user: CustomUser;
        profile: UserProfile;
        completionPercent: number;
      }>('/api/profile/me', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: user.firstName,
          lastName: user.lastName,
          ...profile,
        }),
      });
      setUser(res.user);
      setProfile(res.profile);
      setCompletion(res.completionPercent);
      onUserUpdated(res.user);
      onToast('success', 'Profile preferences saved.');
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyEmail = async () => {
    try {
      const res = await apiRequest<{ user: CustomUser; message: string }>('/api/auth/verify-email', { method: 'POST' });
      setUser(res.user);
      onUserUpdated(res.user);
      onToast('success', res.message);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const addSubItem = async (collection: string, payload: Record<string, unknown>, reset: () => void) => {
    try {
      await apiRequest(`/api/profile/${collection}`, { method: 'POST', body: JSON.stringify(payload) });
      reset();
      load();
      onToast('success', 'Added to profile.');
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const deleteSubItem = async (collection: string, id: string) => {
    try {
      await apiRequest(`/api/profile/${collection}/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  if (!user || !profile) return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Profile & Privacy Settings"
        description="Manage personal credentials, portfolio links, education, work history, notification alerts, and visibility."
        action={
          <button
            onClick={handleSaveProfile}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        }
      />

      {/* Profile Completion Bar & Verification */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-900">Profile Completion</span>
            <span className="font-mono font-semibold text-blue-800 tabular-nums">{completion}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-800 transition-all" style={{ width: `${completion}%` }} />
          </div>
        </div>
        {user.isEmailVerified ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 shrink-0">
            <CheckCircle2 className="w-4 h-4" /> Email Verified
          </span>
        ) : (
          <button
            onClick={handleVerifyEmail}
            className="px-4 py-2 text-xs font-medium text-blue-800 border border-blue-200 bg-blue-50 rounded-lg hover:bg-blue-100 shrink-0"
          >
            Verify Email Address
          </button>
        )}
      </div>

      {/* Personal Details */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 font-display">Personal Information &amp; Links</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
            <input value={user.firstName} onChange={(e) => setUser({ ...user, firstName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
            <input value={user.lastName} onChange={(e) => setUser({ ...user, lastName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
            <input value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Work Mode</label>
            <select
              value={profile.preferredWorkMode}
              onChange={(e) => setProfile({ ...profile, preferredWorkMode: e.target.value as WorkMode })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={WorkMode.REMOTE}>Remote</option>
              <option value={WorkMode.HYBRID}>Hybrid</option>
              <option value={WorkMode.ONSITE}>On-site</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Experience (years)</label>
            <input type="number" min={0} value={profile.experienceYears} onChange={(e) => setProfile({ ...profile, experienceYears: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Professional Headline</label>
          <input value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Bio</label>
          <textarea rows={3} value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
            <input value={profile.linkedinUrl || ''} onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Portfolio URL</label>
            <input value={profile.portfolioUrl || ''} onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
            <input value={profile.githubUrl || ''} onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })} placeholder="https://github.com/..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 font-display">Skills</h3>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {skills.map((s) => (
            <div key={s.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-900">{s.name}</span>
              <div className="flex items-center gap-4 text-slate-500">
                <span>{s.proficiency}</span>
                <button onClick={() => deleteSubItem('skills', s.id)} className="hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Add skill (e.g. Docker)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg flex-1 min-w-[160px]" />
          <select value={newSkillLevel} onChange={(e) => setNewSkillLevel(e.target.value as Skill['proficiency'])} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Expert">Expert</option>
          </select>
          <button
            onClick={() => newSkill.trim() && addSubItem('skills', { name: newSkill.trim(), proficiency: newSkillLevel, years: 2 }, () => setNewSkill(''))}
            className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      {/* Experience & Education */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Work Experience</h3>
          <div className="space-y-3">
            {experiences.map((e) => (
              <div key={e.id} className="border border-slate-200 rounded-lg p-3.5 flex justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{e.title} · {e.company}</p>
                  <p className="text-slate-500 tabular-nums">{e.startDate} – {e.endDate}</p>
                  <p className="text-slate-600 mt-1">{e.description}</p>
                </div>
                <button onClick={() => deleteSubItem('experiences', e.id)} className="text-slate-400 hover:text-red-600 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2">
              <input value={newExp.title} onChange={(e) => setNewExp({ ...newExp, title: e.target.value })} placeholder="Job Title" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <input value={newExp.company} onChange={(e) => setNewExp({ ...newExp, company: e.target.value })} placeholder="Company" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            </div>
            <textarea rows={2} value={newExp.description} onChange={(e) => setNewExp({ ...newExp, description: e.target.value })} placeholder="Impact summary..." className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            <button
              onClick={() => newExp.title && newExp.company && addSubItem('experiences', { ...newExp, isCurrent: true }, () => setNewExp({ company: '', title: '', location: '', startDate: '2023-01', endDate: 'Present', description: '' }))}
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"
            >
              Add Experience
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Education</h3>
          <div className="space-y-3">
            {educations.map((e) => (
              <div key={e.id} className="border border-slate-200 rounded-lg p-3.5 flex justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{e.degree} {e.fieldOfStudy}</p>
                  <p className="text-slate-600">{e.institution}</p>
                  <p className="text-slate-500 tabular-nums">{e.startYear}–{e.endYear}</p>
                </div>
                <button onClick={() => deleteSubItem('educations', e.id)} className="text-slate-400 hover:text-red-600 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <input value={newEdu.institution} onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })} placeholder="Institution" className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <input value={newEdu.degree} onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })} placeholder="Degree (e.g. B.S.)" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <input value={newEdu.fieldOfStudy} onChange={(e) => setNewEdu({ ...newEdu, fieldOfStudy: e.target.value })} placeholder="Field of Study" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            </div>
            <button
              onClick={() => newEdu.institution && newEdu.degree && addSubItem('educations', newEdu, () => setNewEdu({ institution: '', degree: '', fieldOfStudy: '', startYear: '2020', endYear: '2024' }))}
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"
            >
              Add Education
            </button>
          </div>
        </div>
      </div>

      {/* Certifications & Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Certifications</h3>
          {certifications.map((c) => (
            <div key={c.id} className="border border-slate-200 rounded-lg p-3 flex justify-between text-xs">
              <div>
                <p className="font-semibold text-slate-900">{c.name}</p>
                <p className="text-slate-500 tabular-nums">{c.issuer} · {c.issueYear}</p>
              </div>
              <button onClick={() => deleteSubItem('certifications', c.id)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <input value={newCert.name} onChange={(e) => setNewCert({ ...newCert, name: e.target.value })} placeholder="Certification name" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            <input value={newCert.issuer} onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })} placeholder="Issuer" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>
          <button
            onClick={() => newCert.name && addSubItem('certifications', newCert, () => setNewCert({ name: '', issuer: '', issueYear: '2025' }))}
            className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"
          >
            Add Certification
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Projects</h3>
          {projects.map((p) => (
            <div key={p.id} className="border border-slate-200 rounded-lg p-3 flex justify-between text-xs">
              <div>
                <p className="font-semibold text-slate-900">{p.title}</p>
                <p className="text-slate-500">{p.techStack.join(', ')}</p>
              </div>
              <button onClick={() => deleteSubItem('projects', p.id)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <input value={newProj.title} onChange={(e) => setNewProj({ ...newProj, title: e.target.value })} placeholder="Project title" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
            <input value={newProj.techStack} onChange={(e) => setNewProj({ ...newProj, techStack: e.target.value })} placeholder="Stack (comma-separated)" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
          </div>
          <button
            onClick={() => newProj.title && addSubItem('projects', { ...newProj, techStack: newProj.techStack.split(',').map((s) => s.trim()).filter(Boolean) }, () => setNewProj({ title: '', role: '', techStack: '', description: '' }))}
            className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"
          >
            Add Project
          </button>
        </div>
      </div>

      {/* Notifications & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Notification Preferences</h3>
          {(
            [
              ['jobAlerts', 'Matching job alerts'],
              ['applicationUpdates', 'Application stage updates'],
              ['interviewReminders', 'Interview reminders'],
              ['adminAnnouncements', 'Platform announcements'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-xs text-slate-700 py-1">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={profile.notificationPreferences[key]}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    notificationPreferences: { ...profile.notificationPreferences, [key]: e.target.checked },
                  })
                }
                className="accent-blue-800 w-4 h-4"
              />
            </label>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Privacy Controls</h3>
          {(
            [
              ['profileVisibleToRecruiters', 'Allow verified recruiters to view my profile'],
              ['showSalaryExpectation', 'Display expected salary range to employers'],
              ['allowDirectMessages', 'Accept direct messages from recruiters & consultants'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-xs text-slate-700 py-1">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={profile.privacySettings[key]}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    privacySettings: { ...profile.privacySettings, [key]: e.target.checked },
                  })
                }
                className="accent-blue-800 w-4 h-4"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
