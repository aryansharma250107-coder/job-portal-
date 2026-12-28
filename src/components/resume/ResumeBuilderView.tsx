import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Printer, Save, Sparkles, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Certification,
  CustomUser,
  Education,
  Experience,
  ProjectItem,
  Resume,
} from '../../types/models';
import { SectionHeader } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface ProfileBundle {
  educations: Education[];
  experiences: Experience[];
  certifications: Certification[];
  projects: ProjectItem[];
}

export function ResumeBuilderView({
  user = null,
  onToast,
  onAnalyzeWithAi,
}: {
  user?: CustomUser | null;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onAnalyzeWithAi: (resumeText: string, targetRole: string) => void;
}) {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [bundle, setBundle] = useState<ProfileBundle>({
    educations: [],
    experiences: [],
    certifications: [],
    projects: [],
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [improvingSummary, setImprovingSummary] = useState(false);
  const [summaryNotice, setSummaryNotice] = useState('');

  // Active editor fields
  const [title, setTitle] = useState('My Resume — 2026');
  const [template, setTemplate] = useState<'executive' | 'classic' | 'technical'>('executive');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState('');

  const selectResume = (r: Resume) => {
    setActiveId(r.id);
    setTitle(r.title);
    setTemplate(r.template);
    setFullName(r.fullName);
    setEmail(r.email);
    setPhone(r.phone);
    setLocation(r.location);
    setSummary(r.summary);
    setSkillsText(r.skills.join(', '));
  };

  const loadData = useCallback(async () => {
    try {
      const [resData, profData] = await Promise.all([
        apiRequest<{ resumes: Resume[] }>('/api/resumes'),
        apiRequest<{
          user: { firstName: string; lastName: string; email: string };
          profile: { phone: string; location: string; bio: string };
          educations: Education[];
          experiences: Experience[];
          certifications: Certification[];
          projects: ProjectItem[];
        }>('/api/profile/me'),
      ]);
      setResumes(resData.resumes);
      setBundle({
        educations: profData.educations,
        experiences: profData.experiences,
        certifications: profData.certifications,
        projects: profData.projects,
      });
      if (resData.resumes.length > 0) {
        selectResume(resData.resumes[0]);
      } else {
        setFullName(`${profData.user.firstName} ${profData.user.lastName}`);
        setEmail(profData.user.email);
        setPhone(profData.profile.phone || '');
        setLocation(profData.profile.location || '');
        setSummary(profData.profile.bio || '');
      }
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      title,
      template,
      fullName,
      email,
      phone,
      location,
      summary,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      educationIds: bundle.educations.map((e) => e.id),
      experienceIds: bundle.experiences.map((e) => e.id),
      certificationIds: bundle.certifications.map((c) => c.id),
      projectIds: bundle.projects.map((p) => p.id),
      isPrimary: true,
    };
    try {
      if (activeId) {
        const res = await apiRequest<{ resume: Resume }>(`/api/resumes/${activeId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setResumes((prev) => prev.map((r) => (r.id === res.resume.id ? res.resume : r)));
        onToast('success', 'Resume saved successfully.');
      } else {
        const res = await apiRequest<{ resume: Resume }>('/api/resumes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setResumes((prev) => [res.resume, ...prev]);
        setActiveId(res.resume.id);
        onToast('success', 'New resume created.');
      }
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNew = () => {
    setActiveId(null);
    setTitle('Tailored Resume Version');
    setTemplate('classic');
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/resumes/${id}`, { method: 'DELETE' });
      const remaining = resumes.filter((r) => r.id !== id);
      setResumes(remaining);
      if (remaining.length) selectResume(remaining[0]);
      else setActiveId(null);
      onToast('success', 'Resume deleted.');
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const buildPlainText = () => {
    const exp = bundle.experiences
      .map((e) => `${e.title} at ${e.company} (${e.startDate} - ${e.endDate}): ${e.description}`)
      .join('\n');
    const edu = bundle.educations
      .map((e) => `${e.degree} in ${e.fieldOfStudy}, ${e.institution} (${e.startYear}-${e.endYear})`)
      .join('\n');
    return `${fullName}\n${location} | ${email} | ${phone}\n\nSummary:\n${summary}\n\nSkills:\n${skillsText}\n\nExperience:\n${exp}\n\nEducation:\n${edu}`;
  };

  const handleImproveSummary = async () => {
    setImprovingSummary(true);
    setSummaryNotice('');
    try {
      const res = await apiRequest<{
        source: 'gemini_ai' | 'rule_based_fallback';
        isAiGenerated: boolean;
        notice?: string;
        result: { improvedSummary: string; tips: string[] };
      }>('/api/ai/improve-summary', {
        method: 'POST',
        body: JSON.stringify({
          currentSummary: summary,
          targetRole: title || 'Software Engineer',
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      setSummary(res.result.improvedSummary);
      setSummaryNotice(
        res.isAiGenerated
          ? 'Improved with Gemini AI.'
          : 'Rule-based fallback (not AI-generated) — review and customize before saving.'
      );
      onToast(res.isAiGenerated ? 'success' : 'info', res.isAiGenerated ? 'Summary refined with AI.' : 'Rule-based summary template applied.');
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setImprovingSummary(false);
    }
  };

  const skills = skillsText.split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="no-print">
        <SectionHeader
          title="Resume Builder & PDF Export"
          description="Edit multiple targeted resumes synchronized with your education, experience, certifications, and projects."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onAnalyzeWithAi(buildPlainText(), title)}
                className="px-3.5 py-2 text-xs font-medium text-blue-800 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Analyze with AI
              </button>
              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Download PDF
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Resume'}
              </button>
            </div>
          }
        />
        <div className="mt-4">
          <FeatureVideoBanner videoId="cand-resume" user={user} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Editor Panel */}
        <div className="no-print xl:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">Saved Resumes</h3>
              <button onClick={handleCreateNew} className="text-xs font-medium text-blue-800 hover:underline inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> New Version
              </button>
            </div>
            <div className="space-y-1.5">
              {resumes.map((r) => (
                <div
                  key={r.id}
                  onClick={() => selectResume(r)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                    activeId === r.id ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{r.title}</p>
                    <p className="text-slate-500 capitalize">{r.template} template</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}
                    className="p-1 text-slate-400 hover:text-red-600"
                    aria-label="Delete resume"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Document Label</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Template Style</label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value as typeof template)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="executive">Executive Navy</option>
                  <option value="classic">Classic Editorial</option>
                  <option value="technical">Modern Technical</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">Executive Summary</label>
                <button
                  type="button"
                  disabled={improvingSummary}
                  onClick={handleImproveSummary}
                  className="text-[11px] font-medium text-blue-800 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" /> {improvingSummary ? 'Improving...' : 'Improve Summary'}
                </button>
              </div>
              <textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg leading-relaxed" />
              {summaryNotice && <p className="text-[11px] text-amber-800 mt-1">{summaryNotice}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Skills (comma-separated)</label>
              <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <p className="text-[11px] text-slate-500">
              Education, work experience, projects, and certifications pull live from your Profile tab so changes stay synchronized.
            </p>
          </div>
        </div>

        {/* Right Live Printable Resume Preview */}
        <div className="xl:col-span-7">
          <div
            className={`print-surface bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden ${
              template === 'classic' ? 'font-serif' : ''
            }`}
          >
            {/* Header varies cleanly by template */}
            <div
              className={
                template === 'executive'
                  ? 'bg-slate-900 text-white px-8 py-7'
                  : template === 'technical'
                  ? 'bg-slate-50 border-b border-slate-200 px-8 py-7'
                  : 'px-8 pt-8 pb-5 border-b-2 border-slate-900 text-center'
              }
            >
              <h2
                className={`text-2xl font-bold tracking-tight ${
                  template === 'technical' ? 'font-mono text-slate-900' : ''
                }`}
              >
                {fullName || 'Your Full Name'}
              </h2>
              <p
                className={`text-xs mt-1.5 ${
                  template === 'executive' ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {[location, email, phone].filter(Boolean).join('  ·  ')}
              </p>
            </div>

            <div className="p-8 space-y-6 text-slate-800">
              {summary && (
                <section>
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-2">
                    Professional Summary
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-700">{summary}</p>
                </section>
              )}

              {skills.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-2">
                    Core Skills
                  </h3>
                  <p className={`text-xs text-slate-700 leading-relaxed ${template === 'technical' ? 'font-mono' : ''}`}>
                    {skills.join(' · ')}
                  </p>
                </section>
              )}

              {bundle.experiences.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-3">
                    Work Experience
                  </h3>
                  <div className="space-y-4">
                    {bundle.experiences.map((exp) => (
                      <div key={exp.id}>
                        <div className="flex items-baseline justify-between gap-4">
                          <p className="text-xs font-bold text-slate-900">
                            {exp.title} — <span className="font-semibold text-slate-700">{exp.company}</span>
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums shrink-0">
                            {exp.startDate} – {exp.endDate}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-500">{exp.location}</p>
                        <p className="text-xs text-slate-700 leading-relaxed mt-1">{exp.description}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {bundle.projects.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-3">
                    Selected Projects
                  </h3>
                  <div className="space-y-3">
                    {bundle.projects.map((p) => (
                      <div key={p.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">{p.title}</p>
                          <p className="text-[11px] text-slate-500">{p.techStack.join(', ')}</p>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed mt-0.5">{p.description}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {bundle.educations.length > 0 && (
                  <section>
                    <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-2">
                      Education
                    </h3>
                    <div className="space-y-2">
                      {bundle.educations.map((e) => (
                        <div key={e.id} className="text-xs">
                          <p className="font-bold text-slate-900">{e.degree} {e.fieldOfStudy}</p>
                          <p className="text-slate-600">{e.institution}</p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {e.startYear}–{e.endYear}{e.grade ? ` · ${e.grade}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {bundle.certifications.length > 0 && (
                  <section>
                    <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-200 pb-1 mb-2">
                      Certifications
                    </h3>
                    <div className="space-y-2">
                      {bundle.certifications.map((c) => (
                        <div key={c.id} className="text-xs">
                          <p className="font-bold text-slate-900">{c.name}</p>
                          <p className="text-slate-600 tabular-nums">{c.issuer} · {c.issueYear}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
