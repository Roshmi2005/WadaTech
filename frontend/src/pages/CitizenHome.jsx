import React from "react";
import CitizenHero from "../components/citizen/Hero";
import Services from "../components/home/Services";
import Events from "../components/citizen/Events";
import Notices from "../components/citizen/Notices";
import FAQ from "../components/home/FAQ";
import Contact from "../components/home/Contact";
import { getUser } from "../utils/authStorage";
import usePosts, { eventCategoryOf } from "../utils/usePosts";

const CitizenHome = () => {
  const userName = getUser()?.name || "Citizen";
  const feed = usePosts();
  const ready = !feed.loading && !feed.error;
  const notices = feed.posts.filter((p) => p.type === "notice").length;
  const events = feed.posts.filter((p) => p.type === "event" && eventCategoryOf(p) !== "past-events").length;

  return (
    <>
      <CitizenHero userName={userName} noticeCount={ready ? notices : null} eventCount={ready ? events : null} />
      <Services />
      <Events feed={feed} />
      <Notices feed={feed} limit={4} />
      <FAQ />
      <Contact />
    </>
  );
};

export default CitizenHome;
