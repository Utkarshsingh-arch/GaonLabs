import { SupportedGrade } from '../../learning/curriculum/ncertRegistry';
import { aiClient } from '../../learning/aiClient';
import { Lang } from '../../learning/types';
import { StoryInstance } from '../StoryState';

/**
 * Hybrid AI + Deterministic Story Dialogue & Question Layer:
 * - Scientific facts, numerical answers, and mission pass/fail remain 100% deterministic.
 * - Online AI proxy is strictly optional for flavour hints / phrasing when aiEnabled && navigator.onLine.
 */
export const StoryContextQuestionGenerator = {
  evaluateAnswer(story: StoryInstance, answer: string | number, lang: Lang): {
    correct: boolean;
    feedback: string;
  } {
    const q = story.question;
    let correct = false;

    if (q.format === 'numeric') {
      const parsed =
        typeof answer === 'number'
          ? answer
          : parseFloat(String(answer).replace(/[^0-9.\-]/g, ''));
      if (!Number.isNaN(parsed) && q.numericAnswer !== undefined) {
        correct = Math.abs(parsed - q.numericAnswer) <= (q.tolerance ?? 1);
      }
    } else if (q.format === 'fill_blank') {
      const clean = String(answer).trim().toLowerCase().replace(/[.,!?;:]/g, '');
      correct = (q.blankAnswers || []).some((a) => a.toLowerCase() === clean);
    } else {
      const idx = typeof answer === 'number' ? answer : parseInt(String(answer), 10);
      correct = idx === q.correctIndex;
    }

    if (correct) {
      return {
        correct: true,
        feedback: q.explanation[lang] || q.explanation.en,
      };
    }

    return {
      correct: false,
      feedback: q.hint[lang] || q.hint.en,
    };
  },

  async getAdaptiveStoryHint(params: {
    story: StoryInstance;
    lang: Lang;
    grade: SupportedGrade;
    aiEnabled: boolean;
  }): Promise<string> {
    const { story, lang, grade, aiEnabled } = params;
    const deterministicHint = story.question.hint[lang] || story.question.hint.en;

    const isOnline = typeof navigator !== 'undefined' && navigator.onLine;
    if (!aiEnabled || !isOnline) {
      return deterministicHint;
    }

    try {
      const aiHint = await aiClient.getSocraticHint(
        {
          id: story.question.id,
          zone: 'farm',
          grade: Math.min(8, Math.max(6, grade)) as 6 | 7 | 8,
          difficulty: story.difficulty === 'strategist' ? 3 : story.difficulty === 'builder' ? 2 : 1,
          type: 'open',
          concept: story.question.concept,
          text: story.question.prompt,
          hints: {
            en: [story.question.hint.en],
            hi: [story.question.hint.hi],
            kn: [story.question.hint.kn],
          },
          explanation: story.question.explanation,
        },
        lang
      );
      if (aiHint && typeof aiHint === 'string' && aiHint.trim().length > 8) {
        return aiHint;
      }
    } catch {
      // Deterministic offline hint remains primary safeguard
    }

    return deterministicHint;
  },
};
