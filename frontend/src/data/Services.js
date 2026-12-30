// Single source for the services list and the service routes.
import { slugify } from "../utils/slugify";

const services = [
  {
    title: "Marriage Certificate",
    applicationType: "Marriage Certificate",
    fee: 200,
    description:
      "Apply for and manage your marriage certificate through your ward office online.",
  },
  {
    title: "Birth Certificate",
    applicationType: "Birth Certificate",
    fee: 100,
    description:
      "Register a birth and request your official birth certificate easily.",
  },
  {
    title: "Death Certificate",
    applicationType: "Death Certificate",
    fee: 100,
    description:
      "Submit details and apply for an official death certificate through your ward.",
  },
  {
    title: "Complaints",
    applicationType: null,
    fee: 0,
    description:
      "Submit complaints and concerns to your ward and track their progress.",
  },
  {
    title: "Home Tax",
    applicationType: "Home Tax",
    fee: 500,
    description:
      "View your home tax information and make your ward tax payments online.",
  },
  {
    title: "Nagarita",
    applicationType: "Nagarita",
    fee: 50,
    description:
      "Get information and assistance for citizenship registration and related ward services.",
  },
  {
    title: "NID",
    applicationType: "NID",
    fee: 100,
    description:
      "Access information and assistance for your National Identity Card services.",
  },
];

export const servicePath = (service) =>
  service.applicationType ? `/${slugify(service.title)}` : "/inquiries";

export const findService = (slug) =>
  services.find((service) => slugify(service.title) === slug);

export default services;