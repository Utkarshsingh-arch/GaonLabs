import React from 'react';
import {
  PLATFORM_CAPABILITIES,
  WORKFLOW_STEPS,
  TRUST_PILLARS,
} from './landingData';

export const PlatformCapabilities: React.FC = () => {
  return (
    <>
      {/* Core Capabilities */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#D47220]">
            What the platform does
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#231F1C] tracking-tight">
            Four focused tools built around a student&apos;s real world
          </h2>
          <p className="mt-2 text-sm text-[#636160] font-medium leading-relaxed">
            No bloated video feeds or generic quizzes. Every module connects school syllabus
            chapters to hands-on observation and experimentation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PLATFORM_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.id}
                className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#EFECE6] shadow-soft-sm hover:shadow-soft-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`w-11 h-11 rounded-2xl ${cap.accentBg} ${cap.accentText} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold ${cap.tagBg} ${cap.tagText}`}
                    >
                      {cap.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-extrabold text-[#352F2A] tracking-tight">
                    {cap.title}
                  </h3>
                  <p className="text-xs font-bold text-[#D47220] mt-0.5">{cap.subtitle}</p>
                  <p className="mt-2.5 text-sm text-[#636160] font-medium leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works — 3 Crisp Steps */}
      <section className="bg-[#FAF5EF] border-y border-[#EFECE6] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#D47220]">
              How it works
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-[#231F1C] tracking-tight">
              From textbook page to village experiment in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#EFECE6] shadow-soft-sm"
              >
                <span className="inline-flex items-center justify-center px-3 py-1 rounded-xl bg-[#FFEEDD] text-[#D47220] text-xs font-extrabold">
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-base font-extrabold text-[#352F2A]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#636160] font-medium leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built for Rural Realities */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#EFECE6] shadow-soft-sm"
              >
                <div
                  className={`w-10 h-10 rounded-2xl ${pillar.iconBg} ${pillar.iconColor} flex items-center justify-center mb-3`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h4 className="font-extrabold text-sm text-[#352F2A]">{pillar.title}</h4>
                <p className="text-xs text-[#636160] mt-1.5 font-medium leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
};
