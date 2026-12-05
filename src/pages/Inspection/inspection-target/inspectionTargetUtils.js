// Shared helpers for IN-016 daily inspection targets.

export const baseURLTargetSetting = process.env.REACT_APP_API_BASE_URL_TARGET_SETTING;
export const baseURLMasterData = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;

// Backend expects plain yyyy-MM-dd dates (LocalDate), built from local time so IST dates don't shift a day.
export const toApiDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const toDisplayDate = (isoDate) => {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
};

export const officerLabel = (user) => {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name ? `${name} (${user.username})` : user.username;
};

export const STATUS_VARIANT = {
  Completed: "success",
  "In Progress": "info",
  "Partially Achieved": "warning",
  Pending: "secondary",
  Upcoming: "light",
  "Not Achieved": "danger",
};

export const percentVariant = (pct) => (pct >= 100 ? "success" : pct >= 50 ? "warning" : "danger");
