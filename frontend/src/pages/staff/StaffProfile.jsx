import { StaffPage } from "../../components/staff/StaffShared";
import { useStaffArea } from "../../components/staff/useStaff";

const StaffProfile = () => {
  const { user, isAdmin } = useStaffArea();
  return (
    <StaffPage title="My Profile">
      <div className="service-card">
        <dl className="detail-rows">
          {[
            ["Full Name", user.name],
            ["Email", user.email],
            ["Role", isAdmin ? "Admin" : "Staff (Employee)"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </StaffPage>
  );
};

export default StaffProfile;
