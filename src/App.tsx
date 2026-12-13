import { Navigate, Route, Routes } from "react-router-dom";
import { SiteFrame } from "@/components/SiteFrame";
import { LobbyPage } from "@/pages/LobbyPage";
import { BlackjackPage } from "@/pages/BlackjackPage";
import { PokerPage } from "@/pages/PokerPage";
import { RoulettePage } from "@/pages/RoulettePage";
import { StatsPage } from "@/pages/StatsPage";

export function App() {
  return (
    <SiteFrame>
      <Routes>
        <Route path="/" element={<LobbyPage />} />
        <Route path="/blackjack" element={<BlackjackPage />} />
        <Route path="/poker" element={<PokerPage />} />
        <Route path="/roulette" element={<RoulettePage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SiteFrame>
  );
}
