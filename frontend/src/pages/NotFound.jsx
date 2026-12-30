import { Link, useLocation } from "react-router-dom";
import { RoleNavbar } from "../components/layout/Layout";
import { currentUser, homeFor } from "../utils/routes";

const NotFound = ({
  title = "Page not found",
  message,
  standalone = true,
}) => {
  const { pathname } = useLocation();
  const home = homeFor(currentUser()?.role);

  return (
    <>
      {standalone && <RoleNavbar />}
      <div className="not-found">
        <p className="not-found-code">404</p>
        <h1>{title}</h1>
        <p>{message || `We couldn't find "${pathname}".`}</p>
        <Link to={home} className="btn-primary">
          Back to Home
        </Link>
      </div>
    </>
  );
};

export default NotFound;
