import { useCallback, useEffect, useState } from "react";
import { getPosts } from "../api/posts";
import { getApiErrorMessage } from "../api/auth";

const usePosts = (type) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getPosts(type)
      .then((list) => {
        if (!active) return;
        setPosts(list);
        setError("");
      })
      .catch((err) => active && setError(getApiErrorMessage(err, "Could not load notices and events.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [type, attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError("");
    setAttempt((n) => n + 1);
  }, []);

  return { posts, setPosts, loading, error, retry };
};

const parseDay = (value) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const formatPostDate = (value) =>
  parseDay(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

export const EVENT_CATEGORIES = [
  { slug: "ongoing-events", title: "Ongoing Events", description: "Events happening today." },
  { slug: "upcoming-events", title: "Upcoming Events", description: "Events in the next 30 days." },
  { slug: "future-events", title: "Future Events", description: "Events more than 30 days away." },
  { slug: "past-events", title: "Past Events", description: "Events that have already taken place." },
];

export const eventCategoryOf = (event) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((parseDay(event.date) - today) / 86400000);
  if (days < 0) return "past-events";
  if (days === 0) return "ongoing-events";
  return days <= 30 ? "upcoming-events" : "future-events";
};

export const eventsIn = (posts, slug) =>
  posts
    .filter((p) => p.type === "event" && eventCategoryOf(p) === slug)
    .sort((a, b) => (slug === "past-events" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

export default usePosts;
