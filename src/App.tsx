import { HashRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import ProjectDetail from "./pages/ProjectDetail";
import NotFound from "./pages/NotFound";
import GoogleAnalytics from "./components/GoogleAnalytics";

const App = () => (
  <HashRouter>
    <GoogleAnalytics />
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/project/:slug" element={<ProjectDetail />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </HashRouter>
);

export default App;
