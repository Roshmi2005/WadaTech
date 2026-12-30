import { useState } from "react";
import { FaBars, FaTimes } from "react-icons/fa";
import "../../styles/navbar.css";
import logo from "../../assets/logo/logo.webp";
import { Link, NavLink, useLocation } from "react-router-dom";
import services, { servicePath } from "../../data/Services";

const navLinks = [
  { label: "Home", to: "/" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" },
  { label: "FAQ", to: "/faq" },
  { label: "Inquiries", to: "/inquiries" },
];

const servicePaths = services.filter((s) => s.applicationType).map(servicePath);



function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const close = () => setMenuOpen(false);
  const inService = servicePaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <header className="navbar">

      <Link to="/" className="navbar-logo" onClick={close}>
        <img src={logo} alt="Logo" />
        <h2>WadaTech</h2>
      </Link>

      <ul className={menuOpen ? "nav-links active" : "nav-links"}>
        {navLinks.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === "/"}
              onClick={close}
              className={({ isActive }) =>
                isActive || (link.to === "/services" && inService) ? "active" : ""
              }
            >
              {link.label}
            </NavLink>
          </li>
        ))}


        <div className="mobile-buttons">
          <Link to="/login" onClick={close}><button className="login-btn">Login</button></Link>
          <Link to="/register" onClick={close}><button className="register-btn">Register</button></Link>
        </div>
      </ul>

      <div className="desktop-buttons">
       <Link to={"/login"}> <button className="login-btn">Login </button></Link>
       <Link to={"/register"}> <button className="register-btn">Register</button></Link>
      </div>

      <div
        className="menu-icon"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <FaTimes /> : <FaBars />}
      </div>

    </header>
  );
}

export default Navbar;