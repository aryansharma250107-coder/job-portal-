import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  CareerArticle,
  ConsultantAppointment,
  CustomUser,
  UserProfile,
  UserRole,
} from '../../types/models';
import { formatDateTime, ImageWithFallback, Modal, SectionHeader, StatusIndicator } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface EnrichedAppointment extends ConsultantAppointment {
  consultant: CustomUser;
  candidate: CustomUser;
}

interface ConsultantOption extends CustomUser {
  profile: UserProfile | null;
}

export function CareerGuidanceView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const isConsultant = user.role === UserRole.CAREER_CONSULTANT || user.role === UserRole.SUPER_ADMIN;
  const [articles, setArticles] = useState<CareerArticle[]>([]);
  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [consultants, setConsultants] = useState<ConsultantOption[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<CareerArticle | null>(null);

  // Booking modal (Job Seeker)
  const [bookModal, setBookModal] = useState(false);
  const [consultantId, setConsultantId] = useState('');
  const [topic, setTopic] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16));
  const [duration, setDuration] = useState('45');

  // Publish article modal (Consultant)
  const [artModal, setArtModal] = useState(false);
  const [artForm, setArtForm] = useState({
    title: '',
    category: 'Interview Prep' as CareerArticle['category'],
    summary: '',
    content: '',
    readMinutes: 5,
  });

  // Update career plan modal (Consultant)
  const [planTarget, setPlanTarget] = useState<EnrichedAppointment | null>(null);
  const [planText, setPlanText] = useState('');
  const [planFeedback, setPlanFeedback] = useState('');
  const [planStatus, setPlanStatus] = useState<ConsultantAppointment['status']>('Confirmed');

  const load = useCallback(async () => {
    try {
      const [artData, aptData] = await Promise.all([
        apiRequest<{ articles: CareerArticle[] }>('/api/articles'),
        apiRequest<{ appointments: EnrichedAppointment[]; consultants: ConsultantOption[] }>('/api/appointments'),
      ]);
      setArticles(artData.articles);
      setAppointments(aptData.appointments);
      setConsultants(aptData.consultants);
      if (aptData.consultants.length && !consultantId) setConsultantId(aptData.consultants[0].id);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [consultantId, onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          consultantId,
          topic,
          scheduledAt: new Date(scheduledAt).toISOString(),
          durationMinutes: Number(duration),
        }),
      });
      onToast('success', 'Consultation requested successfully.');
      setBookModal(false);
      setTopic('');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/articles', { method: 'POST', body: JSON.stringify(artForm) });
      onToast('success', 'Career resource published to HireSmart AI.');
      setArtModal(false);
      setArtForm({ title: '', category: 'Interview Prep', summary: '', content: '', readMinutes: 5 });
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTarget) return;
    try {
      await apiRequest(`/api/appointments/${planTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: planStatus, careerPlan: planText, feedback: planFeedback }),
      });
      onToast('success', 'Appointment & career plan updated.');
      setPlanTarget(null);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Career Guidance & Consultations"
        description="Structured interview guides, resume strategy articles, and 1-on-1 career advisory appointments."
        action={
          <div className="flex items-center gap-2">
            {user.role === UserRole.JOB_SEEKER && (
              <button
                onClick={() => setBookModal(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" /> Book Consultation
              </button>
            )}
            {isConsultant && (
              <button
                onClick={() => setArtModal(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Publish Article
              </button>
            )}
          </div>
        }
      />
      <FeatureVideoBanner videoId="car-interview-prep" user={user} />

      {/* Appointments Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">
            {isConsultant ? 'Scheduled Candidate Consultations' : 'My Advisory Appointments'}
          </h3>
        </div>
        {appointments.length === 0 ? (
          <div className="px-6 py-8 text-xs text-slate-500">
            No consultation appointments booked yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map((apt) => (
              <div key={apt.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{apt.topic}</p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {formatDateTime(apt.scheduledAt)} ({apt.durationMinutes} min) ·{' '}
                    {isConsultant
                      ? `Candidate: ${apt.candidate.firstName} ${apt.candidate.lastName}`
                      : `Advisor: ${apt.consultant.firstName} ${apt.consultant.lastName}`}
                  </p>
                  {apt.careerPlan && (
                    <p className="text-xs text-slate-600 mt-2 max-w-2xl">
                      <span className="font-semibold text-slate-800">Career Plan:</span> {apt.careerPlan}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusIndicator
                    tone={apt.status === 'Confirmed' || apt.status === 'Completed' ? 'success' : apt.status === 'Cancelled' ? 'danger' : 'warning'}
                    label={apt.status}
                  />
                  {isConsultant && (
                    <button
                      onClick={() => {
                        setPlanTarget(apt);
                        setPlanText(apt.careerPlan || '');
                        setPlanFeedback(apt.feedback || '');
                        setPlanStatus(apt.status);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-blue-800 border border-blue-200 rounded-lg hover:bg-blue-50"
                    >
                      Manage Plan
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Career Articles Grid */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 font-display mb-4">Career Library &amp; Skill Guides</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {articles.map((art) => (
            <button
              key={art.id}
              onClick={() => setSelectedArticle(art)}
              className="text-left bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-400 transition-colors"
            >
              {art.imageUrl && (
                <div className="h-32 overflow-hidden border-b border-slate-200">
                  <ImageWithFallback src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-slate-500">{art.category} · {art.readMinutes} min read</p>
                <h4 className="text-sm font-semibold text-slate-900 mt-1.5 leading-snug">{art.title}</h4>
                <p className="text-xs text-slate-600 mt-2 flex-1 leading-relaxed">{art.summary}</p>
                <p className="text-xs font-medium text-blue-800 mt-3">{art.authorName}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Modals */}
      <Modal open={Boolean(selectedArticle)} onClose={() => setSelectedArticle(null)} title={selectedArticle?.title || ''} size="lg">
        {selectedArticle && (
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <p className="text-xs text-slate-500">
              {selectedArticle.category} · {selectedArticle.authorName} ({selectedArticle.authorRole})
            </p>
            <p className="font-medium text-slate-800">{selectedArticle.summary}</p>
            <p className="whitespace-pre-line">{selectedArticle.content}</p>
          </div>
        )}
      </Modal>

      <Modal open={bookModal} onClose={() => setBookModal(false)} title="Book Career Consultation">
        <form onSubmit={handleBook} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Career Consultant</label>
            <select value={consultantId} onChange={(e) => setConsultantId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              {consultants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName} — {c.profile?.headline || 'Career Consultant'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Session Topic</label>
            <input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Resume review & senior engineering mock interview" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Date &amp; Time</label>
              <input type="datetime-local" required value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duration (minutes)</label>
              <select value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBookModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg">Confirm Request</button>
          </div>
        </form>
      </Modal>

      <Modal open={artModal} onClose={() => setArtModal(false)} title="Publish Career Article" size="lg">
        <form onSubmit={handlePublishArticle} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <input required minLength={5} value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select value={artForm.category} onChange={(e) => setArtForm({ ...artForm, category: e.target.value as CareerArticle['category'] })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="Interview Prep">Interview Prep</option>
                <option value="Resume Guide">Resume Guide</option>
                <option value="Skill Roadmap">Skill Roadmap</option>
                <option value="Salary Strategy">Salary Strategy</option>
                <option value="Career Growth">Career Growth</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Read Minutes</label>
              <input type="number" min={1} max={60} value={artForm.readMinutes} onChange={(e) => setArtForm({ ...artForm, readMinutes: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Summary</label>
            <textarea required minLength={10} rows={2} value={artForm.summary} onChange={(e) => setArtForm({ ...artForm, summary: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Article Content</label>
            <textarea required minLength={30} rows={6} value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setArtModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg">Publish Guide</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(planTarget)} onClose={() => setPlanTarget(null)} title="Update Career Plan & Status">
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Appointment Status</label>
            <select value={planStatus} onChange={(e) => setPlanStatus(e.target.value as ConsultantAppointment['status'])} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="Requested">Requested</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Career Roadmap / Action Plan</label>
            <textarea rows={4} value={planText} onChange={(e) => setPlanText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Consultant Feedback</label>
            <textarea rows={3} value={planFeedback} onChange={(e) => setPlanFeedback(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPlanTarget(null)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg">Save Plan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
