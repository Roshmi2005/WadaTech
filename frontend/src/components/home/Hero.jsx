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
        <Link to="/services" className="explore-btn">
          Explore Services
        </Link>

        <Link to="/login" className="citizen-btn">
          Citizen Login
        </Link>
      </div>
    </section>
  );
}

export default Hero;
