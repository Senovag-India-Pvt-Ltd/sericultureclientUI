import api from "./auth/api";

// Lot-number driven defaults for the cocoon dispatch / receipt entry forms.
// Backend: seedanddlf  GET /lot-defaults/farm | /lot-defaults/grainage ?lotNumber=
const baseURLSeedDfl = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

const fetchDefaults = async (side, lotNumber) => {
  const lot = String(lotNumber ?? "").trim();
  if (!lot) return null;
  const res = await api.get(baseURLSeedDfl + `lot-defaults/${side}`, {
    params: { lotNumber: lot },
  });
  const d = res?.data;
  return d && Number(d.found) === 1 ? d : null;
};

// Farm side: the logged-in farm's own receipt / screening / rearing records for the lot.
export const getFarmLotDefaults = (lotNumber) => fetchDefaults("farm", lotNumber);

// Grainage side: the latest farm supply / dispatch of this lot to the logged-in grainage.
export const getGrainageLotDefaults = (lotNumber) => fetchDefaults("grainage", lotNumber);

// "2026-07-03" -> local Date (new Date("2026-07-03") would be UTC midnight).
export const toLocalDate = (ymd) => {
  if (!ymd) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

// Value for a <select>/<input>: "" when absent, otherwise the value as a string.
export const asField = (v) => (v === null || v === undefined ? "" : String(v));
