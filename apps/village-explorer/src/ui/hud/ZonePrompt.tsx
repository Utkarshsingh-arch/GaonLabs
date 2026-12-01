import React, { useEffect, useState } from 'react';
import { eventBus } from '../../game/eventBus';
import { InteractiveStationDefinition } from '../../game/interiors/core/InteriorDefinition';
import { Lang } from '../../learning/types';

interface ZonePromptProps {
  lang?: Lang;
  onEnterRiceMill3D?: () => void;
}

interface ActivePromptTarget {
  id: string;
  name: string;
  kind:
    | 'core_lab'
    | 'learning_house'
    | 'civic_center'
    | 'interior_facility'
    | 'interior_station'
    | 'interior_exit';
  icon?: string;
  stationPayload?: InteractiveStationDefinition;
}

export const ZonePrompt: React.FC<ZonePromptProps> = ({ lang = 'en', onEnterRiceMill3D }) => {
  const [target, setTarget] = useState<ActivePromptTarget | null>(null);

  useEffect(() => {
    const onZoneHover = (zone: { id: string; name: string }) => {
      setTarget({ id: zone.id, name: zone.name, kind: 'core_lab', icon: '🔬' });
    };

    const onZoneLeave = () => {
      setTarget((curr) => (curr?.kind === 'core_lab' ? null : curr));
    };

    const onHouseHover = (house: { id: string; name: string; icon?: string; isCivic?: boolean }) => {
      setTarget({
        id: house.id,
        name: house.name,
        kind: house.isCivic ? 'civic_center' : 'learning_house',
        icon: house.icon || '🏡',
      });
    };

    const onHouseLeave = () => {
      setTarget((curr) =>
        curr?.kind === 'learning_house' || curr?.kind === 'civic_center' ? null : curr
      );
    };

    const onFacilityHover = (fac: { id: string; name: string; icon?: string }) => {
      setTarget({
        id: fac.id,
        name: fac.name,
        kind: 'interior_facility',
        icon: fac.icon || '🏭',
      });
    };

    const onFacilityLeave = () => {
      setTarget((curr) => (curr?.kind === 'interior_facility' ? null : curr));
    };

    const onInteriorStationHover = (payload: {
      facilityId: string;
      station: InteractiveStationDefinition;
    }) => {
      setTarget({
        id: payload.station.id,
        name: payload.station.name[lang] || payload.station.name.en,
        kind: 'interior_station',
        icon: payload.station.icon,
        stationPayload: payload.station,
      });
    };

    const onInteriorStationLeave = () => {
      setTarget((curr) => (curr?.kind === 'interior_station' ? null : curr));
    };

    const onInteriorExitHover = (payload: { facilityId: string }) => {
      setTarget({
        id: payload.facilityId,
        name: lang === 'hi' ? 'गाँव वापस जाएँ' : lang === 'kn' ? 'ಗ್ರಾಮಕ್ಕೆ ಹಿಂತಿರುಗಿ' : 'Exit to Village',
        kind: 'interior_exit',
        icon: '🚪',
      });
    };

    const onInteriorExitLeave = () => {
      setTarget((curr) => (curr?.kind === 'interior_exit' ? null : curr));
    };

    const onClear = () => {
      setTarget(null);
    };

    eventBus.on('zone:hover', onZoneHover);
    eventBus.on('zone:leave', onZoneLeave);
    eventBus.on('zone:enter', onClear);
    eventBus.on('house:hover', onHouseHover);
    eventBus.on('house:leave', onHouseLeave);
    eventBus.on('house:enter', onClear);
    eventBus.on('civic:enter', onClear);
    eventBus.on('facility:hover', onFacilityHover);
    eventBus.on('facility:leave', onFacilityLeave);
    eventBus.on('facility:enter', onClear);
    eventBus.on('interior:stationHover', onInteriorStationHover);
    eventBus.on('interior:stationLeave', onInteriorStationLeave);
    eventBus.on('interior:stationOpen', onClear);
    eventBus.on('interior:exitHover', onInteriorExitHover);
    eventBus.on('interior:exitLeave', onInteriorExitLeave);
    eventBus.on('interior:exited', onClear);

    return () => {
      eventBus.off('zone:hover', onZoneHover);
      eventBus.off('zone:leave', onZoneLeave);
      eventBus.off('zone:enter', onClear);
      eventBus.off('house:hover', onHouseHover);
      eventBus.off('house:leave', onHouseLeave);
      eventBus.off('house:enter', onClear);
      eventBus.off('civic:enter', onClear);
      eventBus.off('facility:hover', onFacilityHover);
      eventBus.off('facility:leave', onFacilityLeave);
      eventBus.off('facility:enter', onClear);
      eventBus.off('interior:stationHover', onInteriorStationHover);
      eventBus.off('interior:stationLeave', onInteriorStationLeave);
      eventBus.off('interior:stationOpen', onClear);
      eventBus.off('interior:exitHover', onInteriorExitHover);
      eventBus.off('interior:exitLeave', onInteriorExitLeave);
      eventBus.off('interior:exited', onClear);
    };
  }, [lang]);

  if (!target) return null;

  let promptText = '';
  if (target.kind === 'interior_exit') {
    promptText = `PRESS E / TAP: ${target.name}`;
  } else if (target.kind === 'interior_station') {
    promptText =
      lang === 'hi'
        ? `उपकरण चलाएँ: ${target.name}`
        : lang === 'kn'
        ? `ಯಂತ್ರ ಬಳಸಿ: ${target.name}`
        : `PRESS E / TAP TO USE ${target.name.toUpperCase()}`;
  } else if (target.kind === 'interior_facility') {
    promptText =
      lang === 'hi'
        ? `प्रवेश करें: ${target.name}`
        : lang === 'kn'
        ? `ಪ್ರವೇಶಿಸಿ: ${target.name}`
        : `PRESS E / TAP TO ENTER ${target.name.toUpperCase()}`;
  } else {
    promptText =
      lang === 'hi'
        ? `${target.name} में प्रवेश करें`
        : lang === 'kn'
        ? `${target.name} ಪ್ರವೇಶಿಸಿ`
        : `Enter ${target.name}`;
  }

  const isGreen =
    target.kind === 'learning_house' ||
    target.kind === 'civic_center' ||
    target.kind === 'interior_exit';

  return (
    <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-2 max-w-[94vw]">
      <button
        type="button"
        aria-label={promptText}
        onClick={() => {
          if (target.kind === 'interior_facility') {
            eventBus.emit('facility:enter', { id: target.id, name: target.name });
          } else if (target.kind === 'interior_station' && target.stationPayload) {
            eventBus.emit('interior:stationOpen', { station: target.stationPayload });
          } else if (target.kind === 'interior_exit') {
            eventBus.emit('interior:exitRequested', { facilityId: target.id });
          } else if (target.kind === 'civic_center') {
            eventBus.emit('civic:enter', { id: target.id, name: target.name });
          } else if (target.kind === 'learning_house') {
            eventBus.emit('house:enter', { id: target.id, name: target.name });
          } else {
            eventBus.emit('zone:enter', { id: target.id, name: target.name });
          }
        }}
        className={`flex items-center gap-2.5 font-extrabold px-4 sm:px-5 py-2.5 rounded-2xl shadow-soft-lg border-2 transition-transform active:scale-95 cursor-pointer focus-visible:ring-4 focus-visible:outline-none animate-bounce ${
          isGreen
            ? 'bg-[#48AF76] hover:bg-[#389461] text-white border-[#CEECDA] focus-visible:ring-[#48AF76]/40'
            : target.kind === 'interior_facility' || target.kind === 'interior_station'
            ? 'bg-[#0284c7] hover:bg-[#0369a1] text-white border-[#bae6fd] focus-visible:ring-[#38bdf8]/40'
            : 'bg-[#FA9C4D] hover:bg-[#EB8833] text-white border-[#FFD9B8] shadow-orange-glow focus-visible:ring-[#FA9C4D]/40'
        }`}
      >
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#FFFFFF] text-[#352F2A] font-mono font-extrabold text-xs shadow-soft-sm">
          E
        </span>
        <span className="text-xs sm:text-sm font-extrabold tracking-wide">{promptText}</span>
        <span className="text-base">{target.icon || '🔬'}</span>
      </button>

      {/* Proximity-only 3D Rice Mill Factory option when avatar stands near Rice Mill */}
      {target.kind === 'interior_facility' &&
        target.id === 'rice_mill' &&
        onEnterRiceMill3D && (
          <button
            type="button"
            onClick={() => {
              setTarget(null);
              onEnterRiceMill3D();
            }}
            className="flex items-center gap-2 font-extrabold px-4 py-2.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white border-2 border-[#FFD9B8] shadow-soft-lg text-xs sm:text-sm transition-transform active:scale-95 cursor-pointer"
          >
            <span>🌾🏭</span>
            <span>Enter 3D Rice Mill</span>
          </button>
        )}
    </div>
  );
};
