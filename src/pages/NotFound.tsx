import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Lost } from "@/components/pages/Lost";
import { SEO } from "@/components/SEO";

const NotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", pathname);
  }, [pathname]);

  return (
    <>
      <SEO />
      <Lost what="Page" back="Back to the start" onBack={() => navigate("/")} />
    </>
  );
};

export default NotFound;
