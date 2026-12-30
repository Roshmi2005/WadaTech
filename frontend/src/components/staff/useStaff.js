import { createContext, useContext, useEffect, useState } from "react";
import { getUser } from "../../utils/authStorage";
import { homeFor } from "../../utils/routes";
import { getStaffApplications, updateStaffApplicationStatus } from "../../api/services";
import { getApiErrorMessage } from "../../api/auth";

export const PostsContext = createContext(null);

export const usePosts = () => useContext(PostsContext);

export const useStaffArea = () => {
  const user = getUser() || {};
  return { user, base: homeFor(user.role), isAdmin: user.role === "admin" };
};

export const isPendingCash = (app) =>
  app.paymentMethod === "Cash" && app.paymentStatus === "Pending";

export const useStaffApplications = () => {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStaffApplications()
      .then(setApplications)
      .catch((err) => setError(getApiErrorMessage(err, "Could not load citizen applications.")))
      .finally(() => setLoading(false));
  }, []);

  const run = async (action, fallback) => {
    try {
      setError("");
      await action();
      setApplications(await getStaffApplications());
    } catch (err) {
      setError(getApiErrorMessage(err, fallback));
    }
  };

  const decide = (id, status) =>
    run(() => updateStaffApplicationStatus(id, status), "Could not update application.");

  return { applications, error, loading, run, decide };
};
