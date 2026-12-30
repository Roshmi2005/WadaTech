import { Navigate, Outlet, useLocation } from "react-router-dom";
import { currentUser, homeFor } from "../../utils/routes";

const RequireRole = ({ roles, children }) => {
  const location = useLocation();
  const user = currentUser();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!roles.includes(user.role)) {
    // Keep old /staff links working for admins.
    const rest = location.pathname.replace(/^\/(staff|admin)/, "");
    const isStaffArea = rest !== location.pathname;
    const target =
      isStaffArea && ["admin", "employee"].includes(user.role)
        ? homeFor(user.role) + rest
        : homeFor(user.role);
    return <Navigate to={target} replace />;
  }
  return children || <Outlet />;
};

export default RequireRole;
