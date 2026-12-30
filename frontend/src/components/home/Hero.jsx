import { Link } from "react-router-dom";
import heroImage from "../../assets/logo/hero.png";
import "../../styles/hero.css";

function Hero() {
  return (
    <section className="hero">
      <img
        src={heroImage}
        alt="Digital Ward Management System"
        className="hero-image"
      />

      <div className="hero-buttons">
        <a href="#services" className="explore-btn">
          Explore Services
        </a>

        <Link to="/login" className="citizen-btn">
          Citizen Login
        </Link>
      </div>
    </section>
  );
}

export default Hero;
