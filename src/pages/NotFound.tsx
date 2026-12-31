import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Lost } from "@/components/pages/Lost";

const NotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Page not found - Dara Mustafa";
    console.error("404 Error: User attempted to access non-existent route:", pathname);
  }, [pathname]);

  return <Lost what="Page" back="Back to the start" onBack={() => navigate("/")} />;
};

export default NotFound;
