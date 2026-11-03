// ============================================
// BlockMaster - App Shell (Enhanced)
// ============================================

import { useState, useEffect, useCallback } from 'react';
import { GameProvider, useGame } from './store/GameContext';
import { AdMobService } from './services/AdMobService';
import SplashScreen from './screens/SplashScreen';
import MainMenu from './screens/MainMenu';
import GameScreen from './screens/GameScreen';
import GameOverScreen from './screens/GameOverScreen';
import Settings from './components/Settings';
import DailyMissions from './components/DailyMissions';
import DailyPuzzle from './components/DailyPuzzle';
import InviteFriends from './components/InviteFriends';
import Achievements from './components/Achievements';
import Leaderboard from './components/Leaderboard';
import PrivacyPolicy from './screens/PrivacyPolicy';
import './App.css';

function AppContent() {
  const { state } = useGame();
  const [showSplash, setShowSplash] = useState(true);

  // Initialize AdMob once
  useEffect(() => {
    AdMobService.getInstance().initialize();
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <div className="app">
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
      <div className="screen">
        {state.screen === 'menu' && <MainMenu />}
        {state.screen === 'game' && <GameScreen />}
        {state.screen === 'gameover' && <GameOverScreen />}
        {state.screen === 'settings' && <Settings />}
        {state.screen === 'missions' && <DailyMissions />}
        {state.screen === 'puzzle' && <DailyPuzzle />}
        {state.screen === 'invite' && <InviteFriends />}
        {state.screen === 'achievements' && <Achievements />}
        {state.screen === 'leaderboard' && <Leaderboard />}
        {state.screen === 'privacy' && <PrivacyPolicy />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}
