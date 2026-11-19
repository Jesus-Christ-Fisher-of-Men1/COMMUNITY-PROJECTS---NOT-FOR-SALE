import { useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import SiteLayout from "@/components/site/SiteLayout";
import Home from "@/pages/Home";
import ReportPage from "@/pages/ReportPage";
import ConfessionPage from "@/pages/ConfessionPage";
import ResourcesPage from "@/pages/ResourcesPage";
import PrayerPage from "@/pages/PrayerPage";
import AboutPage from "@/pages/AboutPage";
import AccessibilityPage from "@/pages/AccessibilityPage";
import EmergencyPage from "@/pages/EmergencyPage";
import StatusPage from "@/pages/StatusPage";
import StaffLogin from "@/pages/staff/StaffLogin";
import StaffLayout, { RoleGate } from "@/pages/staff/StaffLayout";
import CasesPage from "@/pages/staff/CasesPage";
import CaseDetail from "@/pages/staff/CaseDetail";
import PrayerQueue from "@/pages/staff/PrayerQueue";
import AuditLog from "@/pages/staff/AuditLog";
import TeamPage from "@/pages/staff/TeamPage";
import ScriptureAdmin from "@/pages/staff/ScriptureAdmin";
import AccountPage from "@/pages/staff/AccountPage";

const CASE = ["admin", "safeguarding_lead", "reviewer"];

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollTop />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/confessions" element={<ConfessionPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/prayer" element={<PrayerPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/accessibility" element={<AccessibilityPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
            <Route path="/status" element={<StatusPage />} />
          </Route>
          <Route path="/staff/login" element={<StaffLogin />} />
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<RoleGate roles={CASE}><CasesPage /></RoleGate>} />
            <Route path="cases/:caseId" element={<RoleGate roles={CASE}><CaseDetail /></RoleGate>} />
            <Route path="prayer" element={<RoleGate roles={["admin", "prayer_moderator"]}><PrayerQueue /></RoleGate>} />
            <Route path="audit" element={<RoleGate roles={["admin"]}><AuditLog /></RoleGate>} />
            <Route path="team" element={<RoleGate roles={["admin"]}><TeamPage /></RoleGate>} />
            <Route path="scripture" element={<RoleGate roles={["admin"]}><ScriptureAdmin /></RoleGate>} />
            <Route path="account" element={<AccountPage />} />
          </Route>
        </Routes>
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
