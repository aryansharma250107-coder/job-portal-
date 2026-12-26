import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-helium';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI recruitment features.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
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
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  return JSON.parse(raw) as T;
}

export interface ResumeAnalysisResult {
  summary: string;
  overallReadiness: string;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  missingKeywords: string[];
  atsFormattingNotes: string[];
}

export async function analyzeResume(resumeText: string, targetRole?: string): Promise<ResumeAnalysisResult> {
  return runStructuredJson<ResumeAnalysisResult>(
    'You are an executive technical recruiter and career strategist. Analyze resumes thoroughly and give concrete, explainable, evidence-based feedback tied strictly to the text provided. Never invent experience.',
    `Target role: ${targetRole || 'General Senior Technical / Product Role'}\n\nResume content:\n${resumeText}`,
    {
      type: 'object',
      properties: {
        summary: { type: 'string', description: 'Concise 2-3 sentence executive summary of the candidate profile.' },
        overallReadiness: { type: 'string', description: 'Qualitative readiness assessment explaining fit for the target role.' },
        strengths: { type: 'array', items: { type: 'string' }, description: '3 to 5 specific strengths backed by resume evidence.' },
        weaknesses: { type: 'array', items: { type: 'string' }, description: '2 to 4 concrete gaps or vague phrasing areas.' },
        improvementSuggestions: { type: 'array', items: { type: 'string' }, description: '4 to 6 actionable rewrite suggestions.' },
        missingKeywords: { type: 'array', items: { type: 'string' }, description: 'Relevant domain skills or keywords absent from the resume.' },
        atsFormattingNotes: { type: 'array', items: { type: 'string' }, description: '2 to 3 ATS clarity and structure recommendations.' },
      },
      required: ['summary', 'overallReadiness', 'strengths', 'weaknesses', 'improvementSuggestions', 'missingKeywords', 'atsFormattingNotes'],
    }
  );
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
}): Promise<JobDescriptionResult> {
  return runStructuredJson<JobDescriptionResult>(
    'You are a Principal Talent Architect writing clear, inclusive, production-ready enterprise job descriptions. Avoid buzzwords and vague clichés.',
    `Generate a structured job description:\nRole: ${params.title}\nCompany: ${params.companyName}\nDepartment: ${params.department || 'Engineering / Product'}\nExperience: ${params.experienceLevel}\nWork Mode: ${params.workMode}\nCore Skills: ${params.skills}\nAdditional context: ${params.notes || 'Standard enterprise SaaS team.'}`,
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

export async function matchCandidateToJob(candidateText: string, jobText: string): Promise<CandidateMatchResult> {
  return runStructuredJson<CandidateMatchResult>(
    'You are an objective talent matching analyst. Provide transparent, evidence-backed candidate-to-job matching and skill gap explanations. Cite specific skills from both inputs.',
    `JOB SPECIFICATION:\n${jobText}\n\nCANDIDATE PROFILE / RESUME:\n${candidateText}`,
    {
      type: 'object',
      properties: {
        matchLevel: { type: 'string', description: 'e.g., Strong Fit, Partial Fit, or Stretch Candidate.' },
        fitScorePercent: { type: 'integer', description: 'Estimated alignment 0-100 grounded in explicit requirements.' },
        executiveExplanation: { type: 'string', description: 'Clear 2-3 sentence explanation of why the candidate matches or falls short.' },
        matchedSkills: { type: 'array', items: { type: 'string' } },
        missingSkills: { type: 'array', items: { type: 'string' } },
        skillGapRecommendations: { type: 'array', items: { type: 'string' }, description: 'Concrete steps or coursework to close the skill gap.' },
        screeningQuestions: { type: 'array', items: { type: 'string' }, description: '3 targeted recruiter screening questions for this specific candidate.' },
      },
      required: ['matchLevel', 'fitScorePercent', 'executiveExplanation', 'matchedSkills', 'missingSkills', 'skillGapRecommendations', 'screeningQuestions'],
    }
  );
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
): Promise<InterviewPackResult> {
  const persona =
    mode === 'candidate'
      ? 'You are a supportive career coach preparing a job seeker for an upcoming interview.'
      : 'You are a hiring bar-raiser designing structured, bias-free interview questions and evaluation rubrics for interviewers.';

  return runStructuredJson<InterviewPackResult>(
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
}

export async function aiCareerCoachReply(question: string, context: string): Promise<{ answer: string; actionItems: string[] }> {
  return runStructuredJson<{ answer: string; actionItems: string[] }>(
    'You are an expert JobConnect interview preparation and career advisor. Provide practical, concise, honest guidance.',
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
}
