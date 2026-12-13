import React, { useState, useEffect } from 'react';
import {
  HeroSection,
  StatsRibbon,
  TaskTypesSection,
  FeaturedContests,
  HowItWorksSection,
  GuaranteeBanner,
  CtaSection,
} from '../components/landing';
import { useAuth } from '../context/AuthContext';
import { contestAPI } from '../services/api';

const LandingPage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [liveContests, setLiveContests] = useState([]);

  useEffect(() => {
    const fetchLiveContests = async () => {
      try {
        const res = await contestAPI.getContests();
        if (res.data && res.data.success) {
          setLiveContests(res.data.contests || []);
        }
      } catch (err) {
        console.warn('Could not fetch live contests for landing page:', err.message);
      }
    };
    fetchLiveContests();
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Hero */}
      <HeroSection isAuthenticated={isAuthenticated} isAdmin={isAdmin} />

      {/* 2. Stats */}
      <StatsRibbon />

      {/* 3. Task Formats */}
      <TaskTypesSection />

      {/* 4. Featured Live Contests from MongoDB */}
      <FeaturedContests contests={liveContests} isAuthenticated={isAuthenticated} />

      {/* 5. How It Works */}
      <HowItWorksSection />

      {/* 6. Min Entries Guarantee Callout */}
      <GuaranteeBanner />

      {/* 7. Bottom CTA */}
      <CtaSection />
    </div>
  );
};

export default LandingPage;
