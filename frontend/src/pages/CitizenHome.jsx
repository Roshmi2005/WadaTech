import React from "react";
import CitizenHero from "../components/citizen/Hero";
import Services from "../components/home/Services";
import Events from "../components/citizen/Events";
import Notices from "../components/citizen/Notices";
import FAQ from "../components/home/FAQ";
import Contact from "../components/home/Contact";
import { getUser } from "../utils/authStorage";

const CitizenHome = () => {
  const userName = getUser()?.name || "Citizen";

  return (
    <>
      <CitizenHero userName={userName} noticeCount={2} eventCount={4} />
      <Services />
      <Events />
      <Notices />
      <FAQ />
      <Contact />
    </>
  );
};

export default CitizenHome;
