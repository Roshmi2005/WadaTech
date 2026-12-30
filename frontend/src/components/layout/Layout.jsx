import { Outlet } from "react-router-dom";
import Navbar from "../home/Navbar";
import CitizenNavbar from "../citizen/Navbar";
import StaffNavbar from "../staff/StaffNavbar";
import Breadcrumbs from "./Breadcrumbs";
import { currentUser } from "../../utils/routes";

export const RoleNavbar = () => {
  const role = currentUser()?.role;
  if (role === "citizen") return <CitizenNavbar />;
  if (role === "employee" || role === "admin") return <StaffNavbar />;
  return <Navbar />;
};

export const PublicLayout = () => (
  <>
    <Navbar />
    <main className="page-main">
      <Outlet />
    </main>
  </>
);

export const CitizenLayout = () => (
  <div className="citizen-home">
    <CitizenNavbar />
    <main className="page-main">
      <Outlet />
    </main>
  </div>
);

/** A dedicated page for one content section. */
export const SectionPage = ({ title, home = "/", children }) => (
  <>
    <div className="page-crumbs">
      <Breadcrumbs items={[{ label: "Home", to: home }, { label: title }]} />
    </div>
    {children}
  </>
);
