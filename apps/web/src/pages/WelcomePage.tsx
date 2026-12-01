import React from 'react';
import { HeroSection } from '../components/landing/HeroSection';
import { PlatformCapabilities } from '../components/landing/PlatformCapabilities';

export const WelcomePage: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col bg-[#FBFAF9]">
      <HeroSection />
      <PlatformCapabilities />
    </div>
  );
};
