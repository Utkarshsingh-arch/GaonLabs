import { CROP_SPECS, IRRIGATION_SPECS } from '../simulation/cropsAndCosts';
import { CrisisMissionId } from '../simulation/missions/MissionContext';
import { MISSION_REGISTRY } from '../simulation/missions/MissionRegistry';
import { SimulationResult, VillageSimulationState } from '../simulation/simulationTypes';
import { Lang, ZoneId } from './types';
import { SupportedGrade } from './curriculum/ncertRegistry';
import { ConceptMasteryRecord } from '../storage/db';
import { aiClient } from './aiClient';
import { resolveCurriculumForEntity } from './curriculum/curriculumMapper';

export type VillageDomainEventType =
  | 'VILLAGE_LOADED'
  | 'LAND_SELECTED'
  | 'FARM_CREATED'
  | 'CROP_SELECTED'
  | 'WATER_SOURCE_SELECTED'
  | 'IRRIGATION_CHANGED'
  | 'BUILDING_PLACED'
  | 'BUILDING_REMOVED'
  | 'TERRAIN_CHANGED'
  | 'MISSION_STARTED'
  | 'SCENARIO_CHANGED'
  | 'CHALLENGE_COMPLETED';

export type MitraQuestionFormat =
  | 'mcq'
  | 'fill_blank'
  | 'numeric'
  | 'scenario'
  | 'decision'
  | 'what_if';

export interface MitraGuidanceMessage {
  id: string;
  eventType: VillageDomainEventType;
  title: string;
  body: string;
  relatedConcept: string;
  actionHint?: string;
  severity: 'info' | 'tip' | 'warning' | 'celebration';
}

export interface MitraContextualQuestion {
  id: string;
  format: MitraQuestionFormat;
  difficulty: 'foundational' | 'standard' | 'stretch';
  concept: string;
  zoneId: ZoneId;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  blankAnswers?: string[];
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  hints: string[];
  explanation: string;
  adaptiveNote?: string;
}

export interface MitraSimulationContext {
  state: VillageSimulationState;
  simulation: SimulationResult;
  activeMissionId: CrisisMissionId | null;
  studentGrade: SupportedGrade;
  lang: Lang;
  masteryRecords: ConceptMasteryRecord[];
}

export const MitraMentorEngine = {
  /**
   * Produces a context-aware Mitra 2.0 reaction for meaningful village simulation milestones.
   */
  reactToDomainEvent(
    eventType: VillageDomainEventType,
    ctx: MitraSimulationContext,
    payload?: { detail?: string }
  ): MitraGuidanceMessage | null {
    const farm =
      ctx.state.farms.find((f) => f.id === ctx.state.selectedPlotId) || ctx.state.farms[0];
    const farmResult =
      ctx.simulation.farmBreakdowns.find((f) => f.plotId === farm.id) ||
      ctx.simulation.farmBreakdowns[0];
    const cropSpec = CROP_SPECS[farm.crop];

    switch (eventType) {
      case 'MISSION_STARTED': {
        const mission = ctx.activeMissionId ? MISSION_REGISTRY[ctx.activeMissionId] : null;
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: mission ? mission.title[ctx.lang] : 'Village Crisis Active',
          body: mission
            ? mission.mitraPrompt[ctx.lang]
            : 'Let us inspect the village resources and design a science-based response!',
          relatedConcept: mission?.educationalConcepts[0] || 'Resource Management',
          actionHint: 'Open Mission Board or Sustainability Dashboard to inspect live deltas.',
          severity: 'warning',
        };
      }

      case 'IRRIGATION_CHANGED': {
        const isDrip = farm.irrigation === 'drip';
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: isDrip ? 'Smart Water Conservation!' : 'Irrigation Method Updated',
          body: isDrip
            ? `Good thinking! Drip irrigation boosts efficiency to 90%, saving ${Math.round((farmResult?.waterSavedVsFloodL || 0) / 1000).toLocaleString()} kL compared to flood irrigation on your ${farm.areaAcres}-acre ${cropSpec.name} plot.`
            : `Your ${farm.areaAcres}-acre plot now uses ${IRRIGATION_SPECS[farm.irrigation].name}. Compare its water demand and energy use against drip irrigation in the What-If simulator!`,
          relatedConcept: 'Irrigation Efficiency & Evapotranspiration',
          severity: isDrip ? 'celebration' : 'tip',
        };
      }

      case 'CROP_SELECTED':
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: `${cropSpec.icon} ${cropSpec.name} Selected`,
          body: `${cropSpec.scienceNote} Total estimated plant population on ${farm.areaAcres} acres is ${(farmResult?.totalPlants || 0).toLocaleString()} plants.`,
          relatedConcept: 'Crop Water Requirement & Spacing Geometry',
          severity: farm.crop === 'rice' && ctx.state.conditions.scenario === 'drought' ? 'warning' : 'tip',
        };

      case 'TERRAIN_CHANGED': {
        if (ctx.state.terrain.treesRemoved > 0 && payload?.detail === 'tree_removed') {
          return {
            id: `mitra_${Date.now()}`,
            eventType,
            title: 'Tree Removal Ecological Alert',
            body: `Removing trees reduces soil-binding roots and biodiversity (current erosion risk: ${ctx.simulation.environment.erosionRiskPct}%). Consider planting replacement neem or mango trees along field bunds!`,
            relatedConcept: 'Soil Erosion, Biodiversity & Carbon Cycle',
            severity: 'warning',
          };
        }
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: 'Terrain & Slope Analysis Updated',
          body:
            farm.terrainZone === 'highland_slope'
              ? 'Sloped farmland loses topsoil faster during heavy rain unless protected with contour bunding.'
              : farm.terrainZone === 'low_lying_basin'
              ? 'Low-lying basin zones collect rainwater naturally under gravity — add drainage channels to prevent root waterlogging!'
              : `Drainage score is ${ctx.simulation.environment.drainageCapacityScore}% with simulated waterlogging risk ${ctx.simulation.environment.waterloggingRiskPct}%.`,
          relatedConcept: 'Gravity, Slope & Drainage',
          severity: ctx.simulation.environment.waterloggingRiskPct >= 45 ? 'warning' : 'info',
        };
      }

      case 'BUILDING_PLACED': {
        if (payload?.detail === 'low_lying_house') {
          return {
            id: `mitra_${Date.now()}`,
            eventType,
            title: 'Low-Lying Flood Precaution',
            body: 'You placed a house in a low-lying zone! During heavy rainfall, gravity directs runoff toward low elevations. Build a stone drainage channel to stay safe.',
            relatedConcept: 'Gravity Drainage & Flood Resilience',
            severity: 'warning',
          };
        }
        if (payload?.detail === 'solar_array') {
          return {
            id: `mitra_${Date.now()}`,
            eventType,
            title: 'Solar Power Added!',
            body: `Village solar output is now ${ctx.simulation.energy.solarGenerationKwhPerDay} kWh/day (${ctx.simulation.energy.solarSharePct}% of total available energy).`,
            relatedConcept: 'Solar Photovoltaic Power Conversion',
            severity: 'celebration',
          };
        }
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: 'Village Structure Built',
          body: payload?.detail
            ? `Updated village infrastructure (${payload.detail}). Dashboard indicators recalculated automatically.`
            : 'Your village simulation indicators updated to reflect your new structure.',
          relatedConcept: 'Village Systems Engineering',
          severity: 'info',
        };
      }

      case 'SCENARIO_CHANGED':
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: 'What-If Design Applied',
          body: `Applied your alternative scenario! Water efficiency is ${ctx.simulation.water.irrigationEfficiencyPct}%, energy balance is ${ctx.simulation.energy.deficitOrSurplusKwhPerDay >= 0 ? '+' : ''}${ctx.simulation.energy.deficitOrSurplusKwhPerDay} kWh/day, and projected net profit is ₹${ctx.simulation.economy.netProfitOrLossInr.toLocaleString()}.`,
          relatedConcept: 'Comparative Trade-Off Analysis',
          severity: 'celebration',
        };

      case 'CHALLENGE_COMPLETED':
        return {
          id: `mitra_${Date.now()}`,
          eventType,
          title: 'Challenge Completed!',
          body: 'Excellent scientific reasoning! Check your Sustainability Dashboard to observe how your decision strengthened the village.',
          relatedConcept: 'Applied STEM Mastery',
          severity: 'celebration',
        };

      default:
        return null;
    }
  },

  /**
   * Determines adaptive difficulty from past concept mastery records.
   */
  getAdaptiveDifficulty(masteryRecords: ConceptMasteryRecord[], concept?: string): {
    difficulty: 'foundational' | 'standard' | 'stretch';
    weakConcepts: ConceptMasteryRecord[];
    adaptiveNote: string;
  } {
    const weak = masteryRecords.filter((m) => m.attempts >= 1 && m.masteryScore < 0.6);
    const matching = concept ? masteryRecords.find((m) => m.concept === concept) : undefined;

    if (matching && matching.masteryScore < 0.6) {
      return {
        difficulty: 'foundational',
        weakConcepts: weak,
        adaptiveNote: `Mitra noticed you previously revisited "${matching.concept}" — starting with a clear guided example and step-by-step hints.`,
      };
    }
    const avg =
      masteryRecords.length > 0
        ? masteryRecords.reduce((s, r) => s + r.masteryScore, 0) / masteryRecords.length
        : 0.7;

    if (masteryRecords.length >= 2 && avg >= 0.85) {
      return {
        difficulty: 'stretch',
        weakConcepts: weak,
        adaptiveNote: 'High mastery detected! Mitra unlocked an application stretch question combining your live village numbers.',
      };
    }

    return {
      difficulty: 'standard',
      weakConcepts: weak,
      adaptiveNote: 'Grounded directly in your active farm, water, energy, and terrain values.',
    };
  },

  /**
   * Generates deterministic offline STEM questions populated from the LIVE simulation state.
   * Numerical answers are computed analytically by TypeScript (never fabricated or delegated to AI).
   */
  generateOfflineContextualQuestion(
    ctx: MitraSimulationContext,
    preferredFormat?: MitraQuestionFormat
  ): MitraContextualQuestion {
    const farm =
      ctx.state.farms.find((f) => f.id === ctx.state.selectedPlotId) || ctx.state.farms[0];
    const farmSummary =
      ctx.simulation.farmBreakdowns.find((f) => f.plotId === farm.id) ||
      ctx.simulation.farmBreakdowns[0];
    const crop = CROP_SPECS[farm.crop];
    const adapt = this.getAdaptiveDifficulty(ctx.masteryRecords);

    const formats: MitraQuestionFormat[] = [
      'numeric',
      'mcq',
      'fill_blank',
      'scenario',
      'decision',
      'what_if',
    ];
    const format = preferredFormat || formats[ctx.state.farms.length % formats.length];

    if (format === 'numeric') {
      // Exact deterministic area -> m² or water percentage or solar kWh question from live state
      if (ctx.state.conditions.scenario === 'power_shortage' || ctx.simulation.energy.deficitOrSurplusKwhPerDay < 0) {
        const panels =
          ctx.state.resources.solarPanelsCount +
          ctx.state.buildings.filter((b) => b.type === 'solar_array').length;
        const expected = Number((panels * 1.5).toFixed(1));
        return {
          id: `mitra_num_solar_${panels}_${Date.now()}`,
          format: 'numeric',
          difficulty: adapt.difficulty,
          concept: 'solar_energy_output',
          zoneId: 'solar',
          prompt: `With ${panels} solar panel units in your village producing 1.5 kWh/day each under simulated sun, what is your village's daily solar generation (kWh)?`,
          numericAnswer: expected,
          tolerance: 0.2,
          unit: 'kWh',
          hints: [
            `Multiply total panels (${panels}) by energy generated per panel (1.5 kWh/day).`,
            `${panels} × 1.5 = ${(panels * 1.5).toFixed(1)} kWh.`,
          ],
          explanation: `${panels} × 1.5 kWh/day = ${expected} kWh/day. Adding solar arrays shrinks dependence on fossil-fuel grid power.`,
          adaptiveNote: adapt.adaptiveNote,
        };
      }

      const exactM2 = Math.round(farm.areaAcres * 4047);
      return {
        id: `mitra_num_area_${farm.areaAcres}_${Date.now()}`,
        format: 'numeric',
        difficulty: adapt.difficulty,
        concept: 'farm_area_conversion',
        zoneId: 'farm',
        prompt: `Your active farm plot ("${farm.name}") is ${farm.areaAcres} acres (using 1 acre ≈ 4,047 m²). What is its area in square metres (m²)?`,
        numericAnswer: exactM2,
        tolerance: 15,
        unit: 'm²',
        hints: [
          'Multiply farm area in acres by 4,047 m²/acre.',
          `${farm.areaAcres} × 4,047 = ?`,
        ],
        explanation: `${farm.areaAcres} acres × 4,047 m²/acre = ${exactM2.toLocaleString()} m². Knowing area lets us calculate exact plant population (${farmSummary?.totalPlants.toLocaleString()} plants) and crop water depth!`,
        adaptiveNote: adapt.adaptiveNote,
      };
    }

    if (format === 'fill_blank') {
      return {
        id: `mitra_fb_${Date.now()}`,
        format: 'fill_blank',
        difficulty: adapt.difficulty,
        concept: 'drip_irrigation_conservation',
        zoneId: 'farm',
        prompt: `In your village farm, delivering water drop by drop directly near plant roots with 90% efficiency is called ________ irrigation.`,
        blankAnswers: ['drip', 'drip irrigation', 'ड्रिप', 'ಹನಿ'],
        hints: [
          'It saves roughly 50% of water compared to traditional flood irrigation.',
          'Starts with the letter "D" — think of water dripping slowly at roots.',
        ],
        explanation:
          'Drip irrigation applies water slowly near root zones, slashing surface evaporation and percolation losses (~90% efficiency vs ~45% for flood).',
        adaptiveNote: adapt.adaptiveNote,
      };
    }

    if (format === 'what_if') {
      return {
        id: `mitra_whatif_${Date.now()}`,
        format: 'what_if',
        difficulty: adapt.difficulty,
        concept: 'what_if_crop_water_tradeoff',
        zoneId: 'farm',
        prompt: `What-If Reasoning: Currently "${farm.name}" has ${crop.name} (${crop.waterDepthMm} mm water depth). If a drought reduces available water by 50%, what happens if you switch from Rice (950 mm) to Ragi (350 mm)?`,
        options: [
          'Seasonal water demand falls by over 60% while drought-tolerant Ragi still harvests reliably.',
          'Water demand doubles because Ragi absorbs deep aquifers instantly.',
          'Crop choice does not change seasonal water demand at all.',
          'All farm soil turns into sand immediately.',
        ],
        correctIndex: 0,
        hints: [
          'Compare crop seasonal water depths: Rice needs 950 mm, whereas Ragi needs only 350 mm.',
          '(950 − 350) ÷ 950 ≈ 63% less water depth required!',
        ],
        explanation:
          'Millet crops like Ragi evolved deep fibrous roots suited to semi-arid Indian climates, cutting water demand ~63% vs paddy.',
        adaptiveNote: adapt.adaptiveNote,
      };
    }

    if (format === 'decision') {
      const hasFloodRisk = ctx.simulation.environment.waterloggingRiskPct >= 40;
      return {
        id: `mitra_decision_${Date.now()}`,
        format: 'decision',
        difficulty: adapt.difficulty,
        concept: hasFloodRisk ? 'flood_drainage_design' : 'hidden_farm_costs',
        zoneId: hasFloodRisk ? 'tank' : 'farm',
        prompt: hasFloodRisk
          ? `Decision Challenge: Your low-lying zone waterlogging risk is ${ctx.simulation.environment.waterloggingRiskPct}%. Which engineering decision reduces stagnation without removing houses?`
          : `Decision Challenge: On your ${farm.areaAcres}-acre farm, transport & storage currently add ₹${(farmSummary?.hiddenCostsInr || 0).toLocaleString()} in hidden expenses. When market prices dip 38%, which choice best shields farmers?`,
        options: hasFloodRisk
          ? [
              'Construct sloped drainage channels toward the pond/harvesting pit + contour bunding.',
              'Cover the entire village pond with concrete.',
              'Remove every tree on the hill slope.',
              'Switch from drip irrigation to constant flood irrigation.',
            ]
          : [
              'Diversify with nitrogen-fixing Pulses & store harvest in a Cooperative Grain Store to avoid panic selling.',
              'Ignore transport and maintenance costs so profit looks artificially larger.',
              'Double fertilizer dosage during a price crash.',
              'Leave harvested vegetables uncovered outdoors for a month.',
            ],
        correctIndex: 0,
        hints: [
          hasFloodRisk
            ? 'Think how gravity moves excess storm water from higher basins cleanly.'
            : 'Remember hidden costs still deduct real money, and diversification + storage improve resilience!',
        ],
        explanation: hasFloodRisk
          ? 'Sloped drainage directs excess monsoon water into recharge structures using gravity, protecting crops & foundations.'
          : 'True profit = Revenue − (Visible Inputs + Hidden Transport/Storage/Maintenance). Crop diversification & storage protect income.',
        adaptiveNote: adapt.adaptiveNote,
      };
    }

    // Default: MCQ / Scenario grounded in live simulation indicators
    return {
      id: `mitra_mcq_${Date.now()}`,
      format,
      difficulty: adapt.difficulty,
      concept: farm.distanceFromWaterSourceM > 150 ? 'pumping_head_distance' : 'water_conservation',
      zoneId: farm.distanceFromWaterSourceM > 150 ? 'well' : 'house',
      prompt: `Your farm currently pumps water ${farm.distanceFromWaterSourceM} m from the ${farm.waterSource.replace('_', ' ')} (${farmSummary?.pumpEnergyKwhPerSeason || 0} kWh/season pump energy). Why does placing water storage or harvesting closer to the farm lower energy bills?`,
      options: [
        'Shorter pipe length and less elevation lift reduce friction losses and pump work (W = mgh).',
        'Water loses its density (kg/m³) inside short pipes.',
        'Longer pipes automatically generate solar electricity.',
        'Gravity pushes water horizontally faster without pipes.',
      ],
      correctIndex: 0,
      hints: [
        'Longer pipelines cause friction loss and vertical lift needs gravitational work W = mgh.',
      ],
      explanation:
        'Work against gravity (W = mgh) plus pipe wall friction increases pump electricity need. Local rainwater harvesting & closer storage save both energy and ₹ costs.',
      adaptiveNote: adapt.adaptiveNote,
    };
  },

  /**
   * Hybrid Online/Offline contextual question generator:
   * - Always computes exact grounded question locally first (or tries online AI phrasing if enabled)
   * - Validates response structure strictly via Zod-safe parsing in aiClient & keeps deterministic fallback.
   */
  async getContextualQuestionHybrid(
    ctx: MitraSimulationContext,
    preferredFormat?: MitraQuestionFormat
  ): Promise<MitraContextualQuestion> {
    const offlineQuestion = this.generateOfflineContextualQuestion(ctx, preferredFormat);
    const shouldTryOnline =
      ctx.state &&
      (preferredFormat === 'mcq' || preferredFormat === 'scenario') &&
      typeof navigator !== 'undefined' &&
      navigator.onLine;

    if (!shouldTryOnline) {
      return offlineQuestion;
    }

    const mappedEntry = resolveCurriculumForEntity('farm', ctx.studentGrade);
    if (!mappedEntry) return offlineQuestion;

    try {
      const online = await aiClient.generateCurriculumQuestion({
        entry: mappedEntry,
        studentGrade: ctx.studentGrade,
        villageObject: `Live Village (${CROP_SPECS[ctx.state.farms[0].crop].name}, ${ctx.simulation.water.irrigationEfficiencyPct}% irr. eff.)`,
        currentActivity: `${ctx.state.conditions.scenario} simulation`,
        questionType: preferredFormat === 'scenario' ? 'scenario' : 'mcq',
        difficulty: offlineQuestion.difficulty === 'stretch' ? 3 : 2,
        lang: ctx.lang,
      });

      if (online?.options && online.options.length >= 2 && typeof online.correctIndex === 'number') {
        return {
          ...offlineQuestion,
          id: `mitra_ai_${Date.now()}`,
          prompt: online.questionText,
          options: online.options,
          correctIndex: online.correctIndex,
          explanation: `${online.explanation} (NCERT ${online.textbook} Ch.${online.chapterNumber})`,
          adaptiveNote: `NCERT ${online.textbook} Ch. ${online.chapterNumber}: ${online.chapterTitle}`,
        };
      }
    } catch {
      // Fall back transparently to deterministic state-grounded question
    }

    return offlineQuestion;
  },
};
