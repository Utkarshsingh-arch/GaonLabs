import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sprout, BookOpen, FlaskConical } from 'lucide-react';

export const HeroSection: React.FC = () => {
  return (
    <section className="relative overflow-hidden pt-12 pb-16 md:pt-20 md:pb-24 border-b border-[#EFECE6]">
      {/* Subtle warm radial wash */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-6xl h-80 bg-gradient-to-b from-[#FFEEDD]/50 via-[#FAF5EF]/30 to-transparent pointer-events-none -z-10" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Crisp Value Proposition */}
        <div className="lg:col-span-7 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5EF] border border-[#EFECE6] text-xs font-bold text-[#636160] mb-5">
            <span className="w-2 h-2 rounded-full bg-[#48AF76]" />
            <span>Offline-First STEM for Grades 6–8</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#231F1C] tracking-tight leading-[1.15]">
            Turn every village into a{' '}
            <span className="text-[#FA9C4D]">living science lab.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#636160] max-w-xl leading-relaxed font-medium">
            GaonLabs connects <strong className="text-[#352F2A]">CBSE / NCERT</strong> and{' '}
            <strong className="text-[#352F2A]">Karnataka State Board</strong> textbooks directly to
            farmland, soil, local tools, and everyday rural life.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <Link
              to="/signup"
              className="px-7 py-3.5 rounded-2xl bg-[#FA9C4D] hover:bg-[#EB8833] text-white font-extrabold text-sm shadow-orange-glow transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 group"
            >
              <span>Student Registration</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/signin"
              className="px-7 py-3.5 rounded-2xl bg-[#FFFFFF] hover:bg-[#FAF5EF] text-[#352F2A] font-bold text-sm border border-[#EFECE6] shadow-soft-sm transition-all flex items-center justify-center gap-2"
            >
              <span>Sign In</span>
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-[#636160]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#48AF76]" />
              Works without constant internet
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#48AF76]" />
              English &amp; ಕನ್ನಡ (Kannada)
            </span>
          </div>
        </div>

        {/* Right: Clean Architectural Bridge Card (Not a fake dashboard) */}
        <div className="lg:col-span-5">
          <div className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#EFECE6] shadow-soft-md">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFECE6]">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#9E9B97]">
                How GaonLabs Bridges Learning
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#CEECDA] text-[#389461] text-[11px] font-bold">
                Class 7–8 STEM
              </span>
            </div>

            <div className="mt-5 space-y-3.5">
              <div className="p-4 rounded-2xl bg-[#F8F4EE] flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFEEDD] text-[#D47220] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#9E9B97] uppercase tracking-wider">
                    1. Textbook Concept
                  </p>
                  <p className="text-sm font-extrabold text-[#352F2A] mt-0.5">
                    Force, Pressure &amp; Crop Irrigation
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF9F4] border border-[#FFD9B8] flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFCF4F]/40 text-[#D47220] flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#D47220] uppercase tracking-wider">
                    2. Village Observation (STEM Lens)
                  </p>
                  <p className="text-sm font-extrabold text-[#352F2A] mt-0.5">
                    Why drip pipes &amp; hand pumps work on your farm
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#E8F7EE] flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#CEECDA] text-[#389461] flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#389461] uppercase tracking-wider">
                    3. Hands-On Experiment
                  </p>
                  <p className="text-sm font-extrabold text-[#352F2A] mt-0.5">
                    Build &amp; measure a low-cost water siphon at home
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
