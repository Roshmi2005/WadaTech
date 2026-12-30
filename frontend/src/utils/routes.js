import { getToken, getUser } from "./authStorage";

export const currentUser = () => (getToken() ? getUser() : null);

export const homeFor = (role) => {
  if (role === "admin") return "/admin";
  if (role === "employee") return "/staff";
  if (role === "citizen") return "/citizen";
  return "/";
};

/** Only follow a post-login redirect that the signed-in role may open. */
export const redirectAfterLogin = (role, from) => {
  const home = homeFor(role);
  if (typeof from !== "string" || !from.startsWith("/") || from.startsWith("//")) return home;
  const area = from.split(/[/?]/)[1];
  const owner = { admin: "admin", staff: "employee", citizen: "citizen", inquiries: "citizen" }[area];
  if ((area === "staff" || area === "admin") && (role === "employee" || role === "admin"))
    return home + from.slice(area.length + 1);
  if (owner) return owner === role ? from : home;
  return role === "citizen" ? from : home;
};

// Old single-page anchors, kept so saved bookmarks still land somewhere useful.
export const LEGACY_ANCHORS = {
  "/": { home: "/", services: "/services", contact: "/contact", faq: "/faq" },
  "/citizen": {
    home: "/citizen",
    services: "/citizen/services",
    events: "/citizen/events",
    notices: "/citizen/notices",
    faq: "/citizen/faq",
    contact: "/citizen/contact",
  },
  "/staff": {
    dashboard: "/staff",
    requests: "/staff/requests",
    payments: "/staff/payments",
    posts: "/staff/posts",
  },
  "/admin": {
    dashboard: "/admin",
    requests: "/admin/requests",
    payments: "/admin/payments",
    posts: "/admin/posts",
  },
};
