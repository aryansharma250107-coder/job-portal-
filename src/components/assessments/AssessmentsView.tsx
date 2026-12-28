import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Play, Plus, XCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { Assessment, AssessmentResult, CustomUser, UserRole } from '../../types/models';
import { formatShortDate, Modal, SectionHeader, StatusIndicator } from '../ui/Primitives';

interface AssessmentCatalogItem extends Assessment {
  questionCount: number;
  myBestScore: number | null;
  myResults: AssessmentResult[];
  attemptsCount: number;
}

interface SafeQuestion {
  id: string;
  prompt: string;
  options: string[];
  points: number;
  difficulty?: string;
}

interface SubmissionReview {
  result: AssessmentResult;
  review: Array<{
    questionId: string;
    prompt: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export function AssessmentsView({
  user,
  onToast,
}: {
  user?: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const canAuthor = Boolean(
    user &&
      ([UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER] as UserRole[]).includes(user.role)
  );

  const [assessments, setAssessments] = useState<AssessmentCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [answersById, setAnswersById] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [reviewData, setReviewData] = useState<SubmissionReview | null>(null);

  // Authoring modals
  const [createOpen, setCreateOpen] = useState(false);
  const [newAsm, setNewAsm] = useState({
    title: '',
    category: 'Technical MCQ' as Assessment['category'],
    description: '',
    durationMinutes: 15,
    passingScore: 70,
    difficulty: 'Intermediate' as Assessment['difficulty'],
    randomizeQuestions: true,
  });
  const [qModalTarget, setQModalTarget] = useState<AssessmentCatalogItem | null>(null);
  const [newQ, setNewQ] = useState({
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctIndex: 0,
    points: 10,
    explanation: '',
  });

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ assessments: AssessmentCatalogItem[] }>('/api/assessments');
      setAssessments(data.assessments);
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const submitAssessment = useCallback(async () => {
    if (!activeAssessment || submitting) return;
    setSubmitting(true);
    try {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const data = await apiRequest<SubmissionReview>(
        `/api/assessments/${activeAssessment.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answersById, timeTakenSeconds: elapsed }),
        }
      );
      setReviewData(data);
      setActiveAssessment(null);
      loadCatalog();
      onToast(
        data.result.passed ? 'success' : 'info',
        `Assessment graded: ${data.result.scorePercent}% (${data.result.passed ? 'Passed' : 'Below passing threshold'}).`
      );
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }, [activeAssessment, answersById, startedAt, submitting, loadCatalog, onToast]);

  useEffect(() => {
    if (!activeAssessment || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          submitAssessment();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeAssessment, secondsLeft, submitAssessment]);

  const startTest = async (id: string) => {
    setReviewData(null);
    try {
      const data = await apiRequest<{ assessment: Assessment; questions: SafeQuestion[] }>(
        `/api/assessments/${id}/take`
      );
      setActiveAssessment(data.assessment);
      setQuestions(data.questions);
      setAnswersById({});
      setSecondsLeft(data.assessment.durationMinutes * 60);
      setStartedAt(Date.now());
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/assessments', {
        method: 'POST',
        body: JSON.stringify(newAsm),
      });
      onToast('success', 'Assessment created. Add questions from the card.');
      setCreateOpen(false);
      setNewAsm({ ...newAsm, title: '', description: '' });
      loadCatalog();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qModalTarget) return;
    try {
      const options = [newQ.optA, newQ.optB, newQ.optC, newQ.optD].map((o) => o.trim()).filter(Boolean);
      await apiRequest(`/api/assessments/${qModalTarget.id}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          prompt: newQ.prompt,
          options,
          correctIndex: Math.min(newQ.correctIndex, options.length - 1),
          points: newQ.points,
          explanation: newQ.explanation,
        }),
      });
      onToast('success', 'Question added to assessment bank.');
      setQModalTarget(null);
      setNewQ({ prompt: '', optA: '', optB: '', optC: '', optD: '', correctIndex: 0, points: 10, explanation: '' });
      loadCatalog();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (activeAssessment) {
    const answeredCount = Object.keys(answersById).length;
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-20">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 font-display">{activeAssessment.title}</h1>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
              Answered {answeredCount} of {questions.length} questions · Passing score {activeAssessment.passingScore}%
              {activeAssessment.randomizeQuestions ? ' · Randomized order' : ''}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className={`font-mono text-sm font-semibold tabular-nums inline-flex items-center gap-1.5 ${secondsLeft < 60 ? 'text-red-600' : 'text-slate-900'}`}>
              <Clock className="w-4 h-4" />
              {formatTimer(secondsLeft)}
            </span>
            <button
              onClick={submitAssessment}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              {submitting ? 'Grading...' : 'Submit Test'}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {questions.map((q, qIdx) => (
            <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <p className="text-sm font-semibold text-slate-900 leading-snug">
                <span className="font-mono text-xs text-slate-400 mr-2">0{qIdx + 1}.</span>
                {q.prompt}
              </p>
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answersById[q.id] === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`flex items-start gap-3 px-4 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                        selected
                          ? 'border-blue-700 bg-blue-50/50 text-slate-900 font-medium'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={selected}
                        onChange={() => setAnswersById((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className="mt-1 accent-blue-800"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Online Assessments & Question Bank"
        description="Timed technical MCQ, SQL, and aptitude tests with randomized delivery and server-side grading."
        action={
          canAuthor && (
            <button
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Create Assessment
            </button>
          )
        }
      />

      {reviewData && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 font-display">
                Assessment Result: {reviewData.result.scorePercent}%
              </h2>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                {reviewData.result.correctCount} / {reviewData.result.totalQuestions} correct · Time taken {reviewData.result.timeTakenSeconds}s
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusIndicator
                tone={reviewData.result.passed ? 'success' : 'danger'}
                label={reviewData.result.passed ? 'Passed' : 'Needs Review'}
              />
              <button onClick={() => setReviewData(null)} className="text-xs text-slate-600 border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50">
                Close Report
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {reviewData.review.map((item, idx) => (
              <div key={item.questionId} className="border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
                <div className="flex items-start gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <p className="font-semibold text-slate-900">
                    {idx + 1}. {item.prompt}
                  </p>
                </div>
                <p className="text-slate-600 pl-6 leading-relaxed">{item.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {assessments.map((asm) => (
            <div key={asm.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-500">
                  {asm.category} · {asm.difficulty}{asm.randomizeQuestions ? ' · Randomized' : ''}
                </p>
                <h3 className="text-base font-semibold text-slate-900 font-display mt-1.5 leading-snug">
                  {asm.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{asm.description}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600 tabular-nums">
                  <span>{asm.questionCount} questions</span>
                  <span>{asm.durationMinutes} min limit</span>
                  <span>Pass mark: {asm.passingScore}%</span>
                  <span>{asm.attemptsCount} total attempts</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                {canAuthor ? (
                  <button
                    onClick={() => setQModalTarget(asm)}
                    className="text-xs font-medium text-blue-800 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Question
                  </button>
                ) : asm.myBestScore !== null ? (
                  <div>
                    <p className="text-[11px] text-slate-500">Your best</p>
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {asm.myBestScore}%
                    </p>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Not attempted</span>
                )}
                <button
                  onClick={() => startTest(asm.id)}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  {asm.myBestScore !== null ? 'Retake Test' : 'Start Test'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {assessments.some((a) => a.myResults.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-xs font-semibold text-slate-800">My Assessment History</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {assessments.flatMap((asm) =>
              asm.myResults.map((r) => (
                <div key={r.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{asm.title}</p>
                    <p className="text-slate-500 tabular-nums">
                      Completed {formatShortDate(r.completedAt)} · {r.timeTakenSeconds}s
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {r.scorePercent}% ({r.correctCount}/{r.totalQuestions})
                    </span>
                    <StatusIndicator tone={r.passed ? 'success' : 'danger'} label={r.passed ? 'Passed' : 'Failed'} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Assessment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Assessment">
        <form onSubmit={handleCreateAssessment} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Title</label>
            <input required minLength={4} value={newAsm.title} onChange={(e) => setNewAsm({ ...newAsm, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Category</label>
              <select value={newAsm.category} onChange={(e) => setNewAsm({ ...newAsm, category: e.target.value as Assessment['category'] })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="Technical MCQ">Technical MCQ</option>
                <option value="SQL & Backend">SQL &amp; Backend</option>
                <option value="System Design">System Design</option>
                <option value="Aptitude">Aptitude</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Difficulty</label>
              <select value={newAsm.difficulty} onChange={(e) => setNewAsm({ ...newAsm, difficulty: e.target.value as Assessment['difficulty'] })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value="Entry">Entry</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Senior">Senior</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Duration (minutes)</label>
              <input type="number" min={5} max={120} value={newAsm.durationMinutes} onChange={(e) => setNewAsm({ ...newAsm, durationMinutes: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Passing Score (%)</label>
              <input type="number" min={10} max={100} value={newAsm.passingScore} onChange={(e) => setNewAsm({ ...newAsm, passingScore: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Description</label>
            <textarea required minLength={10} rows={3} value={newAsm.description} onChange={(e) => setNewAsm({ ...newAsm, description: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <label className="flex items-center gap-2 text-slate-700">
            <input type="checkbox" checked={newAsm.randomizeQuestions} onChange={(e) => setNewAsm({ ...newAsm, randomizeQuestions: e.target.checked })} className="accent-blue-800" />
            Randomize question order for each candidate attempt
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Create</button>
          </div>
        </form>
      </Modal>

      {/* Add Question Modal */}
      <Modal open={Boolean(qModalTarget)} onClose={() => setQModalTarget(null)} title={`Add Question — ${qModalTarget?.title || ''}`}>
        <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Prompt</label>
            <textarea required minLength={8} rows={2} value={newQ.prompt} onChange={(e) => setNewQ({ ...newQ, prompt: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input required placeholder="Option A" value={newQ.optA} onChange={(e) => setNewQ({ ...newQ, optA: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input required placeholder="Option B" value={newQ.optB} onChange={(e) => setNewQ({ ...newQ, optB: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input placeholder="Option C (optional)" value={newQ.optC} onChange={(e) => setNewQ({ ...newQ, optC: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input placeholder="Option D (optional)" value={newQ.optD} onChange={(e) => setNewQ({ ...newQ, optD: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Correct Option</label>
              <select value={newQ.correctIndex} onChange={(e) => setNewQ({ ...newQ, correctIndex: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Points</label>
              <input type="number" min={1} max={50} value={newQ.points} onChange={(e) => setNewQ({ ...newQ, points: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Explanation</label>
            <textarea required minLength={4} rows={2} value={newQ.explanation} onChange={(e) => setNewQ({ ...newQ, explanation: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setQModalTarget(null)} className="px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Add Question</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
