import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// SV-005: in-app notification - "N new tasks" in the header for the logged-in officer when inspections / tasks have
// been assigned to them and not yet acknowledged. No permission needed (they are the officer's own tasks). Cached for
// 2 minutes per browser session so page changes do not re-query.

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const CACHE_KEY = "sv005MyTasksAlert";
const CACHE_MS = 2 * 60 * 1000;
const REFRESH_EVENT = "sv005-my-tasks-refresh";

const styles = `
  .mta-pill { display:inline-flex; align-items:center; gap:8px; cursor:pointer; border:1px solid #c7ddf3;
              background:linear-gradient(135deg,#f3f8fe 0%,#e2eefb 100%); color:#1e67a8; border-radius:999px;
              padding:4px 12px 4px 4px; font-weight:700; font-size:.82rem; white-space:nowrap;
              box-shadow:0 2px 8px rgba(30,103,168,.15); transition:transform .15s, box-shadow .15s; }
  .mta-pill:hover { transform:translateY(-1px); box-shadow:0 6px 14px rgba(30,103,168,.25); }
  .mta-dot { width:26px; height:26px; border-radius:50%; background:#1e67a8; color:#fff; display:inline-flex;
             align-items:center; justify-content:center; font-size:.78rem; font-weight:800; }
  @media (max-width:768px) { .mta-text { display:none; } .mta-pill { padding:4px; } }
`;

function readCache() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && c.user === localStorage.getItem("userMasterId") && Date.now() - c.at < CACHE_MS) return c;
  } catch {
    /* storage unavailable */
  }
  return null;
}

function MyTasksAlert() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [count, setCount] = useState(() => readCache()?.count || 0);

  useEffect(() => {
    let alive = true;
    const load = () => {
      const c = readCache();
      if (c) { setCount(c.count || 0); return; }
      api.get(baseURL + "field-task/my/counts")
        .then((r) => {
          const n = Number(r.data?.content?.newTasks || 0);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ count: n, user: localStorage.getItem("userMasterId"), at: Date.now() }));
          } catch {
            /* storage unavailable */
          }
          if (alive) setCount(n);
        })
        .catch(() => {});
    };
    load();
    // Re-check while the officer stays on one page (new assignments arrive without a reload) and right after they act on a task.
    const timer = setInterval(load, CACHE_MS);
    window.addEventListener(REFRESH_EVENT, load);
    return () => { alive = false; clearInterval(timer); window.removeEventListener(REFRESH_EVENT, load); };
  }, []);

  if (!count) return null;
  const go = () => navigate("/seriui/field-tasks?tab=my");
  return (
    <li className="d-inline-flex me-3">
      <style>{styles}</style>
      <span className="mta-pill" role="button" tabIndex={0} title={t("Tasks assigned to you that are not yet acknowledged")}
        onClick={go} onKeyDown={(e) => { if (e.key === "Enter") go(); }}>
        <span className="mta-dot">{count > 99 ? "99+" : count}</span>
        <Icon name="clipboard" />
        <span className="mta-text">{t("New tasks")}</span>
      </span>
    </li>
  );
}

/** Clears the cached count and makes the header re-fetch it now (call after acting on a task). */
export function refreshMyTasksAlert() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export default MyTasksAlert;
