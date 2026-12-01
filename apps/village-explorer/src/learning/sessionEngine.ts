import { Question, ZoneId } from './types';
import { QUESTION_BANK } from './questionBank';
import { progressStore } from '../storage/progressStore';
import { WorldBinder } from './curriculum/worldBinder';

export class SessionEngine {
  /**
   * Retrieves an ordered, adapted question queue for a specific zone and grade.
   * When a WorldBinder is provided, questions come from the active CurriculumPack.
   */
  public static async getQuestionsForZone(
    zoneId: ZoneId,
    learnerGrade: 6 | 7 | 8,
    worldBinder?: WorldBinder
  ): Promise<Question[]> {
    const allZoneQuestions = worldBinder
      ? worldBinder.getQuestionsForZone(zoneId)
      : QUESTION_BANK.filter((q) => q.zone === zoneId);
    const conceptMastery = await progressStore.getConceptMastery();

    const masteryMap = new Map<string, number>();
    conceptMastery.forEach((cm) => masteryMap.set(cm.concept, cm.masteryScore));

    return [...allZoneQuestions].sort((a, b) => {
      const aGradeMatch = a.grade === learnerGrade ? -1 : 1;
      const bGradeMatch = b.grade === learnerGrade ? -1 : 1;
      if (aGradeMatch !== bGradeMatch) return aGradeMatch - bGradeMatch;

      const aScore = masteryMap.get(a.concept) ?? 0.5;
      const bScore = masteryMap.get(b.concept) ?? 0.5;
      if (aScore < 0.6 && bScore >= 0.6) return -1;
      if (bScore < 0.6 && aScore >= 0.6) return 1;

      return a.difficulty - b.difficulty;
    });
  }
}
