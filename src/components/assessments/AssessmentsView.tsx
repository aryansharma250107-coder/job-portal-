import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Play, XCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { Assessment, AssessmentResult } from '../../types/models';
import { formatShortDate, SectionHeader, StatusIndicator } from '../ui/Primitives';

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
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [assessments, setAssessments] = useState<AssessmentCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [reviewData, setReviewData] = useState<SubmissionReview | null>(null);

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
          body: JSON.stringify({ answers, timeTakenSeconds: elapsed }),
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
  }, [activeAssessment, answers, startedAt, submitting, loadCatalog, onToast]);

  // Live countdown timer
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
      setAnswers(new Array(data.questions.length).fill(-1));
      setSecondsLeft(data.assessment.durationMinutes * 60);
      setStartedAt(Date.now());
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
    const answeredCount = answers.filter((a) => a >= 0).length;
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-20">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 font-display">{activeAssessment.title}</h1>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
              Answered {answeredCount} of {questions.length} questions · Passing score {activeAssessment.passingScore}%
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
                  const selected = answers[qIdx] === optIdx;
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
                        onChange={() => {
                          setAnswers((prev) => {
                            const next = [...prev];
                            next[qIdx] = optIdx;
                            return next;
                          });
                        }}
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
        title="Online Assessments"
        description="Timed technical MCQ, relational database, and aptitude tests with server-side automatic scoring."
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
                  {asm.category} · {asm.difficulty}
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

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                {asm.myBestScore !== null ? (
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
    </div>
  );
}
