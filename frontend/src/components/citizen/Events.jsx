import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import Breadcrumbs from "../layout/Breadcrumbs";
import NotFound from "../../pages/NotFound";
import usePosts, { EVENT_CATEGORIES, eventsIn, formatPostDate } from "../../utils/usePosts";
import PostsStatus from "./PostsStatus";
import "../../styles/events.css";

const EventList = ({ events }) =>
  events.length ? (
    <ul className="event-card-list">
      {events.map((event) => (
        <li key={event._id}>
          <strong>{event.title}</strong> <span className="post-meta">· {formatPostDate(event.date)}</span>
          {event.description && <p className="post-body">{event.description}</p>}
        </li>
      ))}
    </ul>
  ) : (
    <p className="event-card-desc">No events in this category.</p>
  );

const EventsView = ({ feed }) => {
  const scrollRef = useRef(null);
  const hasEvents = feed.posts.some((p) => p.type === "event");

  const scroll = (direction) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: direction * 320, behavior: "smooth" });
    }
  };

  return (
    <section className="events-section">
      <p className="events-eyebrow">STAY INVOLVED</p>
      <h2 className="events-heading">Events</h2>

      <PostsStatus feed={feed} empty={!hasEvents} emptyText="No events have been published yet.">
        <div className="events-carousel-wrap">
          <button className="events-arrow" onClick={() => scroll(-1)} aria-label="Previous events">
            &#8249;
          </button>

          <div className="events-carousel" ref={scrollRef}>
            {EVENT_CATEGORIES.map((category) => {
              const events = eventsIn(feed.posts, category.slug);
              return (
                <div className="event-card" key={category.slug}>
                  <h3>{category.title}</h3>
                  <p className="event-card-desc">{category.description}</p>
                  <EventList events={events.slice(0, 3)} />
                  <Link to={`/citizen/events/${category.slug}`} className="event-card-link">
                    View All ({events.length}) &rarr;
                  </Link>
                </div>
              );
            })}
          </div>

          <button className="events-arrow" onClick={() => scroll(1)} aria-label="Next events">
            &#8250;
          </button>
        </div>
      </PostsStatus>
    </section>
  );
};

const EventsPage = () => <EventsView feed={usePosts("event")} />;

const Events = ({ feed }) => (feed ? <EventsView feed={feed} /> : <EventsPage />);

export const EventCategory = () => {
  const { category: slug } = useParams();
  const feed = usePosts("event");
  const category = EVENT_CATEGORIES.find((c) => c.slug === slug);

  if (!category) return <NotFound standalone={false} title="Event category not found" />;

  return (
    <>
      <div className="page-crumbs">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/citizen" },
            { label: "Events", to: "/citizen/events" },
            { label: category.title },
          ]}
        />
      </div>
      <section className="events-section">
        <h2 className="events-heading">{category.title}</h2>
        <div className="event-card event-card-wide">
          <p className="event-card-desc">{category.description}</p>
          <PostsStatus feed={feed}>
            <EventList events={eventsIn(feed.posts, slug)} />
          </PostsStatus>
          <Link to="/citizen/events" className="event-card-link">
            &larr; Back to Events
          </Link>
        </div>
      </section>
    </>
  );
};

export default Events;
