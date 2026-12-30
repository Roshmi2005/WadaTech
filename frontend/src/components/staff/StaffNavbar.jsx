import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { getUser } from "../../utils/authStorage";
import { homeFor } from "../../utils/routes";
import { logout } from "../../api/auth";
import logo from "../../assets/logo/logo.webp";
import "../../styles/staffNavbar.css";

const navLinks = [
  { label: "Dashboard", path: "" },
  { label: "Requests", path: "/requests" },
  { label: "Payments", path: "/payments" },
  { label: "Notices & Events", path: "/posts" },
  { label: "Users", path: "/users", adminOnly: true },
];

const StaffNavbar = () => {
  const user = getUser();
  const staffName = user?.name || "Staff";
  const home = homeFor(user?.role);
  const profile = `${home}/profile`;
  const links = navLinks
    .filter((l) => !l.adminOnly || user?.role === "admin")
    .map((l) => ({ label: l.label, to: home + l.path, end: !l.path }));
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  const initials = staffName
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
    <nav className="staff-navbar">
      <Link to={home} className="staff-navbar-logo">
        <img src={logo} alt="WadaTech logo" className="staff-logo-img" />
        <span>WadaTech</span>
      </Link>

      <ul className="staff-navbar-links">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="staff-navbar-profile">
        <button
          className="staff-avatar-btn"
          onClick={() => setShowMenu((prev) => !prev)}
        >
          {initials}
        </button>

        {showMenu && (
          <div className="staff-profile-dropdown">
            <p className="staff-profile-name">{staffName}</p>
            <button onClick={() => { setShowMenu(false); navigate(profile); }}>My Profile</button>
            <button onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default StaffNavbar;