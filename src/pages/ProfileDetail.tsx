import { useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ProfilePage } from "@/components/pages/ProfilePage";
import type { Profile } from "@/components/pages/profiles";
import { paintOver } from "@/components/pages/wipe";
import { SEO } from "@/components/SEO";

const ProfileDetail = ({ profile }: { profile: Profile }) => {
  const navigate = useNavigate();
  const { path } = profile;
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [path]);
  return (
    <>
      <SEO path={path} />
      <ProfilePage key={path} profile={profile} onGo={(to) => paintOver(() => navigate(to))} onClose={(to) => paintOver(() => navigate("/", { state: { to } }))} />
    </>
  );
};

export default ProfileDetail;
