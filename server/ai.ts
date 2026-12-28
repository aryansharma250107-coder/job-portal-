import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-helium';

export interface AiEnvelope<T> {
  source: 'gemini_ai' | 'rule_based_fallback';
  isAiGenerated: boolean;
  notice?: string;
  result: T;
}

const SKILL_DICTIONARY = [
  'python', 'django', 'django rest framework', 'drf', 'mysql', 'postgresql',
  'sql', 'react', 'typescript', 'javascript', 'html', 'css', 'bootstrap',
  'tailwind', 'redis', 'celery', 'docker', 'kubernetes', 'aws', 'terraform',
  'git', 'rest api', 'jwt', 'nlp', 'machine learning', 'chart.js', 'figma',
  'node.js', 'graphql', 'ci/cd', 'linux', 'prometheus', 'airflow', 'etl',
];

function extractKnownSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return SKILL_DICTIONARY.filter((s) => lower.includes(s)).map((s) =>
    s.replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function getClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function runStructuredJson<T>(
  systemInstruction: string,
  userPrompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getClient();
  const interaction = await ai.interactions.create({
    model: MODEL,
    input: userPrompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });
  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('The AI service returned an empty response.');
  }
  return JSON.parse(raw) as T;
}

const FALLBACK_NOTICE =
  'Rule-based fallback (not AI-generated) — configure GEMINI_API_KEY in Settings > Secrets for live Gemini AI analysis.';

export interface ResumeAnalysisResult {
  resumeScore: number;
  summary: string;
  overallReadiness: string;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  missingKeywords: string[];
  atsFormattingNotes: string[];
}

function fallbackAnalyzeResume(resumeText: string, targetRole?: string): AiEnvelope<ResumeAnalysisResult> {
  const found = extractKnownSkills(resumeText);
  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+%|\$\d+|\d+\+?\s*(years|yrs|ms|m\b|k\b)/i.test(resumeText);
  const desired = ['Python', 'Django', 'React', 'TypeScript', 'MySQL', 'Docker', 'AWS', 'CI/CD'];
  const missing = desired.filter((k) => !resumeText.toLowerCase().includes(k.toLowerCase()));

  const computedScore = Math.min(
    96,
    Math.max(38, 42 + found.length * 6 + (hasMetrics ? 14 : 0) + (wordCount >= 100 ? 10 : wordCount >= 60 ? 5 : 0))
  );

  return {
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      resumeScore: computedScore,
      summary: `Deterministic scan detected ${found.length} recognized technical skills across ${wordCount} words for ${targetRole || 'your target role'} (Score: ${computedScore}/100).`,
      overallReadiness: hasMetrics
        ? 'Contains measurable outcomes and recognizable keywords.'
        : 'Add quantified metrics (%, revenue, latency, team size) to strengthen impact.',
      strengths: found.length
        ? [`Detected skills: ${found.slice(0, 6).join(', ')}`, hasMetrics ? 'Includes numerical performance indicators.' : 'Structured readable content length.']
        : ['Readable text extracted successfully.'],
      weaknesses: [
        ...(!hasMetrics ? ['Few or no quantified impact metrics detected.'] : []),
        ...(wordCount < 60 ? ['Resume text appears brief; expand role outcomes.'] : []),
      ],
      improvementSuggestions: [
        'Lead each experience bullet with an action verb and measurable result.',
        'Mirror exact skill terms from the target job posting where truthful.',
        'Group skills cleanly into Languages, Frameworks, Databases, and Cloud.',
      ],
      missingKeywords: missing.slice(0, 6),
      atsFormattingNotes: [
        'Use standard section headings: Summary, Experience, Skills, Education.',
        'Avoid multi-column tables inside uploaded PDF/DOCX source files.',
      ],
    },
  };
}

export async function analyzeResume(resumeText: string, targetRole?: string): Promise<AiEnvelope<ResumeAnalysisResult>> {
  if (!hasGeminiKey()) return fallbackAnalyzeResume(resumeText, targetRole);
  try {
    const result = await runStructuredJson<ResumeAnalysisResult>(
      'You are an executive technical recruiter and career strategist. Analyze resumes thoroughly and give concrete, explainable, evidence-based feedback tied strictly to the text provided. Never invent experience.',
      `Target role: ${targetRole || 'General Senior Technical / Product Role'}\n\nResume content:\n${resumeText}`,
      {
        type: 'object',
        properties: {
          resumeScore: { type: 'integer' },
          summary: { type: 'string' },
          overallReadiness: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          weaknesses: { type: 'array', items: { type: 'string' } },
          improvementSuggestions: { type: 'array', items: { type: 'string' } },
          missingKeywords: { type: 'array', items: { type: 'string' } },
          atsFormattingNotes: { type: 'array', items: { type: 'string' } },
        },
        required: ['resumeScore', 'summary', 'overallReadiness', 'strengths', 'weaknesses', 'improvementSuggestions', 'missingKeywords', 'atsFormattingNotes'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallbackAnalyzeResume(resumeText, targetRole);
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface JobDescriptionResult {
  title: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  preferredSkills: string[];
  benefits: string[];
  interviewProcessOverview: string;
}

export async function generateJobDescription(params: {
  title: string;
  companyName: string;
  department?: string;
  experienceLevel: string;
  workMode: string;
  skills: string;
  notes?: string;
}): Promise<AiEnvelope<JobDescriptionResult>> {
  const skillList = params.skills.split(',').map((s) => s.trim()).filter(Boolean);
  const fallback = (): AiEnvelope<JobDescriptionResult> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      title: params.title,
      summary: `${params.companyName} is seeking a ${params.title} (${params.workMode}, ${params.experienceLevel}) to deliver production systems utilizing ${skillList.join(', ')}.`,
      responsibilities: [
        `Design, build, and maintain reliable software components using ${skillList.slice(0, 3).join(', ') || 'modern stack tools'}.`,
        'Collaborate across product, design, and engineering stakeholders to ship scoped milestones.',
        'Maintain automated test coverage, documentation, and peer code reviews.',
      ],
      qualifications: [
        `${params.experienceLevel} of relevant production experience.`,
        `Practical proficiency with ${skillList.join(', ') || 'core engineering fundamentals'}.`,
      ],
      preferredSkills: skillList,
      benefits: ['Competitive compensation', 'Flexible work policy', 'Learning & development stipend'],
      interviewProcessOverview: 'Recruiter Screen → Technical Round → Hiring Manager Discussion → Final Offer.',
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<JobDescriptionResult>(
      'You are a Principal Talent Architect writing clear, inclusive, production-ready enterprise job descriptions.',
      `Generate a structured job description:\nRole: ${params.title}\nCompany: ${params.companyName}\nDepartment: ${params.department || 'Engineering'}\nExperience: ${params.experienceLevel}\nWork Mode: ${params.workMode}\nCore Skills: ${params.skills}\nAdditional context: ${params.notes || ''}`,
      {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          responsibilities: { type: 'array', items: { type: 'string' } },
          qualifications: { type: 'array', items: { type: 'string' } },
          preferredSkills: { type: 'array', items: { type: 'string' } },
          benefits: { type: 'array', items: { type: 'string' } },
          interviewProcessOverview: { type: 'string' },
        },
        required: ['title', 'summary', 'responsibilities', 'qualifications', 'preferredSkills', 'benefits', 'interviewProcessOverview'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface CandidateMatchResult {
  matchLevel: string;
  fitScorePercent: number;
  executiveExplanation: string;
  matchedSkills: string[];
  missingSkills: string[];
  skillGapRecommendations: string[];
  screeningQuestions: string[];
}

function fallbackMatch(candidateText: string, jobText: string): AiEnvelope<CandidateMatchResult> {
  const jobSkills = extractKnownSkills(jobText);
  const candLower = candidateText.toLowerCase();
  const matched = jobSkills.filter((s) => candLower.includes(s.toLowerCase()));
  const missing = jobSkills.filter((s) => !candLower.includes(s.toLowerCase()));
  const pct = jobSkills.length ? Math.round((matched.length / jobSkills.length) * 100) : 50;
  const level = pct >= 75 ? 'Strong Fit' : pct >= 45 ? 'Partial Fit' : 'Stretch Candidate';

  return {
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      matchLevel: level,
      fitScorePercent: pct,
      executiveExplanation: `Rule-based keyword comparison matched ${matched.length} of ${jobSkills.length} recognized technical requirements (${pct}%). HR review is always required.`,
      matchedSkills: matched,
      missingSkills: missing,
      skillGapRecommendations: missing.length
        ? missing.map((s) => `Add hands-on project evidence or coursework demonstrating ${s}.`)
        : ['Core recognized skills overlap cleanly; emphasize leadership and architecture scale.'],
      screeningQuestions: [
        `Walk through a recent production project using ${matched[0] || 'your primary stack'}.`,
        ...(missing[0] ? [`How would you ramp up quickly on ${missing[0]} for this role?`] : []),
        'Describe a measurable technical or business bottleneck you resolved.',
      ],
    },
  };
}

export async function matchCandidateToJob(candidateText: string, jobText: string): Promise<AiEnvelope<CandidateMatchResult>> {
  if (!hasGeminiKey()) return fallbackMatch(candidateText, jobText);
  try {
    const result = await runStructuredJson<CandidateMatchResult>(
      'You are an objective talent matching analyst. Provide transparent, evidence-backed candidate-to-job matching and skill gap explanations. Never recommend auto-rejection solely from a score.',
      `JOB SPECIFICATION:\n${jobText}\n\nCANDIDATE PROFILE / RESUME:\n${candidateText}`,
      {
        type: 'object',
        properties: {
          matchLevel: { type: 'string' },
          fitScorePercent: { type: 'integer' },
          executiveExplanation: { type: 'string' },
          matchedSkills: { type: 'array', items: { type: 'string' } },
          missingSkills: { type: 'array', items: { type: 'string' } },
          skillGapRecommendations: { type: 'array', items: { type: 'string' } },
          screeningQuestions: { type: 'array', items: { type: 'string' } },
        },
        required: ['matchLevel', 'fitScorePercent', 'executiveExplanation', 'matchedSkills', 'missingSkills', 'skillGapRecommendations', 'screeningQuestions'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallbackMatch(candidateText, jobText);
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface InterviewPackResult {
  roleFocus: string;
  questions: Array<{
    round: string;
    question: string;
    whatGoodLooksLike: string;
    followUp: string;
  }>;
  prepTips: string[];
}

export async function generateInterviewQuestions(
  jobTitle: string,
  skills: string,
  experienceLevel: string,
  mode: 'interviewer' | 'candidate'
): Promise<AiEnvelope<InterviewPackResult>> {
  const skillArr = skills.split(',').map((s) => s.trim()).filter(Boolean);
  const fallback = (): AiEnvelope<InterviewPackResult> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      roleFocus: `${jobTitle} (${experienceLevel}) — ${skills}`,
      questions: [
        {
          round: 'Screening',
          question: `What project best demonstrates your experience with ${skillArr[0] || jobTitle}?`,
          whatGoodLooksLike: 'Clear ownership, concrete architecture choices, and measurable outcomes.',
          followUp: 'What trade-offs would you revisit if rebuilding it today?',
        },
        {
          round: 'Technical',
          question: `How do you optimize performance and reliability when working with ${skillArr[1] || 'databases and APIs'}?`,
          whatGoodLooksLike: 'Discusses indexing, caching, monitoring, and failure recovery.',
          followUp: 'How did you verify your optimization improved real user latency?',
        },
        {
          round: 'Behavioral',
          question: 'Describe a time you resolved a disagreement on technical direction with a teammate.',
          whatGoodLooksLike: 'Evidence-driven collaboration and focus on customer outcomes.',
          followUp: 'What did you learn from that collaboration?',
        },
      ],
      prepTips: ['Prepare 3 quantified project stories using Situation–Task–Action–Result.', 'Review core fundamentals for each listed skill.'],
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const persona =
      mode === 'candidate'
        ? 'You are a supportive career coach preparing a job seeker for an upcoming interview.'
        : 'You are a hiring bar-raiser designing structured, bias-free interview questions and evaluation rubrics.';
    const result = await runStructuredJson<InterviewPackResult>(
      persona,
      `Role: ${jobTitle}\nExperience level: ${experienceLevel}\nKey skills: ${skills}\nGenerate 6 realistic structured interview questions spanning Screening, Technical, System Design, and Behavioral rounds.`,
      {
        type: 'object',
        properties: {
          roleFocus: { type: 'string' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                round: { type: 'string' },
                question: { type: 'string' },
                whatGoodLooksLike: { type: 'string' },
                followUp: { type: 'string' },
              },
              required: ['round', 'question', 'whatGoodLooksLike', 'followUp'],
            },
          },
          prepTips: { type: 'array', items: { type: 'string' } },
        },
        required: ['roleFocus', 'questions', 'prepTips'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export async function aiCareerCoachReply(
  question: string,
  context: string
): Promise<AiEnvelope<{ answer: string; actionItems: string[] }>> {
  const fallback = (): AiEnvelope<{ answer: string; actionItems: string[] }> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      answer:
        'Structure technical and career responses clearly: state the problem and constraints, describe the concrete actions you personally took, highlight the measurable outcome, and close with one lesson learned.',
      actionItems: [
        'Quantify impact with numbers (latency, cost, conversion, or delivery speed).',
        'Practice explaining trade-offs aloud in under 2 minutes.',
        'Prepare 2 thoughtful questions about the team’s architecture and roadmap.',
      ],
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<{ answer: string; actionItems: string[] }>(
      'You are an expert HireSmart AI interview preparation and career advisor.',
      `Candidate context: ${context}\n\nQuestion: ${question}`,
      {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          actionItems: { type: 'array', items: { type: 'string' } },
        },
        required: ['answer', 'actionItems'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export async function improveResumeSummary(
  currentSummary: string,
  targetRole: string,
  skills: string[]
): Promise<AiEnvelope<{ improvedSummary: string; tips: string[] }>> {
  const fallback = (): AiEnvelope<{ improvedSummary: string; tips: string[] }> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      improvedSummary: `${targetRole} specializing in ${skills.slice(0, 5).join(', ') || 'full-stack engineering'}. Proven track record delivering scalable, maintainable systems and measurable business improvements across cross-functional product teams.`,
      tips: [
        'Replace generic adjectives with specific years of experience and domain scope.',
        'Include one headline metric (e.g., latency reduced, uptime maintained, or revenue impacted).',
      ],
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<{ improvedSummary: string; tips: string[] }>(
      'You are an executive resume writer. Rewrite summaries concisely (2–3 sentences) without inventing unverified achievements.',
      `Target role: ${targetRole}\nCore skills: ${skills.join(', ')}\nCurrent summary: ${currentSummary}`,
      {
        type: 'object',
        properties: {
          improvedSummary: { type: 'string' },
          tips: { type: 'array', items: { type: 'string' } },
        },
        required: ['improvedSummary', 'tips'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface RankedCandidate {
  applicationId: string;
  candidateName: string;
  jobTitle: string;
  rankScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  recommendationNote: string;
}

export function computeExplainableRanking(
  candidates: Array<{
    applicationId: string;
    candidateName: string;
    jobTitle: string;
    requiredSkills: string[];
    candidateSkills: string[];
    experienceYears: number;
    experienceMin: number;
    hrRubricScore: number;
  }>
): AiEnvelope<RankedCandidate[]> {
  // Deterministic explainable scoring (never auto-rejects; HR always reviews & overrides)
  const ranked: RankedCandidate[] = candidates
    .map((c) => {
      const candSet = c.candidateSkills.map((s) => s.toLowerCase());
      const matched = c.requiredSkills.filter((r) =>
        candSet.some((cs) => cs.includes(r.toLowerCase()) || r.toLowerCase().includes(cs))
      );
      const missing = c.requiredSkills.filter((r) => !matched.includes(r));
      const skillPct = c.requiredSkills.length ? (matched.length / c.requiredSkills.length) * 60 : 30;
      const expScore = c.experienceYears >= c.experienceMin ? 20 : Math.max(5, Math.round((c.experienceYears / Math.max(1, c.experienceMin)) * 20));
      const hrBonus = c.hrRubricScore > 0 ? Math.round((c.hrRubricScore / 100) * 20) : 10;
      const total = Math.min(100, Math.round(skillPct + expScore + hrBonus));

      return {
        applicationId: c.applicationId,
        candidateName: c.candidateName,
        jobTitle: c.jobTitle,
        rankScore: total,
        matchedSkills: matched,
        missingSkills: missing,
        explanation: `Skill overlap ${matched.length}/${c.requiredSkills.length} (${Math.round(skillPct)}/60) · Experience ${c.experienceYears}y vs ${c.experienceMin}y min (${expScore}/20) · HR rubric (${hrBonus}/20).`,
        recommendationNote:
          total >= 80
            ? 'Prioritize for HR review & technical screen.'
            : total >= 55
            ? 'Partial match — review portfolio & transferable experience before deciding.'
            : 'Lower keyword overlap — verify resume manually (never auto-reject on score alone).',
      };
    })
    .sort((a, b) => b.rankScore - a.rankScore);

  return {
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice:
      'Transparent rule-based ranking (60% skill overlap, 20% experience fit, 20% HR rubric). Candidates are never auto-rejected; HR makes all final decisions.',
    result: ranked,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// HireSmart AI Extended Engines
// ─────────────────────────────────────────────────────────────────────────────

export interface AnswerEvaluationResult {
  score: number;
  ratingLabel: string;
  strengths: string[];
  improvements: string[];
  sampleImprovedAnswer: string;
}

export async function evaluateMockInterviewAnswer(params: {
  jobTitle: string;
  question: string;
  answer: string;
}): Promise<AiEnvelope<AnswerEvaluationResult>> {
  const words = params.answer.trim().split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\d+%|\$\d+|\d+\s*(ms|sec|users|hrs|days|x|k\b|m\b)/i.test(params.answer);
  const fallback = (): AiEnvelope<AnswerEvaluationResult> => {
    const score = Math.min(92, Math.max(40, 48 + Math.min(24, words) + (hasMetrics ? 14 : 0)));
    return {
      source: 'rule_based_fallback',
      isAiGenerated: false,
      notice: FALLBACK_NOTICE,
      result: {
        score,
        ratingLabel: score >= 78 ? 'Strong Response' : score >= 60 ? 'Solid Foundation' : 'Needs More Detail',
        strengths: [
          words >= 40 ? 'Provides substantive context and length.' : 'Clear and concise attempt.',
          ...(hasMetrics ? ['Includes concrete numerical evidence.'] : []),
        ],
        improvements: [
          ...(!hasMetrics ? ['Add measurable outcomes (%, latency, users, or business impact).'] : []),
          'Explicitly outline the Situation, Task, Action you owned, and final Result (STAR).',
          'Mention one trade-off or alternative approach you considered.',
        ],
        sampleImprovedAnswer: `In my previous ${params.jobTitle} project, I identified the core bottleneck affecting reliability, designed and deployed a targeted fix with automated tests, and verified measurable improvements in latency and team velocity.`,
      },
    };
  };

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<AnswerEvaluationResult>(
      'You are an encouraging, rigorous technical interviewer evaluating candidate practice answers for HireSmart AI. Score honestly from 0 to 100 and give actionable STAR-aligned feedback.',
      `Role: ${params.jobTitle}\nQuestion: ${params.question}\nCandidate Answer:\n${params.answer}`,
      {
        type: 'object',
        properties: {
          score: { type: 'integer' },
          ratingLabel: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } },
          sampleImprovedAnswer: { type: 'string' },
        },
        required: ['score', 'ratingLabel', 'strengths', 'improvements', 'sampleImprovedAnswer'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface SkillGapCourseResult {
  compatibilityPercent: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedCourses: Array<{
    skill: string;
    courseTitle: string;
    provider: string;
    estimatedWeeks: number;
    level: string;
  }>;
  summary: string;
}

export async function analyzeSkillGapWithCourses(params: {
  candidateSkills: string;
  targetRole: string;
  jobRequirements: string;
}): Promise<AiEnvelope<SkillGapCourseResult>> {
  const reqSkills = extractKnownSkills(params.jobRequirements);
  const candLower = params.candidateSkills.toLowerCase();
  const matched = reqSkills.filter((s) => candLower.includes(s.toLowerCase()));
  const missing = reqSkills.filter((s) => !candLower.includes(s.toLowerCase()));
  const pct = reqSkills.length ? Math.round((matched.length / reqSkills.length) * 100) : 60;

  const fallback = (): AiEnvelope<SkillGapCourseResult> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      compatibilityPercent: pct,
      matchedSkills: matched,
      missingSkills: missing,
      recommendedCourses: (missing.length ? missing : ['System Design', 'Cloud Architecture'])
        .slice(0, 4)
        .map((skill, idx) => ({
          skill,
          courseTitle: `Practical ${skill} for ${params.targetRole}`,
          provider: idx % 2 === 0 ? 'Coursera / Industry Track' : 'Official Docs & Certification',
          estimatedWeeks: idx % 2 === 0 ? 4 : 3,
          level: idx === 0 ? 'Intermediate' : 'Core',
        })),
      summary: `Rule-based comparison matched ${matched.length} of ${reqSkills.length} recognized skills (${pct}%) for ${params.targetRole}.`,
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<SkillGapCourseResult>(
      'You are a career learning architect for HireSmart AI. Compare candidate skills to job requirements and recommend realistic, well-known courses and certifications without fabricating fake URLs.',
      `Target Role: ${params.targetRole}\nCandidate Skills: ${params.candidateSkills}\nJob Requirements: ${params.jobRequirements}`,
      {
        type: 'object',
        properties: {
          compatibilityPercent: { type: 'integer' },
          matchedSkills: { type: 'array', items: { type: 'string' } },
          missingSkills: { type: 'array', items: { type: 'string' } },
          recommendedCourses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                courseTitle: { type: 'string' },
                provider: { type: 'string' },
                estimatedWeeks: { type: 'integer' },
                level: { type: 'string' },
              },
              required: ['skill', 'courseTitle', 'provider', 'estimatedWeeks', 'level'],
            },
          },
          summary: { type: 'string' },
        },
        required: ['compatibilityPercent', 'matchedSkills', 'missingSkills', 'recommendedCourses', 'summary'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface CareerRoadmapResult {
  targetRole: string;
  estimatedMonths: number;
  overview: string;
  phases: Array<{
    phaseNumber: number;
    title: string;
    durationWeeks: number;
    skills: string[];
    milestones: string[];
    recommendedCert: string;
  }>;
}

export async function generateCareerRoadmap(params: {
  currentRole: string;
  targetRole: string;
  currentSkills: string;
  experienceYears: number;
}): Promise<AiEnvelope<CareerRoadmapResult>> {
  const fallback = (): AiEnvelope<CareerRoadmapResult> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      targetRole: params.targetRole,
      estimatedMonths: 6,
      overview: `Structured 4-phase roadmap moving from ${params.currentRole} (${params.experienceYears} yrs) toward ${params.targetRole}.`,
      phases: [
        {
          phaseNumber: 1,
          title: 'Core Foundations & Gap Audit',
          durationWeeks: 4,
          skills: params.currentSkills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3),
          milestones: ['Audit target job descriptions', 'Refresh data structures & SQL fundamentals'],
          recommendedCert: 'Role Fundamentals Badge',
        },
        {
          phaseNumber: 2,
          title: 'Applied Architecture & Tooling',
          durationWeeks: 6,
          skills: ['REST APIs', 'Docker', 'Automated Testing'],
          milestones: ['Build 1 production-grade portfolio project', 'Add CI/CD checks and documentation'],
          recommendedCert: 'Cloud Practitioner / Associate',
        },
        {
          phaseNumber: 3,
          title: 'Scale, Security & Observability',
          durationWeeks: 6,
          skills: ['Security Best Practices', 'Caching', 'System Design'],
          milestones: ['Benchmark and optimize query latency', 'Document architectural trade-offs'],
          recommendedCert: 'Security or Platform Specialty',
        },
        {
          phaseNumber: 4,
          title: 'Interview Readiness & Launch',
          durationWeeks: 4,
          skills: ['Mock Interviews', 'Resume Positioning', 'Salary Negotiation'],
          milestones: ['Complete 3 AI mock interviews', 'Apply to top matched roles'],
          recommendedCert: 'Portfolio Showcase Complete',
        },
      ],
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<CareerRoadmapResult>(
      'You are a Principal Career Strategist for HireSmart AI. Create a practical, phased career progression roadmap tailored to the candidate.',
      `Current Role: ${params.currentRole}\nTarget Role: ${params.targetRole}\nYears of Experience: ${params.experienceYears}\nCurrent Skills: ${params.currentSkills}`,
      {
        type: 'object',
        properties: {
          targetRole: { type: 'string' },
          estimatedMonths: { type: 'integer' },
          overview: { type: 'string' },
          phases: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                phaseNumber: { type: 'integer' },
                title: { type: 'string' },
                durationWeeks: { type: 'integer' },
                skills: { type: 'array', items: { type: 'string' } },
                milestones: { type: 'array', items: { type: 'string' } },
                recommendedCert: { type: 'string' },
              },
              required: ['phaseNumber', 'title', 'durationWeeks', 'skills', 'milestones', 'recommendedCert'],
            },
          },
        },
        required: ['targetRole', 'estimatedMonths', 'overview', 'phases'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface CoverLetterResult {
  subjectLine: string;
  coverLetterText: string;
  toneSummary: string;
}

export async function generateCoverLetter(params: {
  candidateName: string;
  candidateSummary: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  tone: 'Professional' | 'Confident' | 'Concise';
}): Promise<AiEnvelope<CoverLetterResult>> {
  const fallback = (): AiEnvelope<CoverLetterResult> => ({
    source: 'rule_based_fallback',
    isAiGenerated: false,
    notice: FALLBACK_NOTICE,
    result: {
      subjectLine: `Application: ${params.jobTitle} — ${params.candidateName}`,
      toneSummary: `${params.tone} template draft`,
      coverLetterText: `Dear Hiring Team at ${params.companyName},\n\nI am excited to apply for the ${params.jobTitle} position. ${params.candidateSummary}\n\nAfter reviewing your requirements, I am confident my hands-on experience delivering reliable, user-focused solutions aligns strongly with ${params.companyName}'s goals. I welcome the opportunity to discuss how my background can contribute immediately to your team.\n\nSincerely,\n${params.candidateName}`,
    },
  });

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<CoverLetterResult>(
      'You are an executive career writer for HireSmart AI. Write authentic, tailored, fluff-free cover letters based strictly on the provided candidate details and job description.',
      `Candidate: ${params.candidateName}\nTone: ${params.tone}\nProfile Summary: ${params.candidateSummary}\nTarget Role: ${params.jobTitle} at ${params.companyName}\nJob Description:\n${params.jobDescription}`,
      {
        type: 'object',
        properties: {
          subjectLine: { type: 'string' },
          coverLetterText: { type: 'string' },
          toneSummary: { type: 'string' },
        },
        required: ['subjectLine', 'coverLetterText', 'toneSummary'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface SalaryPredictionResult {
  currency: string;
  estimatedMin: number;
  estimatedMedian: number;
  estimatedMax: number;
  marketDemand: string;
  keyDrivers: string[];
  disclaimer: string;
}

export async function predictSalaryRange(params: {
  role: string;
  skills: string;
  experienceYears: number;
  location: string;
}): Promise<AiEnvelope<SalaryPredictionResult>> {
  const locLower = params.location.toLowerCase();
  const isIndia = /india|bangalore|bengaluru|ahmedabad|surat|mumbai|delhi|pune|hyderabad|gujarat|noida/.test(locLower);
  const skillCount = params.skills.split(',').filter((s) => s.trim()).length;

  const fallback = (): AiEnvelope<SalaryPredictionResult> => {
    if (isIndia) {
      const base = 550000 + params.experienceYears * 280000 + skillCount * 45000;
      const min = Math.round((base * 0.85) / 10000) * 10000;
      const max = Math.round((base * 1.25) / 10000) * 10000;
      return {
        source: 'rule_based_fallback',
        isAiGenerated: false,
        notice: FALLBACK_NOTICE,
        result: {
          currency: 'INR',
          estimatedMin: min,
          estimatedMedian: Math.round((min + max) / 2),
          estimatedMax: max,
          marketDemand: params.experienceYears >= 3 ? 'High Demand' : 'Steady Demand',
          keyDrivers: [`${params.experienceYears} yrs experience`, `${skillCount} listed technical skills`, `Market band: ${params.location}`],
          disclaimer: 'Estimate only — not a guaranteed offer. Actual compensation depends on company stage, interview performance, equity, and benefits.',
        },
      };
    }
    const base = 72000 + params.experienceYears * 14500 + skillCount * 2200;
    const min = Math.round((base * 0.88) / 1000) * 1000;
    const max = Math.round((base * 1.22) / 1000) * 1000;
    return {
      source: 'rule_based_fallback',
      isAiGenerated: false,
      notice: FALLBACK_NOTICE,
      result: {
        currency: 'USD',
        estimatedMin: min,
        estimatedMedian: Math.round((min + max) / 2),
        estimatedMax: max,
        marketDemand: params.experienceYears >= 3 ? 'Strong Market' : 'Competitive Entry Band',
        keyDrivers: [`${params.experienceYears} yrs experience`, `${skillCount} listed technical skills`, `Location band: ${params.location}`],
        disclaimer: 'Estimate only — not a guaranteed offer. Actual compensation depends on company stage, interview performance, equity, and benefits.',
      },
    };
  };

  if (!hasGeminiKey()) return fallback();
  try {
    const result = await runStructuredJson<SalaryPredictionResult>(
      'You are a compensation analyst for HireSmart AI. Provide realistic annual base salary band estimates (INR for Indian locations, USD otherwise). Always include a clear disclaimer that estimates are informational only.',
      `Role: ${params.role}\nExperience: ${params.experienceYears} years\nLocation: ${params.location}\nSkills: ${params.skills}`,
      {
        type: 'object',
        properties: {
          currency: { type: 'string' },
          estimatedMin: { type: 'integer' },
          estimatedMedian: { type: 'integer' },
          estimatedMax: { type: 'integer' },
          marketDemand: { type: 'string' },
          keyDrivers: { type: 'array', items: { type: 'string' } },
          disclaimer: { type: 'string' },
        },
        required: ['currency', 'estimatedMin', 'estimatedMedian', 'estimatedMax', 'marketDemand', 'keyDrivers', 'disclaimer'],
      }
    );
    return { source: 'gemini_ai', isAiGenerated: true, result };
  } catch (err) {
    const fb = fallback();
    fb.notice = `AI service unavailable (${(err as Error).message}). Showing rule-based fallback (not AI-generated).`;
    return fb;
  }
}

export interface SuspiciousJobReport {
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  flags: string[];
  recommendation: string;
}

export function detectSuspiciousJob(job: {
  title: string;
  description: string;
  salaryMin: number;
  salaryMax: number;
  companyVerified: boolean;
  hasReports: number;
}): SuspiciousJobReport {
  const text = `${job.title} ${job.description}`.toLowerCase();
  const flags: string[] = [];
  let score = 0;

  if (/wire transfer|registration fee|pay upfront|crypto payment|security deposit|western union/i.test(text)) {
    flags.push('Mentions upfront payment or wire transfer keywords');
    score += 50;
  }
  if (/whatsapp only|telegram only|dm for salary|no interview required|guaranteed income/i.test(text)) {
    flags.push('Contains off-platform contact or unrealistic hiring promise');
    score += 35;
  }
  if (job.salaryMax > 650000 || (job.salaryMin > 0 && job.salaryMax > job.salaryMin * 4)) {
    flags.push('Unusually wide or inflated compensation range');
    score += 20;
  }
  if (job.description.trim().length < 60) {
    flags.push('Very short or vague job description (< 60 chars)');
    score += 15;
  }
  if (!job.companyVerified) {
    flags.push('Employer company profile is not yet verified');
    score += 15;
  }
  if (job.hasReports > 0) {
    flags.push(`Reported ${job.hasReports} time(s) by users`);
    score += Math.min(40, job.hasReports * 25);
  }

  const finalScore = Math.min(100, score);
  const riskLevel: 'Low' | 'Medium' | 'High' =
    finalScore >= 55 ? 'High' : finalScore >= 25 ? 'Medium' : 'Low';

  return {
    riskScore: finalScore,
    riskLevel,
    flags: flags.length ? flags : ['No scam indicators detected in automated scan.'],
    recommendation:
      riskLevel === 'High'
        ? 'Pause listing immediately for manual Super Admin review.'
        : riskLevel === 'Medium'
        ? 'Verify employer documents and compensation range.'
        : 'Appears legitimate based on automated heuristics.',
  };
}

