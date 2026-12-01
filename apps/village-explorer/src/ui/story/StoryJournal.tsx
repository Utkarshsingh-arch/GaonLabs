import React, { useEffect, useState } from 'react';
import { Lang } from '../../learning/types';
import { TREE_INFO } from '../../game/data/villageEntities';
import { ConceptMasteryRecord } from '../../storage/db';
import { progressStore } from '../../storage/progressStore';
import { PASSPORT_STAMPS } from '../../story/achievements/DiscoveryPassport';
import { QuestEvaluator } from '../../story/quests/QuestEvaluator';
import { StoryRegistry } from '../../story/StoryRegistry';
import { StoryGenerator } from '../../story/StoryGenerator';
import { StoryRunnerSnapshot, storyRunner } from '../../story/StoryRunner';
import { DifficultyPath, PlayerRoleId } from '../../story/StoryState';

interface StoryJournalProps {
  lang: Lang;
  snapshot: StoryRunnerSnapshot;
  onClose: () => void;
  onOpenInvestigation: () => void;
  onOpenDecision: () => void;
}

type JournalTab = 'active' | 'stories' | 'discoveries' | 'people' | 'passport' | 'learning';

const ROLES: Array<{ id: PlayerRoleId; icon: string; label: string; focus: string }> = [
  { id: 'farmer', icon: '🌾', label: 'Farmer', focus: 'Agriculture, biology, soil & water' },
  { id: 'engineer', icon: '🛠️', label: 'Engineer', focus: 'Mechanics, electricity & infrastructure' },
  { id: 'scientist', icon: '🔬', label: 'Scientist', focus: 'Experiments, chemistry & physics' },
  { id: 'entrepreneur', icon: '🛍️', label: 'Entrepreneur', focus: 'Banking, economics & business' },
  { id: 'environmentalist', icon: '🌳', label: 'Environmentalist', focus: 'Biodiversity & sustainability' },
  { id: 'explorer', icon: '🧭', label: 'Explorer', focus: 'General discovery & village mysteries' },
];

const DIFFICULTIES: Array<{ id: DifficultyPath; label: string; desc: string }> = [
  { id: 'explorer', label: 'Explorer', desc: 'Introductory concepts, guided clues & visual science' },
  { id: 'builder', label: 'Builder', desc: 'Applied maths, practical science & resource calculations' },
  { id: 'strategist', label: 'Strategist', desc: 'Multi-variable reasoning, engineering & optimization' },
];

export const StoryJournal: React.FC<StoryJournalProps> = ({
  lang,
  snapshot,
  onClose,
  onOpenInvestigation,
  onOpenDecision,
}) => {
  const [tab, setTab] = useState<JournalTab>('active');
  const [mastery, setMastery] = useState<ConceptMasteryRecord[]>([]);

  useEffect(() => {
    progressStore.getConceptMastery().then(setMastery);
  }, []);

  const { storyState } = snapshot;
  const active = storyState.activeStory;
  const allTemplates = StoryRegistry.getAllTemplates();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Village Story Journal and STEM Passport"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
    >
      <div className="gl-surface relative w-full max-w-4xl bg-[#FFFFFF] border border-[#EFECE6] rounded-3xl shadow-soft-lg flex flex-col max-h-[92vh] overflow-hidden text-[#352F2A]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FAF5EF] border-b border-[#EFECE6]">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
              <span>📓</span>
              <span>Village Story Journal &amp; STEM Passport</span>
            </h2>
            <p className="text-xs text-[#636160] font-medium">
              Stories Solved: <strong>{storyState.completedStoryIds.length}</strong> • Passport Stamps:{' '}
              <strong>{storyState.unlockedStampIds.length}/{PASSPORT_STAMPS.length}</strong> • Difficulty:{' '}
              <strong className="capitalize">{storyState.difficulty}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Story Journal"
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#FBFAF9] border-b border-[#EFECE6] overflow-x-auto">
          {(
            [
              ['active', '🧭 Active Adventures'],
              ['stories', '📚 Village Stories (8 Families)'],
              ['discoveries', '🔍 Discoveries'],
              ['people', '👥 People (NPCs)'],
              ['passport', '🏅 STEM Passport'],
              ['learning', '🎯 My Learning & Role'],
            ] as Array<[JournalTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-[#FA9C4D] text-white shadow-soft-sm'
                  : 'bg-[#FFFFFF] border border-[#EFECE6] text-[#636160] hover:bg-[#FAF5EF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {tab === 'active' && (
            <div className="space-y-4">
              {active ? (
                (() => {
                  const ev = QuestEvaluator.evaluate(active);
                  return (
                    <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h3 className="text-sm font-extrabold">
                          {active.title[lang] || active.title.en}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220] text-[10px] font-extrabold">
                          {active.stage} • Seed #{active.seed}
                        </span>
                      </div>
                      <p className="text-xs text-[#636160]">
                        {active.problemStatement[lang] || active.problemStatement.en}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                          Clues: <strong>{ev.cluesCollected}/{ev.cluesRequired}</strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                          Lab Activity: <strong>{ev.experimentDone ? 'Done ✓' : active.targetLabLabel[lang]}</strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EFECE6]">
                          STEM Check: <strong>{ev.questionSolved ? 'Solved ✓' : 'Pending'}</strong>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={onOpenInvestigation}
                          className="px-4 py-2 rounded-xl bg-[#FA9C4D] text-white text-xs font-extrabold cursor-pointer"
                        >
                          🔍 Open Investigation
                        </button>
                        {ev.canResolve && (
                          <button
                            type="button"
                            onClick={onOpenDecision}
                            className="px-4 py-2 rounded-xl bg-[#48AF76] text-white text-xs font-extrabold cursor-pointer"
                          >
                            ⚖️ Make Decision &amp; Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] space-y-3">
                  <div className="text-sm font-extrabold">No active story running yet!</div>
                  <p className="text-xs text-[#636160]">
                    Recommended next adventure:{' '}
                    <strong>{snapshot.recommendedPreview?.title[lang] || snapshot.recommendedPreview?.title.en}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => storyRunner.startActiveStory()}
                    className="px-4 py-2 rounded-xl bg-[#FA9C4D] text-white text-xs font-extrabold cursor-pointer"
                  >
                    🧭 Start Recommended Story
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'stories' && (
            <div className="space-y-3">
              <p className="text-xs text-[#636160]">
                Play stories across all 8 Village STEM Families. Completed stories unlock follow-ups and rotate variations cleanly.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allTemplates.map((tmpl) => {
                  const v = tmpl.variations[0];
                  const isCompleted = storyState.completedStoryIds.includes(tmpl.id);
                  return (
                    <div
                      key={tmpl.id}
                      className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-[#FFEEDD] text-[#D47220]">
                          {tmpl.family.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-bold text-[#389461]">
                          {isCompleted ? '✓ Completed' : `${tmpl.variations.length} Variations`}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold">{v.title[lang] || v.title.en}</div>
                      <p className="text-[11px] text-[#636160] line-clamp-2">
                        {v.subtitle[lang] || v.subtitle.en}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tmpl.variations.map((varItem, idx) => (
                          <button
                            key={varItem.variantId}
                            type="button"
                            onClick={async () => {
                              const inst = StoryGenerator.buildInstance({
                                template: tmpl,
                                variation: varItem,
                                seed: (Date.now() + idx * 101) >>> 0,
                                difficulty: storyState.difficulty,
                              });
                              await storyRunner.startActiveStory(inst);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] hover:bg-[#FFEEDD] border border-[#EFECE6] text-[10px] font-bold text-[#D47220] cursor-pointer"
                          >
                            ▶ Var {idx + 1}: {varItem.title[lang]?.slice(0, 26) || varItem.variantId}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'discoveries' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#E8F7EE]/60 border border-[#CEECDA]">
                <h4 className="text-xs font-extrabold text-[#389461] mb-2">
                  🌳 Village Tree Varieties Discovered ({storyState.discoveredTreeVarieties.length}/6)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.values(TREE_INFO).map((t) => {
                    const found = storyState.discoveredTreeVarieties.includes(t.variety);
                    return (
                      <span
                        key={t.variety}
                        className={`px-2.5 py-1 rounded-xl border text-xs font-bold ${
                          found
                            ? 'bg-[#FFFFFF] border-[#48AF76] text-[#389461]'
                            : 'bg-[#FAF5EF] border-[#EFECE6] text-[#9E9B97]'
                        }`}
                      >
                        {t.icon} {t.name} {found ? '✓' : '(Hover in village)'}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6]">
                <h4 className="text-xs font-extrabold mb-2">
                  Locations Explored ({storyState.discoveredLocations.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {storyState.discoveredLocations.map((loc) => (
                    <span
                      key={loc}
                      className="px-2 py-0.5 rounded-lg bg-[#FFFFFF] border border-[#EFECE6] text-[11px] font-bold"
                    >
                      📍 {loc}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'people' && (
            <div className="space-y-2.5">
              {Object.values(storyState.npcMemory).length === 0 ? (
                <p className="text-xs text-[#636160]">
                  Talk to villagers (Farmer Ramu, Dr. Meera, Officer Dev, Engineer Vikram, Station Master Raj...) to record relationships and story continuity!
                </p>
              ) : (
                Object.values(storyState.npcMemory).map((mem) => (
                  <div
                    key={mem.npcId}
                    className="p-3.5 rounded-2xl bg-[#FBFAF9] border border-[#EFECE6] text-xs space-y-1"
                  >
                    <div className="font-extrabold text-[#352F2A]">{mem.npcId}</div>
                    <div className="text-[11px] text-[#636160]">
                      Completed Stories: <strong>{mem.completedStoryIds.length}</strong> • Decisions Remembered:{' '}
                      <strong>{mem.previousDecisions.join('; ') || 'First meeting'}</strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'passport' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PASSPORT_STAMPS.map((stamp) => {
                const earned = storyState.unlockedStampIds.includes(stamp.id);
                return (
                  <div
                    key={stamp.id}
                    className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                      earned
                        ? 'bg-[#E8F7EE]/70 border-[#48AF76]'
                        : 'bg-[#FBFAF9] border-[#EFECE6] opacity-75'
                    }`}
                  >
                    <span className="text-2xl">{stamp.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">{stamp.title[lang] || stamp.title.en}</span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            earned ? 'bg-[#48AF76] text-white' : 'bg-[#FAF5EF] text-[#9E9B97]'
                          }`}
                        >
                          {earned ? 'EARNED ✓' : `+${stamp.bonusXp} XP`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#636160] mt-0.5">
                        {stamp.description[lang] || stamp.description.en}
                      </p>
                      <div className="text-[10px] font-bold text-[#389461] mt-1">
                        📍 {stamp.location} {stamp.ncertRef ? `• 📖 ${stamp.ncertRef}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'learning' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#636160] mb-2">
                  Optional Adventure Role (Recommends Stories Without Locking Content)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROLES.map((r) => {
                    const selected = storyState.preferredRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => storyRunner.setPlayerRole(selected ? null : r.id)}
                        className={`p-2.5 rounded-2xl border text-left cursor-pointer ${
                          selected
                            ? 'bg-[#FFEEDD] border-[#FA9C4D]'
                            : 'bg-[#FBFAF9] border-[#EFECE6]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">
                          {r.icon} {r.label}
                        </div>
                        <div className="text-[10px] text-[#636160]">{r.focus}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#636160] mb-2">
                  Learning Difficulty Path (Independent of Grade)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DIFFICULTIES.map((d) => {
                    const selected = storyState.difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => storyRunner.setDifficulty(d.id)}
                        className={`p-3 rounded-2xl border text-left cursor-pointer ${
                          selected
                            ? 'bg-[#E8F7EE] border-[#48AF76]'
                            : 'bg-[#FBFAF9] border-[#EFECE6]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{d.label}</div>
                        <div className="text-[10px] text-[#636160] mt-0.5">{d.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF5EF] border border-[#EFECE6] text-xs space-y-1">
                <strong>Concept Mastery Snapshot:</strong>{' '}
                {mastery.length === 0
                  ? 'Complete story questions or lab challenges to build your mastery map.'
                  : mastery
                      .map((m) => `${m.concept} (${Math.round(m.masteryScore * 100)}%)`)
                      .join(' • ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
