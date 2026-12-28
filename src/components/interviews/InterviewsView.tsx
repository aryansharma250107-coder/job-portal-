import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckSquare, ExternalLink, Video } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { Company, CustomUser, Interview, InterviewFeedback, Job, UserRole } from '../../types/models';
import { EmptyState, formatDateTime, Modal, SectionHeader, StatusIndicator } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface EnrichedInterview extends Interview {
  job: Job | null;
  company: Company | null;
  candidate: CustomUser;
  interviewer: CustomUser;
  feedbacks: InterviewFeedback[];
}

export function InterviewsView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const isStaff =
    user.role === UserRole.HR_MANAGER ||
    user.role === UserRole.RECRUITER ||
    user.role === UserRole.COMPANY_ADMIN ||
    user.role === UserRole.SUPER_ADMIN;

  const [interviews, setInterviews] = useState<EnrichedInterview[]>([]);
  const [loading, setLoading] = useState(true);

  const [feedbackTarget, setFeedbackTarget] = useState<EnrichedInterview | null>(null);
  const [techScore, setTechScore] = useState(4);
  const [commScore, setCommScore] = useState(4);
  const [probScore, setProbScore] = useState(4);
  const [recommendation, setRecommendation] = useState<'Strong Hire' | 'Hire' | 'Hold' | 'No Hire'>('Hire');
  const [comments, setComments] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<EnrichedInterview | null>(null);
  const [newTime, setNewTime] = useState('');

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ interviews: EnrichedInterview[] }>('/api/interviews');
      setInterviews(data.interviews);
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    try {
      await apiRequest(`/api/interviews/${feedbackTarget.id}/feedback`, {
        method: 'POST',
        body: JSON.stringify({
          technicalScore: Number(techScore),
          communicationScore: Number(commScore),
          problemSolvingScore: Number(probScore),
          recommendation,
          comments,
        }),
      });
      onToast('success', 'Interview evaluation saved and round marked Completed.');
      setFeedbackTarget(null);
      setComments('');
      loadInterviews();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !newTime) return;
    try {
      await apiRequest(`/api/interviews/${rescheduleTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ scheduledAt: new Date(newTime).toISOString() }),
      });
      onToast('success', 'Interview rescheduled.');
      setRescheduleTarget(null);
      loadInterviews();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Interview Schedule & Evaluations"
        description="Track upcoming rounds, meeting links, rescheduling, and structured interviewer scorecards."
      />
      <FeatureVideoBanner videoId="rec-interviews" user={user} />

      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : interviews.length === 0 ? (
        <EmptyState
          title="No interviews scheduled"
          description={
            isStaff
              ? 'Open the ATS Pipeline to schedule an interview round for any shortlisted candidate.'
              : 'When an employer invites you to an interview round, it will appear here with the meeting link.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {interviews.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-blue-800">{item.round} Round</p>
                    <h3 className="text-base font-semibold text-slate-900 font-display mt-0.5">
                      {item.job?.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.company?.name} ·{' '}
                      {isStaff
                        ? `Candidate: ${item.candidate.firstName} ${item.candidate.lastName}`
                        : `Interviewer: ${item.interviewer.firstName} ${item.interviewer.lastName}`}
                    </p>
                  </div>
                  <StatusIndicator
                    tone={
                      item.status === 'Completed'
                        ? 'success'
                        : item.status === 'Cancelled'
                        ? 'danger'
                        : item.status === 'Rescheduled'
                        ? 'warning'
                        : 'info'
                    }
                    label={item.status}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 border-y border-slate-100 py-3">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDateTime(item.scheduledAt)} ({item.durationMinutes} min)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-slate-400" />
                    {item.locationType}
                  </span>
                </div>

                {item.notes && <p className="text-xs text-slate-600 mt-3 leading-relaxed">{item.notes}</p>}

                {item.feedbacks?.length > 0 && (
                  <div className="mt-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">
                      Evaluation: {item.feedbacks[0].recommendation}
                    </p>
                    <p className="text-slate-600 tabular-nums">
                      Technical {item.feedbacks[0].technicalScore}/5 · Communication {item.feedbacks[0].communicationScore}/5 · Problem Solving {item.feedbacks[0].problemSolvingScore}/5
                    </p>
                    <p className="text-slate-500">{item.feedbacks[0].comments}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {item.status !== 'Completed' && item.status !== 'Cancelled' && (
                  <a
                    href={item.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
                  >
                    Meeting Link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {isStaff && item.status !== 'Completed' && (
                  <>
                    <button
                      onClick={() => {
                        setRescheduleTarget(item);
                        setNewTime(new Date(item.scheduledAt).toISOString().slice(0, 16));
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => setFeedbackTarget(item)}
                      className="px-3.5 py-2 text-xs font-medium text-blue-800 border border-blue-200 bg-blue-50/40 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5"
                    >
                      <CheckSquare className="w-3.5 h-3.5" /> Record Feedback
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Feedback Modal */}
      <Modal
        open={Boolean(feedbackTarget)}
        onClose={() => setFeedbackTarget(null)}
        title="Interview Evaluation Scorecard"
        subtitle={feedbackTarget ? `${feedbackTarget.candidate.firstName} ${feedbackTarget.candidate.lastName} · ${feedbackTarget.round}` : ''}
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Technical (1–5)</label>
              <input type="number" min={1} max={5} value={techScore} onChange={(e) => setTechScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Communication (1–5)</label>
              <input type="number" min={1} max={5} value={commScore} onChange={(e) => setCommScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Problem Solving (1–5)</label>
              <input type="number" min={1} max={5} value={probScore} onChange={(e) => setProbScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Hiring Recommendation</label>
            <select
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value as typeof recommendation)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Strong Hire">Strong Hire</option>
              <option value="Hire">Hire</option>
              <option value="Hold">Hold</option>
              <option value="No Hire">No Hire</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Structured Evaluation Notes</label>
            <textarea required minLength={5} rows={4} value={comments} onChange={(e) => setComments(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFeedbackTarget(null)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Save Evaluation</button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal open={Boolean(rescheduleTarget)} onClose={() => setRescheduleTarget(null)} title="Reschedule Interview" size="sm">
        <form onSubmit={handleReschedule} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">New Date &amp; Time</label>
            <input type="datetime-local" required value={newTime} onChange={(e) => setNewTime(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg">Update Schedule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
