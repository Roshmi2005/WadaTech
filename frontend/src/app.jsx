import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import Home from "./pages/home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CitizenHome from "./pages/CitizenHome";
import CitizenProfile from "./pages/CitizenProfile";
import ServiceDetail from "./pages/ServiceDetails";
import Complaint from "./pages/Complaint";
import NotFound from "./pages/NotFound";
import ScrollToTop from "./components/ScrollToTop";
import WardAssistant from "./components/application/WardAssistant";
import RequireRole from "./components/layout/RequireRole";
import { CitizenLayout, PublicLayout, SectionPage } from "./components/layout/Layout";
import Services from "./components/home/Services";
import Contact from "./components/home/Contact";
import FAQ from "./components/home/FAQ";
import Events, { EventCategory } from "./components/citizen/Events";
import Notices from "./components/citizen/Notices";
import StaffDashboard from "./components/staff/StaffDashboard";
import { StaffLayout } from "./components/staff/StaffShared";
import StaffRequests from "./pages/staff/StaffRequests";
import StaffReview from "./pages/staff/StaffReview";
import StaffPayments from "./pages/staff/StaffPayments";
import StaffPosts from "./pages/staff/StaffPosts";
import StaffProfile from "./pages/staff/StaffProfile";
import AdminUsers from "./pages/staff/AdminUsers";
import services, { findService, servicePath } from "./data/Services";
import { currentUser, homeFor } from "./utils/routes";
import "./styles/global.css";

const citizenOnly = (element) => <RequireRole roles={["citizen"]}>{element}</RequireRole>;

const section = (title, element, home) => (
  <SectionPage title={title} home={home}>
    {element}
  </SectionPage>
);

/** Old /citizen/services/:serviceId links. */
const LegacyServiceRedirect = () => {
  const service = findService(useParams().serviceId);
  return service ? (
    <Navigate to={servicePath(service)} replace />
  ) : (
    <NotFound standalone={false} title="Service not found" />
  );
};

const HomeRedirect = () => <Navigate to={homeFor(currentUser()?.role)} replace />;

const staffRoutes = (path, role) => (
  <Route path={path} element={<RequireRole roles={[role]} />}>
    <Route element={<StaffLayout />}>
      <Route index element={<StaffDashboard />} />
      <Route path="dashboard" element={<Navigate to={path} replace />} />
      <Route path="requests" element={<StaffRequests />} />
      <Route path="requests/:id" element={<StaffReview />} />
      <Route path="payments" element={<StaffPayments />} />
      <Route path="posts" element={<StaffPosts />} />
      <Route path="profile" element={<StaffProfile />} />
      {role === "admin" && <Route path="users" element={<AdminUsers />} />}
      <Route path="*" element={<NotFound standalone={false} />} />
    </Route>
  </Route>
);

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={section("Services", <Services layout="grid" />)} />
          <Route path="/contact" element={section("Contact", <Contact />)} />
          <Route path="/faq" element={section("FAQ", <FAQ />)} />
        </Route>
        <Route path="/home" element={<HomeRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {services
          .filter((s) => s.applicationType)
          .map((service) => {
            const base = servicePath(service);
            const page = (tab) => citizenOnly(<ServiceDetail service={service} tab={tab} />);
            return (
              <Route key={base} path={base}>
                <Route index element={<ServiceDetail service={service} />} />
                <Route path="apply" element={page("apply")} />
                <Route path="payment" element={page("payment")} />
                <Route path="track" element={page("track")} />
                <Route path="track/:id" element={page("track")} />
              </Route>
            );
          })}
        <Route path="/citizenship-certificate" element={<Navigate to="/nagarita" replace />} />
        <Route path="/complaints" element={<Navigate to="/inquiries" replace />} />

        <Route element={<RequireRole roles={["citizen"]} />}>
          <Route element={<CitizenLayout />}>
            <Route path="/citizen" element={<CitizenHome />} />
            <Route path="/citizen/services" element={section("Services", <Services layout="grid" />, "/citizen")} />
            <Route path="/citizen/services/:serviceId" element={<LegacyServiceRedirect />} />
            <Route path="/citizen/events" element={section("Events", <Events />, "/citizen")} />
            <Route path="/citizen/events/:category" element={<EventCategory />} />
            <Route path="/citizen/notices" element={section("Notices", <Notices />, "/citizen")} />
            <Route path="/citizen/faq" element={section("FAQ", <FAQ />, "/citizen")} />
            <Route path="/citizen/contact" element={section("Contact", <Contact />, "/citizen")} />
            <Route path="/citizen/profile" element={<CitizenProfile />} />
            <Route path="/citizen/*" element={<NotFound standalone={false} />} />
            <Route path="/inquiries" element={<Complaint />} />
          </Route>
        </Route>

        {staffRoutes("/staff", "employee")}
        {staffRoutes("/admin", "admin")}

        <Route path="*" element={<NotFound />} />
      </Routes>
      <WardAssistant />
    </BrowserRouter>
  );
}

export default App;
