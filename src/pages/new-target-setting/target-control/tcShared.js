// Shared bits for the Target Control / MGNREGA pages (TG-006 .. TG-009).
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import api from "../../../services/auth/api";

export const baseURLTargetSetting = process.env.REACT_APP_API_BASE_URL_TARGET_SETTING;
export const baseURLMasterData = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;

// Message from a target-setting error response (frozen target, validation, ...).
export const errorText = (err, fallback = "Something went wrong. Please try again.") => {
  const d = err && err.response && err.response.data;
  if (!d) return fallback;
  if (d.message) return d.message;
  if (d.validationErrors && Object.keys(d.validationErrors).length) {
    return Object.values(d.validationErrors).join("<br>");
  }
  const em = d.errorMessages && d.errorMessages[0];
  if (em && em.message && em.message[0] && em.message[0].message) return em.message[0].message;
  return fallback;
};

export const showError = (err, title = "Not saved") =>
  Swal.fire({ icon: "error", title, html: typeof err === "string" ? err : errorText(err) });

export const showSuccess = (title, text) => Swal.fire({ icon: "success", title, text });

export const formatDateTime = (v) => {
  if (!v) return "";
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const formatDate = (v) => {
  if (!v) return "";
  const s = String(v).substring(0, 10);
  const [y, m, d] = s.split("-");
  return d && m && y ? `${d}-${m}-${y}` : s;
};

export const useFinancialYears = () => {
  const [years, setYears] = useState([]);
  const [defaultYear, setDefaultYear] = useState("");
  useEffect(() => {
    api
      .get(baseURLMasterData + `financialYearMaster/get-all`)
      .then((r) => setYears(r.data.content.financialYearMaster || []))
      .catch(() => setYears([]));
    api
      .get(baseURLMasterData + `financialYearMaster/get-is-default`)
      .then((r) => setDefaultYear(r.data.content.financialYearMasterId || ""))
      .catch(() => setDefaultYear(""));
  }, []);
  return { years, defaultYear };
};

export const useDistricts = () => {
  const [districts, setDistricts] = useState([]);
  useEffect(() => {
    api
      .get(baseURLMasterData + `district/get-all`)
      .then((r) => setDistricts(r.data.content.district || []))
      .catch(() => setDistricts([]));
  }, []);
  return districts;
};

// Downloads a file endpoint (PDF / Excel) with the JWT, as the browser cannot add the header to a plain link.
export const downloadFile = (url, fileName) =>
  api.get(url, { responseType: "blob" }).then((r) => {
    const href = window.URL.createObjectURL(new Blob([r.data], { type: r.headers["content-type"] }));
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(href);
  });

export const tcStyles = `
  .sh-page-header { padding: 20px 24px; background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px; box-shadow: 0 6px 18px rgba(30,103,168,0.22); margin-bottom: 22px; }
  .sh-page-title { margin-bottom: 4px; color: #fff !important; font-weight: 700; }
  .sh-page-sub { color: rgba(255,255,255,0.85); font-size: 13px; }
  .sh-form-wrap { background: #eef2f8; border-radius: 14px; padding: 18px; }
  .sh-form-wrap .card { border: none; border-radius: 12px !important; box-shadow: 0 4px 14px rgba(30,103,168,0.1);
    overflow: hidden; margin-bottom: 18px; }
  .sh-form-wrap .card-header { border-bottom: none !important; }
  .sh-form-wrap .card-body { padding: 20px !important; }
  .sh-form-wrap .form-label { font-size: 13px; font-weight: 600; color: #4a5568; margin-bottom: 6px; }
  .sh-form-wrap .form-control, .sh-form-wrap .form-select { border-radius: 10px !important; border: 1.5px solid #d8e0ec !important;
    background-color: #fbfcfe !important; padding: 0.55rem 0.8rem !important; font-size: 13.5px; color: #2b3a55; }
  .sh-form-wrap .form-control:focus, .sh-form-wrap .form-select:focus { border-color: #2b7ac0 !important;
    box-shadow: 0 0 0 3px rgba(30,103,168,0.14) !important; outline: none; }
  .sh-section-header { display: flex; align-items: center; gap: 10px; font-weight: 700 !important; font-size: 1rem !important;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important; color: #fff !important; padding: 12px 20px !important; }
  .sh-cta-btn-solid { background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important; border: none !important;
    border-radius: 8px !important; font-weight: 600; }
  .tc-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; }
  .tc-badge-frozen { background: #fde8e8; color: #b42318; }
  .tc-badge-open { background: #e7f6ec; color: #1a7f37; }
  .tc-badge-window { background: #fff4e0; color: #9a5b00; }
  .tc-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .tc-table th, .tc-table td { border: 1px solid #dfe5ee; padding: 6px 8px; }
  .tc-table th { background: #f3f6fb; font-weight: 600; white-space: nowrap; }
  .tc-table td.num, .tc-table th.num { text-align: right; }
  .tc-scroll { overflow-x: auto; }
  .tc-json { font-family: monospace; font-size: 11.5px; white-space: pre-wrap; word-break: break-all; max-width: 360px; }
`;
