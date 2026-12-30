import React, { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { getUser } from "../../utils/authStorage";
import services, { servicePath } from "../../data/Services";
import { logout } from "../../api/auth";
import logo from "../../assets/logo/logo.webp";
import "../../styles/citizenNavbar.css";

const navLinks = [
  { label: "Home", to: "/citizen" },
  { label: "Services", to: "/citizen/services" },
  { label: "Events", to: "/citizen/events" },
  { label: "Notices", to: "/citizen/notices" },
  { label: "FAQ", to: "/citizen/faq" },
  { label: "Contact", to: "/citizen/contact" },
  { label: "Inquiries", to: "/inquiries" },
];

const servicePaths = services.filter((s) => s.applicationType).map(servicePath);

const CitizenNavbar = () => {
  const userName = getUser()?.name || "Citizen";
  const { pathname } = useLocation();
  const inService = servicePaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const links = navLinks.map((l) => ({ ...l, end: l.to === "/citizen" }));
  const home = "/citizen";
  const profile = "/citizen/profile";
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  const initials = userName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <nav className="citizen-navbar">
      <Link to={home} className="citizen-navbar-logo">
        <img src={logo} alt="WadaTech logo" className="citizen-logo-img" />
        <span>WadaTech</span>
      </Link>

      <ul className="citizen-navbar-links">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive || (link.to === "/citizen/services" && inService) ? "active" : "")}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="citizen-navbar-profile">
        <button
          className="citizen-avatar-btn"
          onClick={() => setShowMenu((prev) => !prev)}
        >
          {initials}
        </button>

        {showMenu && (
          <div className="citizen-profile-dropdown">
            <p className="citizen-profile-name">{userName}</p>
            <button onClick={() => { setShowMenu(false); navigate(profile); }}>My Profile</button>
            <button onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default CitizenNavbar;