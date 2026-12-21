import { useEffect, useState } from "react";
import { Icon } from "../../components";
import "./farmer-count-summary.css";

// Farmer counts come from farmer-registration /dashboard/farmer-counts: one light pass over the
// farmer table (the full home-stats query is too heavy to run on every list page open).
// "Registered farmers" = active farmers WITH a FRUITS ID - the same count as the home page and every
// other farmer count. Only the total is shown (no With / Without FRUITS ID / Other State cards).
// Cached for a few minutes so switching lists doesn't re-query.
const REGISTRATION_BASE = process.env.REACT_APP_API_BASE_URL_REGISTRATION || "/farmer-registration/v1/";

const CACHE_KEY = "fcs-farmer-counts-v2"; // v2: counts only farmers with a FRUITS ID
const CACHE_MS = 5 * 60 * 1000;
const readCache = () => {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    return c && Date.now() - c.at < CACHE_MS ? c.data : null;
  } catch {
    return null;
  }
};
const writeCache = (data) => {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* storage unavailable */ }
};

const fmt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? new Intl.NumberFormat("en-IN").format(n) : "—";
};

function FarmerCountSummary() {
  const [stats, setStats] = useState(readCache);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (stats) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000); // never leave the strip spinning
    fetch(`${REGISTRATION_BASE}dashboard/farmer-counts`, { signal: controller.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        if (!d || d.error) { setFailed(true); return; }
        writeCache(d);
        setStats(d);
      })
      .catch(() => setFailed(true))
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed) return null;
  const loading = !stats;

  return (
    <div className="fcs" aria-busy={loading}>
      <div className="fcs-total">
        <span className="fcs-total-ic" aria-hidden="true"><Icon name="users" /></span>
        <div>
          <span className="fcs-label">Total registered farmers</span>
          <strong className="fcs-total-num">{loading ? <span className="fcs-skel" /> : fmt(stats.farmers)}</strong>
        </div>
      </div>
    </div>
  );
}

export default FarmerCountSummary;
