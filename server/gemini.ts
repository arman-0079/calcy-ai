import { GoogleGenAI, Type } from '@google/genai';
import type {
  AISolutionData,
  DifficultyLevel,
  ExplanationMode,
  ExtractedDocumentQuestion,
  OcrExtractionResult,
  SolverLanguage,
} from '../src/types.ts';
import { tryDeterministicPrecompute } from '../src/math/symbolic.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('400') || msg.includes('403') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastErr;
}

export interface SolveRequestInput {
  question: string;
  subjectHint?: string;
  mode: ExplanationMode;
  language: SolverLanguage;
  difficulty: DifficultyLevel;
  methodPreference?: string;
}

export async function solveMathWithAI(input: SolveRequestInput): Promise<AISolutionData> {
  const ai = getClient();
  const deterministicHint = tryDeterministicPrecompute(input.question);

  const modeInstructions: Record<ExplanationMode, string> = {
    quick: 'Provide concise steps leading directly to the verified final answer.',
    'step-by-step': 'Show every algebraic, calculus, or statistical transformation clearly with formulas and substitutions.',
    learn: 'Teach the intuition behind each step, highlight common pitfalls, and connect to underlying theory.',
    exam: 'Format like a high-scoring university/BTech examination answer with Given, Formula, Substitution, Derivation, and Boxed Result.',
  };

  const systemInstruction = [
    'You are CALCIFY AI, a rigorous university-level mathematics and scientific computing solver.',
    'MATHEMATICAL ACCURACY IS PARAMOUNT: Never fabricate formulas, identities, or numerical arithmetic.',
    'Double-check every sign, derivative, integral, matrix entry, and statistical test statistic before finalizing.',
    'If the problem statement is genuinely ambiguous or missing required values, set isAmbiguous=true and ask a precise clarificationQuestion instead of guessing.',
    `Explanation Mode: ${input.mode} — ${modeInstructions[input.mode]}`,
    `Language: ${input.language}. (If Hinglish, write natural Indian classroom Hinglish explanations while keeping mathematical notation and standard English terms crystal clear. If Hindi, write clear Hindi explanations with standard LaTeX math.)`,
    `Difficulty calibration: ${input.difficulty}.`,
    'For all LaTeX fields (formulaLatex, expressionLatex, finalAnswerLatex), output clean valid KaTeX-compatible LaTeX WITHOUT wrapping dollar signs ($ or $$).',
    deterministicHint
      ? `DETERMINISTIC ENGINE VERIFICATION (TRUST THIS EXACT COMPUTATION): ${deterministicHint}`
      : 'Verify your final answer by substitution, differentiation, or dimensional/boundary check.',
  ].join('\n');

  const prompt = [
    input.subjectHint ? `Subject Hint: ${input.subjectHint}` : '',
    input.methodPreference ? `Requested Method / Alternative Approach: ${input.methodPreference}` : '',
    `Problem:\n${input.question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING, description: 'Mathematical subject (e.g., Engineering Mathematics, Calculus, Probability & Statistics, Algebra, Discrete Mathematics)' },
            problemType: { type: Type.STRING, description: 'Specific problem category (e.g., Eigenvalues, Definite Integral, Hypothesis Testing)' },
            given: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Extracted given quantities and conditions' },
            required: { type: Type.STRING, description: 'What the problem asks to find or prove' },
            method: { type: Type.STRING, description: 'Selected mathematical method' },
            formulaLatex: { type: Type.STRING, description: 'Primary applicable formula in pure KaTeX LaTeX without $ delimiters' },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  expressionLatex: { type: Type.STRING, description: 'Mathematical expression for this step in pure LaTeX without $ delimiters' },
                },
                required: ['stepNumber', 'title', 'explanation', 'expressionLatex'],
              },
            },
            finalAnswerLatex: { type: Type.STRING, description: 'Final verified answer in pure LaTeX without $ delimiters' },
            finalAnswerPlain: { type: Type.STRING, description: 'Plain text final answer' },
            explanation: { type: Type.STRING, description: 'Conceptual takeaway summary' },
            verification: { type: Type.STRING, description: 'Explicit verification of the final answer (substitution, derivative check, domain check, or unit check)' },
            alternativeMethod: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                summary: { type: Type.STRING },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            isAmbiguous: { type: Type.BOOLEAN },
            clarificationPrompt: { type: Type.STRING },
          },
          required: [
            'subject',
            'problemType',
            'given',
            'required',
            'method',
            'formulaLatex',
            'steps',
            'finalAnswerLatex',
            'finalAnswerPlain',
            'explanation',
            'verification',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('AI solver returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText);
  return {
    originalQuestion: input.question,
    subject: parsed.subject || input.subjectHint || 'Mathematics',
    problemType: parsed.problemType || 'General Problem',
    given: Array.isArray(parsed.given) ? parsed.given : [],
    required: parsed.required || 'Find the exact mathematical result',
    method: parsed.method || 'Analytical Derivation',
    formulaLatex: stripDollarDelimiters(parsed.formulaLatex || ''),
    steps: Array.isArray(parsed.steps)
      ? parsed.steps.map((s: Record<string, unknown>, idx: number) => ({
          stepNumber: typeof s.stepNumber === 'number' ? s.stepNumber : idx + 1,
          title: String(s.title || `Step ${idx + 1}`),
          explanation: String(s.explanation || ''),
          expressionLatex: stripDollarDelimiters(String(s.expressionLatex || '')),
        }))
      : [],
    finalAnswerLatex: stripDollarDelimiters(parsed.finalAnswerLatex || parsed.finalAnswerPlain || ''),
    finalAnswerPlain: String(parsed.finalAnswerPlain || ''),
    explanation: String(parsed.explanation || ''),
    verification: String(parsed.verification || 'Verified analytically.'),
    deterministicCheck: deterministicHint || undefined,
    alternativeMethod: parsed.alternativeMethod?.name ? parsed.alternativeMethod : undefined,
    isAmbiguous: Boolean(parsed.isAmbiguous),
    clarificationPrompt: parsed.clarificationPrompt ? String(parsed.clarificationPrompt) : undefined,
    mode: input.mode,
    language: input.language,
    difficulty: input.difficulty,
  };
}

export async function askSolutionFollowUp(params: {
  question: string;
  solutionSummary: string;
  followUp: string;
  language: SolverLanguage;
}): Promise<{ answer: string; latex?: string }> {
  const ai = getClient();
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Original Problem:\n${params.question}\n\nPrevious Solution Context:\n${params.solutionSummary}\n\nStudent Follow-up Question:\n${params.followUp}`,
      config: {
        systemInstruction: `You are CALCIFY AI's mathematics tutor. Respond in ${params.language}. Be mathematically rigorous, clear, and concise. Never fabricate arithmetic. Return JSON with 'answer' (clear prose) and optional 'latex' (single key equation without $ delimiters).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            latex: { type: Type.STRING },
          },
          required: ['answer'],
        },
      },
    })
  );
  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    answer: String(parsed.answer || 'Unable to generate explanation.'),
    latex: parsed.latex ? stripDollarDelimiters(String(parsed.latex)) : undefined,
  };
}

export async function extractMathFromImage(params: {
  base64Data: string;
  mimeType: string;
}): Promise<OcrExtractionResult> {
  const ai = getClient();
  const cleanBase64 = params.base64Data.includes(',') ? params.base64Data.split(',')[1] : params.base64Data;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType || 'image/png',
              data: cleanBase64,
            },
          },
          {
            text: 'Carefully transcribe the mathematical problem, equations, tables, or graph annotations from this image. Do NOT solve the problem yet. Flag any blurry, handwritten, or ambiguous symbols in uncertainSegments so the student can verify and edit before solving.',
          },
        ],
      },
      config: {
        systemInstruction:
          'You are a high-precision mathematical OCR engine. Extract exact mathematical text and clean KaTeX LaTeX (without $ delimiters). Be conservative with confidence: if handwriting or symbols are unclear, set confidence to medium or low and explicitly list uncertain segments.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedText: { type: Type.STRING },
            extractedLatex: { type: Type.STRING },
            confidence: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
            uncertainSegments: { type: Type.ARRAY, items: { type: Type.STRING } },
            detectedElements: { type: Type.ARRAY, items: { type: Type.STRING } },
            notes: { type: Type.STRING },
          },
          required: ['extractedText', 'extractedLatex', 'confidence', 'uncertainSegments', 'detectedElements', 'notes'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    extractedText: String(parsed.extractedText || ''),
    extractedLatex: stripDollarDelimiters(String(parsed.extractedLatex || '')),
    confidence: parsed.confidence === 'high' || parsed.confidence === 'low' ? parsed.confidence : 'medium',
    uncertainSegments: Array.isArray(parsed.uncertainSegments) ? parsed.uncertainSegments : [],
    detectedElements: Array.isArray(parsed.detectedElements) ? parsed.detectedElements : [],
    notes: String(parsed.notes || ''),
  };
}

export async function extractDocumentQuestions(params: {
  fileName: string;
  mimeType: string;
  textContent?: string;
  base64Data?: string;
}): Promise<{ questions: ExtractedDocumentQuestion[]; revisionSummary: string }> {
  const ai = getClient();
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  if (params.base64Data && (params.mimeType === 'application/pdf' || params.mimeType.startsWith('image/'))) {
    const cleanBase64 = params.base64Data.includes(',') ? params.base64Data.split(',')[1] : params.base64Data;
    parts.push({
      inlineData: {
        mimeType: params.mimeType,
        data: cleanBase64,
      },
    });
    parts.push({
      text: `Extract all mathematical questions from "${params.fileName}". Preserve original question numbering and identify approximate page numbers, subject area, and marks if visible. Also write a concise revisionSummary of topics covered.`,
    });
  } else {
    const truncated = (params.textContent || '').slice(0, 28000);
    parts.push({
      text: `Extract all mathematical questions from the following document "${params.fileName}". Preserve question numbering, identify subject and marks if stated, and generate a brief revisionSummary.\n\nDOCUMENT CONTENT:\n${truncated}`,
    });
  }

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
      config: {
        systemInstruction:
          'You are a mathematical document parser. Extract distinct mathematical questions cleanly with original numbering and KaTeX LaTeX (without $ delimiters). Return up to 25 questions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            revisionSummary: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.STRING },
                  page: { type: Type.INTEGER },
                  questionText: { type: Type.STRING },
                  questionLatex: { type: Type.STRING },
                  subject: { type: Type.STRING },
                  marksHint: { type: Type.STRING },
                },
                required: ['number', 'page', 'questionText', 'questionLatex', 'subject'],
              },
            },
          },
          required: ['revisionSummary', 'questions'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const questions: ExtractedDocumentQuestion[] = Array.isArray(parsed.questions)
    ? parsed.questions.map((q: Record<string, unknown>, idx: number) => ({
        id: `doc-q-${idx + 1}`,
        number: String(q.number || `Q${idx + 1}`),
        page: typeof q.page === 'number' ? q.page : 1,
        questionText: String(q.questionText || ''),
        questionLatex: stripDollarDelimiters(String(q.questionLatex || '')),
        subject: String(q.subject || 'Mathematics'),
        marksHint: q.marksHint ? String(q.marksHint) : undefined,
      }))
    : [];

  return {
    questions,
    revisionSummary: String(parsed.revisionSummary || 'Document processed successfully.'),
  };
}

export async function runTutorChat(params: {
  topic: string;
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  language: SolverLanguage;
}): Promise<{ reply: string; keyEquationLatex?: string; practiceQuestion?: string }> {
  const ai = getClient();
  const transcript = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Current Topic: ${params.topic}\n\nConversation:\n${transcript}\nStudent: ${params.message}`,
      config: {
        systemInstruction: `You are CALCIFY AI's personal mathematics tutor. Teach patiently in ${params.language}. Explain why formulas work, guide intuition step by step, and never fabricate math facts. Return JSON with 'reply', optional 'keyEquationLatex' (pure LaTeX without $), and optional 'practiceQuestion'.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            keyEquationLatex: { type: Type.STRING },
            practiceQuestion: { type: Type.STRING },
          },
          required: ['reply'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    reply: String(parsed.reply || ''),
    keyEquationLatex: parsed.keyEquationLatex ? stripDollarDelimiters(String(parsed.keyEquationLatex)) : undefined,
    practiceQuestion: parsed.practiceQuestion ? String(parsed.practiceQuestion) : undefined,
  };
}

function stripDollarDelimiters(s: string): string {
  return s
    .trim()
    .replace(/^\$\$/, '')
    .replace(/\$\$$/, '')
    .replace(/^\$/, '')
    .replace(/\$$/, '')
    .trim();
}
