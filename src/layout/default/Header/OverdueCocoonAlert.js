import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// SV-003: officer alert in the header - crops past their expected cocoon sale window with no sale and no reason.
// Shown only to users whose role has the Expected Cocoon Sale screen (Services_Expected_Cocoon_Sale) and only when
// there is something overdue. Cached for 5 minutes per browser session so page changes do not re-query.

const baseURLMaster = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLSeed = process.env.REACT_APP_API_BASE_URL_SEED_DFL;
const MAP_CODE = "Services_Expected_Cocoon_Sale";
const CACHE_KEY = "sv003OverdueCocoonAlert";
const CACHE_MS = 5 * 60 * 1000;

const styles = `
  .oca-pill { display:inline-flex; align-items:center; gap:8px; cursor:pointer; border:1px solid #f3c3cf;
              background:linear-gradient(135deg,#fff5f7 0%,#fde3e8 100%); color:#c43257; border-radius:999px;
              padding:4px 12px 4px 4px; font-weight:700; font-size:.82rem; white-space:nowrap;
              box-shadow:0 2px 8px rgba(196,50,87,.15); transition:transform .15s, box-shadow .15s; }
  .oca-pill:hover { transform:translateY(-1px); box-shadow:0 6px 14px rgba(196,50,87,.25); }
  .oca-dot { width:26px; height:26px; border-radius:50%; background:#c43257; color:#fff; display:inline-flex;
             align-items:center; justify-content:center; font-size:.78rem; font-weight:800; }
  @media (max-width:768px) { .oca-text { display:none; } .oca-pill { padding:4px; } }
`;

function readCache() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && c.roleId === localStorage.getItem("roleId") && Date.now() - c.at < CACHE_MS) return c;
  } catch {
    /* storage unavailable */
  }
  return null;
}

function writeCache(value) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...value, roleId: localStorage.getItem("roleId"), at: Date.now() }));
  } catch {
    /* storage unavailable */
  }
}

function OverdueCocoonAlert() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [state, setState] = useState(() => readCache() || { allowed: false, count: 0 });

  useEffect(() => {
    if (readCache()) return;
    const roleId = localStorage.getItem("roleId");
    if (!roleId || !baseURLSeed) return;
    let alive = true;
    api.post(baseURLMaster + "rp-role-association/get-by-role-id", { roleId })
      .then((res) => {
        const codes = (res.data?.content?.rpRoleAssociation || []).map((x) => x.mapCode);
        if (!codes.includes(MAP_CODE)) {
          const v = { allowed: false, count: 0 };
          writeCache(v);
          if (alive) setState(v);
          return null;
        }
        return api.get(baseURLSeed + "expected-cocoon-sale/alerts").then((r) => {
          const v = { allowed: true, count: r.data?.count || 0 };
          writeCache(v);
          if (alive) setState(v);
        });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!state.allowed || !state.count) return null;
  return (
    <li className="d-inline-flex me-3">
      <style>{styles}</style>
      <span
        className="oca-pill"
        role="button"
        tabIndex={0}
        title={t("Crops past their expected cocoon sale window with no sale and no reason recorded")}
        onClick={() => navigate("/seriui/expected-cocoon-sale?status=OVERDUE")}
        onKeyDown={(e) => { if (e.key === "Enter") navigate("/seriui/expected-cocoon-sale?status=OVERDUE"); }}
      >
        <span className="oca-dot">{state.count > 99 ? "99+" : state.count}</span>
        <Icon name="alert-circle" />
        <span className="oca-text">{t("Overdue cocoon sales")}</span>
      </span>
    </li>
  );
}

/** Clears the cached count (call after recording / removing a reason). */
export function refreshOverdueCocoonAlert() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export default OverdueCocoonAlert;
