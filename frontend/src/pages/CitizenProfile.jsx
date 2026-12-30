import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CitizenNavbar from "../components/citizen/Navbar";
import { getProfile } from "../api/citizen";
import { getUser, isAuthenticated, saveAuth, getToken } from "../utils/authStorage";
import { getApiErrorMessage } from "../api/auth";
import "../styles/citizenProfile.css";

const CitizenProfile = () => {
  const navigate = useNavigate();
  const cached = getUser();
  const [user, setUser] = useState(cached);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const load = async () => {
      try {
        const profile = await getProfile();
        setUser(profile);
        saveAuth(getToken(), {
          id: profile._id || profile.id,
          name: profile.name,
          email: profile.email,
          role: profile.role,
          profilePicture: profile.profilePicture,
        });
      } catch (err) {
        setError(getApiErrorMessage(err, "Could not load profile."));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const displayName = user?.name || "Citizen";
  const initials = displayName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      <CitizenNavbar userName={displayName} />

      <section className="profile-page">
        {loading ? (
          <p className="profile-subtext">Loading profile...</p>
        ) : error ? (
          <p className="profile-subtext">{error}</p>
        ) : (
          <>
            <div className="profile-header-card">
              <div className="profile-avatar-large">{initials}</div>
              <div>
                <h1 className="profile-name">{displayName}</h1>
                <p className="profile-subtext">
                  {user?.role || "citizen"} · {user?.email}
                </p>
              </div>
            </div>

            <div className="profile-details-grid">
              <div className="profile-detail-card">
                <h2>Account Information</h2>
                <div className="profile-detail-row">
                  <span>Full Name</span>
                  <span>{user?.name}</span>
                </div>
                <div className="profile-detail-row">
                  <span>Email</span>
                  <span>{user?.email}</span>
                </div>
                <div className="profile-detail-row">
                  <span>Role</span>
                  <span>{user?.role}</span>
                </div>
                <div className="profile-detail-row">
                  <span>Status</span>
                  <span>{user?.isActive === false ? "Inactive" : "Active"}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default CitizenProfile;
