import { useRef } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "../../styles/services.css";
import { Link } from "react-router-dom";
import services, { servicePath } from "../../data/Services";

function Services({ layout = "carousel" }) {
  const isGrid = layout === "grid";
  const servicesRef = useRef(null);

  const scrollServices = (direction) => {
    if (servicesRef.current) {
      const scrollAmount = 350;

      servicesRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section className="services">
      <div className="services-container">

        <div className="services-header">
          <span>OUR SERVICES</span>
          <h2>Ward Services</h2>
        </div>

        <div className="services-wrapper">

          {!isGrid && (
          <button
            className="service-arrow service-arrow-left"
            onClick={() => scrollServices("left")}
            aria-label="Previous services"
          >
            <FaChevronLeft />
          </button>
          )}

          <div className={isGrid ? "services-grid" : "services-scroll"} ref={servicesRef}>
            {services.map((service, index) => (
              <div className="service-item" key={index}>

                <h3>{service.title}</h3>

                <p>{service.description}</p>

              <Link to={servicePath(service)}>
  View Service →
</Link>

              </div>
            ))}
          </div>

          {!isGrid && (
          <button
            className="service-arrow service-arrow-right"
            onClick={() => scrollServices("right")}
            aria-label="Next services"
          >
            <FaChevronRight />
          </button>
          )}

        </div>

      </div>
    </section>
  );
}

export default Services;