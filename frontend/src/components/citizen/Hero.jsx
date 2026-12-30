import React from "react";
import { Link } from "react-router-dom";
import heroImage from "../../assets/logo/citizen.jpg";
import "../../styles/citizenHero.css";

const CitizenHero = ({ userName = "Citizen", noticeCount = 3, eventCount = 2 }) => {
  return (
    <section className="citizen-hero">
      <img
        src={heroImage}
        alt="Citizen using WadaTech at the ward office"
        className="citizen-hero-bg-image"
      />

      <div className="citizen-hero-text">
        <h1 className="citizen-hero-heading">Welcome back, {userName}</h1>
        <p className="citizen-hero-np">वडा कार्यालयमा तपाईंलाई स्वागत छ</p>

        <div className="citizen-hero-highlights">
          <Link to="/citizen/notices" className="citizen-highlight-pill">
            🔔 {noticeCount} New Notices
          </Link>
          <Link to="/citizen/events" className="citizen-highlight-pill">
            📅 {eventCount} Upcoming Events
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CitizenHero;