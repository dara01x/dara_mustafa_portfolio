import { Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import ProjectDetail from "./pages/ProjectDetail";
import ProfileDetail from "./pages/ProfileDetail";
import NotFound from "./pages/NotFound";
import GoogleAnalytics from "./components/GoogleAnalytics";
import { profiles } from "./components/pages/profiles";

const App = () => (
  <>
    <GoogleAnalytics />
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/project/:slug" element={<ProjectDetail />} />
      {profiles.map((profile) => (
        <Route key={profile.lang} path={profile.path} element={<ProfileDetail profile={profile} />} />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </>
);

export default App;
