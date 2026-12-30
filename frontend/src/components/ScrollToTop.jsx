import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LEGACY_ANCHORS } from "../utils/routes";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  // Send bookmarks that still use the old section anchors to the matching page.
  useEffect(() => {
    if (!hash) return;
    const target = LEGACY_ANCHORS[pathname]?.[hash.slice(1)];
    if (target) navigate(target, { replace: true });
  }, [pathname, hash, navigate]);

  return null;
}

export default ScrollToTop;
