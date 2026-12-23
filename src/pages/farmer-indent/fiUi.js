// Shared look & feel for the Farmer Indent screens.
import { useMemo, useState } from "react";
import { Card, Form, Spinner, Button } from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import DataTable from "../../components/AppDataTable";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import { useFiStore, useFiState, cropRecords, fiActions } from "./fiData";

export const FI_BASE = "/seriui/farmer-indent";

// Steps that already exist in our software open the existing screen
// (farmer passed as router state; the screen pre-fills FRUITS ID and searches).
export const EXISTING = {
  assignDfls: "/seriui/Sale-Disposal-of-DFLs-eggs",
  assignedDflsList: "/seriui/Sale-Disposal-of-DFLs-eggs-list",
  cropInspection: "/seriui/crop-inspection-add",
  cropInspectionEdit: "/seriui/crop-inspection-edit",
  fitness: "/seriui/fitness-certificate-add",
  fitnessEdit: "/seriui/fitness-certificate-edit",
  harvest: "/seriui/crop-details-seed-market",
  farmerRegistration: "/seriui/stake-holder-registration",
};
export function useOpenExisting() {
  const navigate = useNavigate();
  return (key, farmer, extra = {}) => navigate(EXISTING[key], { state: { fruitsId: farmer?.fruitsId, from: "farmer-indent", ...extra } });
}

export const FI_CSS = `
  .fi-page { --fi-primary:#1e67a8; --fi-primary-dark:#0d4f8a; --fi-soft:#eef5fc; --fi-border:#dbe6f3; --fi-text:#1f2d3d; --fi-muted:#6b7a8c; }
  .fi-header { padding:18px 22px; border-radius:16px; color:#fff; margin-bottom:14px;
    background: radial-gradient(circle at 90% -40%, rgba(255,255,255,.22) 0, transparent 45%), linear-gradient(100deg,#0d4f8a 0%,#1e67a8 55%,#3b8dd6 100%);
    box-shadow:0 10px 24px rgba(30,103,168,.25); display:flex; gap:16px; align-items:center; justify-content:space-between; flex-wrap:wrap; }
  .fi-header h2 { color:#fff !important; margin:0; font-weight:700; font-size:1.45rem; letter-spacing:.2px; }
  .fi-header p { margin:4px 0 0; color:rgba(255,255,255,.85); font-size:.875rem; }
  .fi-header .fi-chip-light { background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.3); color:#fff; border-radius:999px; padding:4px 12px; font-size:.78rem; font-weight:600; display:inline-flex; align-items:center; gap:6px; }
  .fi-btn-white { background:#fff !important; color:var(--fi-primary) !important; border:none !important; font-weight:700; border-radius:10px !important; box-shadow:0 4px 12px rgba(12,40,68,.22); }
  .fi-btn-white:hover { background:#eef6ff !important; transform:translateY(-1px); }
  .fi-btn { border-radius:10px !important; font-weight:600 !important; display:inline-flex !important; align-items:center; gap:6px; white-space:nowrap; }
  .fi-btn-primary { background:linear-gradient(90deg,#1e67a8,#2b7ac0) !important; border:none !important; color:#fff !important; }
  .fi-btn-primary:hover { filter:brightness(1.07); }
  .fi-btn-soft { background:var(--fi-soft) !important; color:var(--fi-primary) !important; border:1px solid var(--fi-border) !important; }
  .fi-btn-soft:hover { background:#e2eefa !important; }
  .fi-btn-danger-soft { background:#fff1f3 !important; color:#c43257 !important; border:1px solid #f7c6d2 !important; }
  .fi-btn-sm { padding:4px 10px !important; font-size:.78rem !important; }

  .fi-stepper { display:flex; gap:6px; overflow-x:auto; padding:6px; margin-bottom:16px; background:#fff; border-radius:14px; border:1px solid var(--fi-border); scrollbar-width:thin; }
  .fi-step { flex:1 0 auto; display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:10px; color:var(--fi-muted); text-decoration:none !important; font-size:.8rem; font-weight:600; white-space:nowrap; transition:background .15s; }
  .fi-step:hover { background:var(--fi-soft); color:var(--fi-primary); }
  .fi-step .fi-step-no { width:24px; height:24px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; background:#edf1f6; font-size:.72rem; }
  .fi-step .fi-step-count { background:#edf1f6; border-radius:999px; padding:1px 8px; font-size:.7rem; }
  .fi-step.active { background:linear-gradient(90deg,#1e67a8,#2b7ac0); color:#fff; box-shadow:0 4px 12px rgba(30,103,168,.3); }
  .fi-step.active .fi-step-no, .fi-step.active .fi-step-count { background:rgba(255,255,255,.22); color:#fff; }
  .fi-step-arrow { color:#c3cfdd; align-self:center; font-size:.9rem; }

  .fi-card { border:none !important; border-radius:16px !important; box-shadow:0 2px 14px rgba(16,42,70,.07) !important; overflow:hidden; margin-bottom:16px; }
  .fi-card .card-header { background:#fff; border-bottom:1px solid #edf1f6; padding:14px 20px; font-weight:700; color:var(--fi-text); display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
  .fi-card .card-body { padding:18px 20px; }

  .fi-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:14px; margin-bottom:16px; }
  .fi-stat { background:#fff; border-radius:16px; padding:16px 18px; box-shadow:0 2px 14px rgba(16,42,70,.07); display:flex; gap:14px; align-items:center; border:1px solid transparent; transition:transform .15s, border-color .15s, box-shadow .15s; text-align:left; width:100%; }
  button.fi-stat { cursor:pointer; }
  button.fi-stat:hover { transform:translateY(-2px); border-color:var(--fi-border); box-shadow:0 8px 20px rgba(16,42,70,.1); }
  button.fi-stat.selected { border-color:var(--fi-primary); box-shadow:0 0 0 3px rgba(30,103,168,.15); }
  .fi-stat-icon { width:46px; height:46px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-size:1.3rem; flex-shrink:0; }
  .fi-stat-label { color:var(--fi-muted); font-size:.78rem; font-weight:600; text-transform:uppercase; letter-spacing:.3px; }
  .fi-stat-value { color:var(--fi-text); font-size:1.5rem; font-weight:800; line-height:1.2; }
  .fi-stat-sub { color:var(--fi-muted); font-size:.75rem; }

  .fi-pill { display:inline-flex; align-items:center; gap:5px; border-radius:999px; padding:3px 10px; font-size:.74rem; font-weight:700; white-space:nowrap; }
  .fi-pill::before { content:""; width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.8; }
  .fi-tabs { display:flex; gap:6px; flex-wrap:wrap; }
  .fi-tab { border:1px solid var(--fi-border); background:#fff; color:var(--fi-muted); border-radius:999px; padding:6px 14px; font-size:.8rem; font-weight:700; display:inline-flex; align-items:center; gap:6px; cursor:pointer; transition:all .15s; }
  .fi-tab:hover { color:var(--fi-primary); border-color:#b7cde6; }
  .fi-tab.active { background:var(--fi-primary); border-color:var(--fi-primary); color:#fff; }
  .fi-tab .fi-tab-count { background:rgba(0,0,0,.06); border-radius:999px; padding:0 7px; font-size:.7rem; }
  .fi-tab.active .fi-tab-count { background:rgba(255,255,255,.25); }

  .fi-filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; align-items:end; }
  .fi-label { font-weight:600; color:#4a5568; font-size:.8rem; margin-bottom:4px; }
  .fi-page .form-control, .fi-page .form-select, .fi-modal .form-control, .fi-modal .form-select { border-radius:10px; border-color:#d0dff0; font-size:.875rem; }
  .fi-page .form-control:focus, .fi-page .form-select:focus, .fi-modal .form-control:focus, .fi-modal .form-select:focus { border-color:#6aa3d8; box-shadow:0 0 0 3px rgba(30,103,168,.12); }
  .fi-search { position:relative; }
  .fi-search .icon { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#8a9bb0; }
  .fi-search .form-control { padding-left:34px; }
  .fi-readonly { background:#f3f7fc !important; color:#4a5568 !important; }

  .fi-farmer-cell { display:flex; align-items:center; gap:10px; padding:6px 0; }
  .fi-avatar { width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:.8rem; color:#fff; flex-shrink:0; }
  .fi-farmer-name { font-weight:700; color:var(--fi-text); line-height:1.2; }
  .fi-farmer-sub { color:var(--fi-muted); font-size:.74rem; }
  .fi-mono { font-family:SFMono-Regular,Consolas,monospace; font-size:.78rem; color:#46566a; }

  .fi-progress { height:8px; background:#edf1f6; border-radius:999px; overflow:hidden; min-width:110px; }
  .fi-progress > span { display:block; height:100%; border-radius:999px; }

  .fi-empty { text-align:center; padding:36px 10px; color:var(--fi-muted); }
  .fi-empty .icon { font-size:2.2rem; color:#b7c6d8; display:block; margin-bottom:8px; }

  .fi-modal .modal-content { border:none; border-radius:18px; overflow:hidden; box-shadow:0 20px 50px rgba(10,30,60,.25); padding:0 !important; }
  .fi-modal .modal-header { border-radius:0 !important; margin:0 !important; }
  .fi-modal .modal-header { background:linear-gradient(100deg,#0d4f8a,#1e67a8 60%,#3b8dd6); color:#fff; border:none; padding:16px 22px; }
  .fi-modal .modal-title { color:#fff; font-weight:700; font-size:1.1rem; }
  .fi-modal .modal-header .btn-close { filter:invert(1) grayscale(1) brightness(2); opacity:.9; }
  .fi-modal .modal-body { padding:20px 22px; background:#fbfdff; }
  .fi-modal .modal-footer { border-top:1px solid #edf1f6; padding:12px 22px; }
  .fi-section-title { font-size:.78rem; font-weight:800; text-transform:uppercase; letter-spacing:.5px; color:var(--fi-primary); margin:6px 0 10px; display:flex; align-items:center; gap:8px; }
  .fi-section-title::after { content:""; flex:1; height:1px; background:var(--fi-border); }
  .fi-infobox { background:var(--fi-soft); border:1px solid var(--fi-border); border-radius:12px; padding:12px 14px; display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:10px; margin-bottom:14px; }
  .fi-infobox div small { display:block; color:var(--fi-muted); font-size:.7rem; font-weight:600; text-transform:uppercase; }
  .fi-infobox div b { color:var(--fi-text); font-size:.86rem; }
  .fi-calc { background:#f0fdf4; border:1px dashed #86efac; border-radius:12px; padding:10px 14px; display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px; }
  .fi-calc small { display:block; color:#15803d; font-size:.7rem; font-weight:700; text-transform:uppercase; }
  .fi-calc b { color:#14532d; }

  .fi-timeline { position:relative; padding-left:26px; }
  .fi-timeline::before { content:""; position:absolute; left:9px; top:4px; bottom:4px; width:2px; background:#e3ebf5; }
  .fi-tl-item { position:relative; margin-bottom:16px; }
  .fi-tl-dot { position:absolute; left:-26px; top:2px; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:.7rem; box-shadow:0 0 0 3px #fff; }
  .fi-tl-title { font-weight:700; color:var(--fi-text); font-size:.9rem; }
  .fi-tl-sub { color:var(--fi-muted); font-size:.78rem; }

  .fi-swal { border-radius:16px !important; }
  .fi-swal-confirm { background:linear-gradient(90deg,#1e67a8,#2b7ac0) !important; border-radius:10px !important; font-weight:600 !important; }
  .fi-swal-danger { background:linear-gradient(90deg,#c43257,#e3496a) !important; border-radius:10px !important; font-weight:600 !important; }
  .fi-swal-cancel { background:#fff !important; color:#4a5568 !important; border:1px solid #d0dff0 !important; border-radius:10px !important; font-weight:600 !important; }
  .fi-swal .swal2-select, .fi-swal .swal2-textarea { border-radius:10px; font-size:.9rem; border-color:#d0dff0; }

  .fi-toolbar { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px; }
  .fi-entries { display:flex; align-items:center; gap:8px; color:var(--fi-muted); font-size:.82rem; font-weight:600; }
  .fi-entries .form-select { width:auto; padding-top:4px; padding-bottom:4px; }
  .fi-tools { display:inline-flex; border:1px solid var(--fi-border); border-radius:10px; overflow:hidden; background:#fff; }
  .fi-tools button { border:none; background:#fff; color:var(--fi-primary); font-weight:700; font-size:.78rem; padding:6px 12px; display:inline-flex; align-items:center; gap:5px; transition:background .15s; }
  .fi-tools button + button { border-left:1px solid var(--fi-border); }
  .fi-tools button:hover { background:var(--fi-soft); }
  .fi-sno { color:var(--fi-muted); font-weight:700; }
  .fi-assign-btn { background:linear-gradient(90deg,#f59e0b,#f97316) !important; border:none !important; color:#fff !important; font-weight:700 !important; border-radius:10px !important; box-shadow:0 3px 10px rgba(249,115,22,.25); }
  .fi-assign-btn:hover { filter:brightness(1.05); }
  .fi-days { font-weight:800; }
  .fi-tile { position:relative; background:#fff; border-radius:16px; padding:16px 18px; box-shadow:0 2px 14px rgba(16,42,70,.07); border:1px solid #e3ebf5; display:flex; justify-content:space-between; align-items:center; gap:12px; text-align:left; width:100%; transition:transform .15s, box-shadow .15s, border-color .15s; overflow:hidden; }
  .fi-tile::before { content:""; position:absolute; left:0; top:0; bottom:0; width:4px; background:var(--tile, #1e67a8); }
  button.fi-tile:hover { transform:translateY(-2px); box-shadow:0 10px 22px rgba(16,42,70,.12); border-color:#cfdcec; }
  .fi-tile-label { color:var(--fi-muted); font-size:.8rem; font-weight:700; line-height:1.3; }
  .fi-tile-value { color:var(--fi-text); font-size:1.55rem; font-weight:800; line-height:1.2; margin-top:4px; }
  .fi-tile-sub { color:var(--fi-muted); font-size:.74rem; margin-top:2px; }
  .fi-tile-icon { width:48px; height:48px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-size:1.35rem; flex-shrink:0; color:#fff; background:var(--tile, #1e67a8); box-shadow:0 6px 14px rgba(16,42,70,.15); }
  .fi-tiles { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:14px; margin-bottom:16px; }
  .fi-group-title { font-size:.8rem; font-weight:800; text-transform:uppercase; letter-spacing:.5px; color:var(--fi-muted); margin:6px 2px 10px; display:flex; align-items:center; gap:8px; }
  .fi-group-title::after { content:""; flex:1; height:1px; background:var(--fi-border); }

  .fi-demo-note { font-size:.75rem; color:#8a6d1d; background:#fff8e1; border:1px solid #f5dc8f; border-radius:10px; padding:6px 12px; display:inline-flex; gap:6px; align-items:center; }

  @media (max-width: 575px) {
    .fi-header { padding:14px 16px; }
    .fi-header h2 { font-size:1.2rem; }
    .fi-stat-value { font-size:1.25rem; }
  }
`;

// ─── Flow stepper ─────────────────────────────────────────────────────────
export const FLOW = [
  { path: "dashboard", label: "Dashboard", icon: "dashboard" },
  { path: "farmer-list", label: "Farmers", icon: "users" },
  { path: "indents", label: "Indents", icon: "file-docs" },
  { path: "assigned-dfls", label: "Assigned DFLs", icon: "package" },
  { path: "stage-wise-crop", label: "Stage-wise Crop", icon: "layers" },
  { path: "crop-inspection", label: "Crop Inspection", icon: "clipboard" },
  { path: "fitness-certificate", label: "Fitness Certificate", icon: "shield-check" },
  { path: "crop-failure", label: "Crop Failure", icon: "alert-circle" },
  { path: "harvest", label: "Harvest", icon: "coins" },
  { path: "cancelled", label: "Cancelled", icon: "cross-circle" },
];

function FlowStepper() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const s = useFiStore();
  const all = cropRecords(s);
  const recs = all.filter((r) => !r.discarded);
  const open = recs.filter((r) => !r.harvest && !r.failed && !r.closed);
  const counts = {
    "farmer-list": s.farmers.length,
    indents: s.indents.filter((i) => !i.cancelled && i.status !== "assigned").length,
    "assigned-dfls": open.length,
    "stage-wise-crop": open.length,
    "crop-inspection": open.filter((r) => !r.lastInspection && r.day >= 0).length,
    "fitness-certificate": open.filter((r) => !r.fc && ["moult4", "spinning", "market"].includes(r.stage.key)).length,
    "crop-failure": recs.filter((r) => r.failed && !r.harvest).length,
    harvest: open.filter((r) => r.fc?.fit).length,
    cancelled: s.indents.filter((i) => i.cancelled).length + all.filter((r) => r.discarded).length,
  };
  return (
    <nav className="fi-stepper" aria-label={t("Farmer Indent steps")}>
      {FLOW.map((st, i) => (
        <span key={st.path} className="d-contents" style={{ display: "contents" }}>
          {i > 0 && <span className="fi-step-arrow">›</span>}
          <Link to={`${FI_BASE}/${st.path}`} className={`fi-step ${pathname.endsWith(st.path) ? "active" : ""}`}>
            <span className="fi-step-no">{i + 1}</span>
            <span>{t(st.label)}</span>
            {counts[st.path] !== undefined && <span className="fi-step-count" title={t("Pending")}>{counts[st.path]}</span>}
          </Link>
        </span>
      ))}
    </nav>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────
export function FiPage({ title, subtitle, actions, children }) {
  const { t } = useTranslation();
  const s = useFiStore();
  return (
    <Layout title={title}>
      <style>{FI_CSS}</style>
      <div className="fi-page">
        <Block.Head>
          <div className="fi-header">
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                <span className="fi-chip-light"><Icon name="building" /> {t("Grainage")}: {s.grainage?.name || "–"}</span>
                <span className="fi-chip-light"><Icon name="calendar" /> {new Date().toLocaleDateString("en-GB")}</span>
              </div>
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
            <div className="d-flex gap-2 flex-wrap">{s.status === "ready" && actions}</div>
          </div>
        </Block.Head>
        {s.status === "ready" && <FlowStepper />}
        {s.status === "ready" ? children : s.status === "error" ? (
          <Card className="fi-card"><Card.Body className="text-center py-5">
            <Icon name="alert-circle" className="text-danger" style={{ fontSize: "2rem" }} />
            <div className="fw-bold mt-2">{s.error}</div>
            <div className="text-muted small mb-3">{t("Farmer Indent screens are for grainage users.")}</div>
            <Button className="fi-btn fi-btn-soft" onClick={() => fiActions.reload()}><Icon name="reload" /> {t("Try again")}</Button>
          </Card.Body></Card>
        ) : (
          <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />{t("Loading farmer indent data…")}</div>
        )}
      </div>
    </Layout>
  );
}

export function FiCard({ title, right, children, bodyClass = "" }) {
  return (
    <Card className="fi-card">
      {(title || right) && <Card.Header><span>{title}</span>{right}</Card.Header>}
      <Card.Body className={bodyClass}>{children}</Card.Body>
    </Card>
  );
}

export function StatCard({ icon, label, value, sub, color = "#1e67a8", onClick, selected }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} className={`fi-stat ${selected ? "selected" : ""}`} onClick={onClick}>
      <span className="fi-stat-icon" style={{ background: `${color}1a`, color }}><Icon name={icon} /></span>
      <span>
        <span className="fi-stat-label d-block">{label}</span>
        <span className="fi-stat-value d-block">{value}</span>
        {sub && <span className="fi-stat-sub d-block">{sub}</span>}
      </span>
    </Tag>
  );
}

const PILL_COLORS = {
  green: ["#e7f8ee", "#15803d"], blue: ["#e8f1fb", "#1e67a8"], amber: ["#fff5e0", "#b45309"],
  red: ["#fdecef", "#c43257"], grey: ["#eef1f5", "#556477"], violet: ["#f1ecfe", "#6d28d9"], teal: ["#e3f7f5", "#0f766e"],
};
export function Pill({ color = "grey", children, style }) {
  const [bg, fg] = PILL_COLORS[color] || PILL_COLORS.grey;
  return <span className="fi-pill" style={{ background: bg, color: fg, ...style }}>{children}</span>;
}
export const INDENT_STATUS_COLOR = { captured: "grey", assessment: "violet", production: "amber", ready: "teal", assigned: "green" };
// crop_status master values (Crop Inspection) + older labels
export const CROP_STATUS_COLOR = { "Diseased Free": "green", Diseased: "red", Good: "green", Average: "amber", Poor: "red", Failed: "red" };

export function StagePill({ stage }) {
  return <span className="fi-pill" style={{ background: `${stage.color}1f`, color: stage.color }}>{stage.label}</span>;
}

const AVATAR_COLORS = ["#1e67a8", "#0f766e", "#6d28d9", "#b45309", "#c43257", "#15803d", "#0369a1"];
export function FarmerCell({ farmer, sub }) {
  if (!farmer) return "–";
  const initials = farmer.name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const hash = [...String(farmer.id)].reduce((n, c) => n + c.charCodeAt(0), 0);
  return (
    <div className="fi-farmer-cell">
      <span className="fi-avatar" style={{ background: AVATAR_COLORS[hash % AVATAR_COLORS.length] }}>{initials}</span>
      <div>
        <div className="fi-farmer-name">{farmer.name}</div>
        <div className="fi-farmer-sub">{sub || [farmer.farmerNumber, farmer.mobile].filter(Boolean).join(" · ") || farmer.fruitsId}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon = "inbox", text }) {
  return <div className="fi-empty"><Icon name={icon} /> {text}</div>;
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="fi-search">
      <Icon name="search" />
      <Form.Control value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

// react-data-table-component styles
export const tableStyles = {
  table: { style: { minWidth: "100%" } },
  headRow: { style: { background: "#f3f7fc", borderBottom: "1px solid #dbe6f3", minHeight: "44px" } },
  headCells: { style: { color: "#44566c", fontSize: "0.74rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.3px" } },
  rows: { style: { fontSize: "0.84rem", color: "#1f2d3d", minHeight: "58px" }, highlightOnHoverStyle: { background: "#f5f9fe", outline: "none" } },
  pagination: { style: { borderTop: "1px solid #edf1f6" } },
};

// ─── Themed SweetAlert (same look as modals) ─────────────────────────────
export const fiSwal = Swal.mixin({
  customClass: { popup: "fi-swal", confirmButton: "fi-swal-confirm", cancelButton: "fi-swal-cancel", denyButton: "fi-swal-danger" },
  buttonsStyling: true,
});
export const fiToast = (title, icon = "success") =>
  Swal.fire({ toast: true, position: "top-end", timer: 2200, showConfirmButton: false, icon, title, customClass: { popup: "fi-swal" } });

// Report Excel in the department's format: title row over all columns, one
// header row, one row per record. cols = [{ label, width (Excel chars), value(row), num }].
// UTF-8 HTML workbook keeps Kannada readable; text cells are forced to text so
// FID / mobile numbers are not turned into 9.9E+09.
const xlEsc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Report export labels follow the department format ("S No.", "Farmer Id", "Dfls")
// while the screen's translation keys say "S.No", "Farmer ID", "DFLs": try each
// spelling so Excel / PDF headings switch to Kannada exactly like the screen.
export function trLabel(t, label) {
  const keys = [label.replace("S No.", "S.No").replace(/\bId\b/, "ID").replace(/Dfls/g, "DFLs"), label, label.replace(/Dfls/g, "DFLS")];
  for (const k of keys) {
    const v = t(k);
    if (v && v !== k) return v;
  }
  return label;
}

// Export columns in the current language; tr: true also translates the cell value.
export const translateCols = (t, cols) =>
  cols.map((c) => ({ ...c, label: trLabel(t, c.label), value: c.tr ? (r) => { const v = c.value(r); return v ? t(v) : v; } : c.value }));

export function exportReportExcel(title, sheetName, cols, rows) {
  const px = (w) => Math.round(w * 7 + 5);
  const colTags = cols.map((c) => `<col width="${px(c.width)}" style="width:${px(c.width)}px">`).join("");
  const titleRow = `<tr><td colspan="${cols.length}" class="title">${xlEsc(title)}</td></tr>`;
  const head = `<tr>${cols.map((c) => `<th>${xlEsc(c.label)}</th>`).join("")}</tr>`;
  const body = rows.map((r) => `<tr>${cols.map((c) => {
    const v = c.value(r);
    return c.num && v !== null && v !== undefined && v !== "" ? `<td class="n">${xlEsc(v)}</td>` : `<td class="t">${xlEsc(v)}</td>`;
  }).join("")}</tr>`).join("");
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8">
    <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>${xlEsc(sheetName)}</x:Name>
    <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
    <style>
      table{border-collapse:collapse;font-family:Calibri,"Noto Sans Kannada",sans-serif;font-size:11pt}
      td,th{border:.5pt solid #bfbfbf;padding:2px 4px;vertical-align:bottom}
      .title{font-weight:bold;text-align:center;font-size:11pt;border:none}
      th{font-weight:bold;background:#d9d9d9;text-align:left}
      .t{mso-number-format:"\\@";text-align:left} .n{mso-number-format:General;text-align:right}
    </style></head>
    <body><table>${colTags}${titleRow}${head}${body}</table></body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + html], { type: "application/vnd.ms-excel;charset=utf-8" }));
  a.download = `${String(title).replace(/[\\/:*?"<>|]+/g, " ").trim() || "report"}.xls`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  fiToast(`${rows.length} rows exported`);
}

// Ask for a reason (select + remarks) – used for cancel / discard
export async function askReason(title, reasons, confirmText) {
  const opts = reasons.map((r) => `<option value="${r}">${r}</option>`).join("");
  const res = await fiSwal.fire({
    title,
    html: `<select id="fi-r" class="swal2-select" style="width:85%;display:flex;margin:10px auto"><option value="">-- Select reason --</option>${opts}</select>
           <textarea id="fi-m" class="swal2-textarea" placeholder="Remarks (optional)" style="width:85%;margin:8px auto;display:flex"></textarea>`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: confirmText,
    customClass: { popup: "fi-swal", confirmButton: "fi-swal-danger", cancelButton: "fi-swal-cancel" },
    focusConfirm: false,
    preConfirm: () => {
      const reason = document.getElementById("fi-r").value;
      if (!reason) { Swal.showValidationMessage("Please select a reason"); return false; }
      return { reason, remarks: document.getElementById("fi-m").value };
    },
  });
  return res.isConfirmed ? res.value : null;
}

// ─── Export / print what the table shows ─────────────────────────────────
// columns: [{ label, value: (row) => text }]. Kannada names stay readable:
// Excel gets a UTF-8 HTML table, PDF / Print use the browser's print view.
const cellText = (c, r) => String(c.value(r) ?? "");
const escHtml = (v) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function htmlTable(columns, rows) {
  const head = `<tr><th>S.No</th>${columns.map((c) => `<th>${escHtml(c.label)}</th>`).join("")}</tr>`;
  const body = rows.map((r, i) => `<tr><td>${i + 1}</td>${columns.map((c) => `<td>${escHtml(cellText(c, r))}</td>`).join("")}</tr>`).join("");
  return `<table>${head}${body}</table>`;
}

function download(filename, type, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function exportCsv(filename, columns, rows) {
  const esc = (v) => `"${v.replace(/"/g, '""')}"`;
  const lines = [columns.map((c) => esc(c.label)).join(","), ...rows.map((r) => columns.map((c) => esc(cellText(c, r))).join(","))];
  download(filename, "text/csv;charset=utf-8", "\ufeff" + lines.join("\n"));
}

export function exportExcel(filename, title, columns, rows) {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8">
    <style>th{background:#1e67a8;color:#fff;font-weight:bold}td,th{border:1px solid #c9d6e6;padding:4px 6px;mso-number-format:"\\@"}</style></head>
    <body><h3>${escHtml(title)}</h3>${htmlTable(columns, rows)}</body></html>`;
  download(filename.replace(/\.\w+$/, "") + ".xls", "application/vnd.ms-excel;charset=utf-8", "\ufeff" + html);
}

export async function copyRows(columns, rows) {
  const lines = [["S.No", ...columns.map((c) => c.label)].join("\t"), ...rows.map((r, i) => [i + 1, ...columns.map((c) => cellText(c, r).replace(/\s+/g, " "))].join("\t"))];
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    fiToast(`${rows.length} rows copied`);
  } catch (e) {
    fiToast("Could not copy – please allow clipboard access", "error");
  }
}

// asPdf only changes the hint: the browser's print dialog saves the PDF
export function printRows(title, subtitle, columns, rows, asPdf) {
  const w = window.open("", "_blank");
  if (!w) { fiToast("Allow pop-ups to print", "error"); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title>
    <style>
      body{font-family:"Segoe UI",Roboto,"Noto Sans Kannada",Arial,sans-serif;color:#1f2d3d;margin:18px}
      h2{margin:0;color:#0d4f8a;font-size:18px;text-align:center} p{margin:2px 0 12px;color:#6b7a8c;font-size:12px;text-align:center}
      .hint{background:#eef5fc;border:1px solid #dbe6f3;border-radius:8px;padding:6px 10px;font-size:12px;color:#1e67a8;margin-bottom:10px}
      table{border-collapse:collapse;width:100%;font-size:11px} th{background:#1e67a8;color:#fff;text-align:left}
      th,td{border:1px solid #c9d6e6;padding:5px 6px;vertical-align:top} tr:nth-child(even) td{background:#f5f9fe}
      @page{size:landscape;margin:10mm} @media print{.hint{display:none}}
    </style></head><body>
    ${asPdf ? '<div class="hint">In the print window choose <b>Save as PDF</b> as the destination.</div>' : ""}
    <h2>${escHtml(title)}</h2><p>${escHtml(subtitle)}</p>${htmlTable(columns, rows)}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

// ─── Table with "Show N entries" + Copy / Excel / PDF / Print ─────────────
const PER_PAGE_KEY = "fiPerPage";
const readPerPage = () => {
  try { return Number(localStorage.getItem(PER_PAGE_KEY)) || 25; } catch (e) { return 25; }
};

export const snoColumn = (t) => ({ name: t("S.No"), width: "88px", selector: (r) => r.__sno, sortable: true, cell: (r) => <span className="fi-sno">{r.__sno}</span> });

// onExcel(rows): replaces the default Excel export (report with its own layout)
// toolbarRight: extra content at the right of the toolbar (e.g. a search box)
// showCopy: false hides the Copy button
// onPdf(rows, subtitle): downloads a server-made PDF instead of opening the print view
export function FiTable({ columns, data, exportCols, fileName, title, subtitle = "", empty, emptyIcon = "inbox", conditionalRowStyles, onExcel, onPdf, toolbarRight, showCopy = true }) {
  const { t } = useTranslation();
  const s = useFiState();
  const [perPage, setPerPage] = useState(readPerPage);
  const [pdfBusy, setPdfBusy] = useState(false);
  const rows = useMemo(() => data.map((r, i) => ({ ...r, __sno: i + 1 })), [data]);
  const sub = subtitle || `${s.grainage?.name || ""} · ${new Date().toLocaleDateString("en-GB")}`;
  const makePdf = async () => {
    if (!onPdf) { printRows(title, sub, exportCols, rows, true); return; }
    setPdfBusy(true);
    try { await onPdf(rows, sub); } finally { setPdfBusy(false); }
  };
  const changePerPage = (n) => {
    setPerPage(n);
    try { localStorage.setItem(PER_PAGE_KEY, String(n)); } catch (e) { /* private mode */ }
  };
  return (
    <>
      <div className="fi-toolbar">
        <label className="fi-entries">
          {t("Show")}
          <Form.Select size="sm" value={perPage} onChange={(e) => changePerPage(Number(e.target.value))}>
            {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
          </Form.Select>
          {t("entries")} <span className="fw-normal">· {rows.length} {t("total")}</span>
        </label>
        {exportCols && (
          <div className="fi-tools" role="group" aria-label={t("Export")}>
            {showCopy && <button type="button" onClick={() => copyRows(exportCols, rows)}><Icon name="copy" /> {t("Copy")}</button>}
            <button type="button" onClick={() => (onExcel ? onExcel(rows) : exportExcel(fileName, title, exportCols, rows))}><Icon name="file-xls" /> {t("Excel")}</button>
            <button type="button" onClick={makePdf} disabled={pdfBusy}>{pdfBusy ? <Spinner animation="border" size="sm" /> : <Icon name="file-pdf" />} {t("PDF")}</button>
            <button type="button" onClick={() => printRows(title, sub, exportCols, rows, false)}><Icon name="printer" /> {t("Print")}</button>
          </div>
        )}
        {toolbarRight}
      </div>
      <DataTable key={perPage} columns={[snoColumn(t), ...columns]} data={rows} customStyles={tableStyles} conditionalRowStyles={conditionalRowStyles}
        pagination paginationPerPage={perPage} paginationRowsPerPageOptions={[10, 25, 50, 100]} onChangeRowsPerPage={changePerPage}
        highlightOnHover responsive noDataComponent={<EmptyState icon={emptyIcon} text={empty || t("Nothing here")} />} />
    </>
  );
}

// ─── Dashboard tile (like the reference portal, in our colours) ──────────
export function Tile({ label, value, sub, icon = "arrow-right", color = "#1e67a8", onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} className="fi-tile" style={{ "--tile": color }} onClick={onClick}>
      <span>
        <span className="fi-tile-label d-block">{label}</span>
        <span className="fi-tile-value d-block">{value}</span>
        {sub && <span className="fi-tile-sub d-block">{sub}</span>}
      </span>
      <span className="fi-tile-icon"><Icon name={icon} /></span>
    </Tag>
  );
}

// Columns every list shares (farmer identity and location)
export const farmerInfoColumns = (t, get, onOpen) => [
  { name: t("Farmer ID"), minWidth: "150px", selector: (x) => get(x).farmerNumber, sortable: true, cell: (x) => <span className="fi-mono">{get(x).farmerNumber || "–"}</span> },
  { name: t("FID Number"), minWidth: "170px", selector: (x) => get(x).fruitsId, sortable: true, cell: (x) => <span className="fi-mono">{get(x).fruitsId || "–"}</span> },
  { name: t("Farmer Name"), grow: 2, minWidth: "210px", selector: (x) => get(x).name, sortable: true, cell: (x) => (onOpen
    ? <button type="button" className="btn p-0 text-start border-0" onClick={() => onOpen(get(x).id)}><FarmerCell farmer={get(x)} sub={get(x).fatherName ? `${t("S/o")} ${get(x).fatherName}` : get(x).fruitsId} /></button>
    : <FarmerCell farmer={get(x)} />) },
  { name: t("Farmer Mobile"), minWidth: "130px", selector: (x) => get(x).mobile, cell: (x) => get(x).mobile || "–" },
  { name: t("Farmer Address"), minWidth: "170px", selector: (x) => get(x).address || get(x).village, sortable: true, cell: (x) => <div><div>{get(x).address || get(x).village || "–"}</div>{get(x).address && get(x).village && get(x).address !== get(x).village ? <div className="fi-farmer-sub">{get(x).village}</div> : null}</div> },
  { name: t("TSC"), minWidth: "130px", selector: (x) => get(x).tsc, sortable: true, cell: (x) => get(x).tsc || "–" },
  { name: t("Hobli"), minWidth: "140px", selector: (x) => get(x).hobli, sortable: true, cell: (x) => get(x).hobli || "–" },
];
export const farmerInfoExport = (get) => [
  { label: "Farmer ID", value: (x) => get(x).farmerNumber }, { label: "FID Number", value: (x) => get(x).fruitsId },
  { label: "Farmer Name", value: (x) => get(x).name }, { label: "Father Name", value: (x) => get(x).fatherName },
  { label: "Farmer Mobile", value: (x) => get(x).mobile }, { label: "Farmer Address", value: (x) => get(x).address || get(x).village },
  { label: "Village", value: (x) => get(x).village }, { label: "TSC", value: (x) => get(x).tsc }, { label: "Hobli", value: (x) => get(x).hobli },
];
