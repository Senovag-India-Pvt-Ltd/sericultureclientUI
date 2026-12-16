// SV-012: shared helpers and styles of the mobile subsidy pages (field officer page, TSC inbox, Service Application card).
import { useLayoutEffect, useRef } from "react";
import Swal from "sweetalert2";

// The fixed site header (brand bar + date strip + menu) is taller than the layout's fixed 100px offset,
// so the top of the page hid under the menu. Measure the real header and push the page below it.
export const useClearFixedHeader = () => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const header = document.querySelector(".nk-header-fixed");
    const fit = () => {
      const el = ref.current;
      if (!el || !header) return;
      el.style.marginTop = "0px";
      const top = el.getBoundingClientRect().top + window.scrollY;
      const gap = header.offsetHeight + 12 - top;
      el.style.marginTop = gap > 0 ? `${Math.ceil(gap)}px` : "0px";
    };
    fit();
    const ro = typeof ResizeObserver !== "undefined" && header ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(header);
    window.addEventListener("resize", fit);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", fit); };
  }, []);
  return ref;
};

export const BASE = (process.env.REACT_APP_API_BASE_URL_DBT || "") + "mobile-subsidy/";

export const isError = (res) => res?.data?.content?.error === true;
export const errorText = (res) => res?.data?.content?.error_description || res?.data?.errorMessages?.[0];

export const fmt = (s) => {
  if (!s) return "-";
  const v = String(s);
  const [y, m, d] = v.substring(0, 10).split("-");
  const time = v.length > 15 ? ` ${v.substring(11, 16)}` : "";
  return d && m && y ? `${d}-${m}-${y}${time}` : v;
};

/** For values placed in Swal html (names come from the database). */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const mapLink =(c) => `https://www.google.com/maps?q=${Number(c.latitude)},${Number(c.longitude)}`;

const swalClass = { popup: "msc-swal-popup", title: "msc-swal-title", htmlContainer: "msc-swal-html", confirmButton: "msc-swal-confirm", cancelButton: "msc-swal-cancel", input: "msc-swal-input" };
export const swal = (o) => Swal.fire({ buttonsStyling: false, customClass: swalClass, ...o });

export const STATUS = {
  PENDING: { label: "Waiting to sync", tone: "pending", icon: "upload-cloud" },
  SUBMITTED: { label: "With TSC", tone: "new", icon: "inbox" },
  IN_PROCESS: { label: "Application created", tone: "done", icon: "check-circle" },
  REJECTED: { label: "Rejected", tone: "rej", icon: "cross-circle" },
};

export const styles = `
  .msc { --msc-primary:#1e67a8; --msc-ink:#1f2d3d; --msc-muted:#6b7a8c; --msc-line:#e3eaf3; --msc-soft:#f4f8fd; }
  .msc-hero { position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:14px; padding:18px 20px; border-radius:16px; margin-bottom:14px;
              background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .msc-hero.tsc { background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .msc-hero:after { content:""; position:absolute; right:-60px; top:-80px; width:240px; height:240px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%); }
  .msc-hero-icon { width:50px; height:50px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.28); color:#fff; font-size:1.5rem; flex-shrink:0; }
  .msc-hero h2 { color:#fff !important; margin:0; font-size:1.3rem; font-weight:800; }
  .msc-hero p { color:#dceafa; margin:4px 0 0; font-size:.85rem; }
  .msc-hero.tsc p { color:#dceafa; }
  .msc-hero-side { margin-left:auto; display:flex; gap:8px; align-items:center; flex-wrap:wrap; position:relative; z-index:1; }
  .msc-net { display:inline-flex; align-items:center; gap:6px; border-radius:999px; padding:5px 12px; font-size:.78rem; font-weight:800; background:rgba(255,255,255,.18); color:#fff; border:1px solid rgba(255,255,255,.35); }
  .msc-net.off { background:#fff3cd; color:#8a5a00; border-color:#ffe29a; }
  .msc-sync { border:none; border-radius:999px; padding:6px 14px; font-size:.78rem; font-weight:800; background:#fff; color:#174f86; display:inline-flex; align-items:center; gap:6px; }
  .msc-sync:disabled { opacity:.6; }
  .msc-card { background:#fff; border-radius:16px; box-shadow:0 4px 20px rgba(16,42,77,.10); overflow:hidden; margin-bottom:14px; }
  .msc-tabs { display:flex; gap:4px; padding:12px 14px 0; border-bottom:1px solid var(--msc-line); background:#fbfdff; overflow-x:auto; }
  .msc-tab { border:none; background:transparent; padding:10px 14px 12px; font-weight:700; color:var(--msc-muted); font-size:.9rem; border-bottom:3px solid transparent; display:flex; align-items:center; gap:6px; white-space:nowrap; }
  .msc-tab.active { color:var(--msc-primary); border-bottom-color:var(--msc-primary); }
  .msc-tab .cnt { background:#c43257; color:#fff; border-radius:99px; padding:0 7px; font-size:.72rem; }
  .msc-body { padding:18px 18px 22px; }
  .msc-step { font-size:.72rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:var(--msc-muted); margin:4px 0 8px; display:flex; align-items:center; gap:8px; }
  .msc-step .n { width:22px; height:22px; border-radius:50%; background:var(--msc-primary); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:.72rem; }
  .msc .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .msc .form-control, .msc .form-select { border-radius:12px; border-color:#d5dfeb; min-height:46px; font-size:1rem; }
  .msc-search { display:flex; gap:8px; }
  .msc-search .form-control { text-transform:uppercase; }
  .msc-btn { border-radius:12px !important; font-weight:800 !important; min-height:46px; display:inline-flex !important; align-items:center; justify-content:center; gap:6px; }
  .msc-btn-primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6) !important; border:none !important; color:#fff !important; }
  .msc-btn-go { background:linear-gradient(90deg,#174f86,#1e67a8) !important; border:none !important; color:#fff !important; width:100%; font-size:1.02rem; }
  .msc-ben { border:1px solid var(--msc-line); border-radius:14px; padding:12px 14px; background:var(--msc-soft); margin:12px 0 16px; display:flex; gap:12px; align-items:flex-start; }
  .msc-ben .av { width:42px; height:42px; border-radius:50%; background:#1e67a8; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0; }
  .msc-ben b { color:var(--msc-ink); } .msc-ben .ln { font-size:.8rem; color:#4a5568; }
  .msc-opts { display:flex; flex-direction:column; gap:8px; }
  .msc-opt { border:1.5px solid var(--msc-line); border-radius:14px; padding:12px 14px; background:#fff; display:flex; gap:10px; align-items:flex-start; cursor:pointer; text-align:left; width:100%; }
  .msc-opt.on { border-color:#178a6c; background:#effaf5; box-shadow:0 0 0 3px rgba(23,138,108,.12); }
  .msc-opt.off { cursor:default; background:#fafbfc; color:var(--msc-muted); }
  .msc-opt .radio { width:20px; height:20px; border-radius:50%; border:2px solid #b8c6d6; flex-shrink:0; margin-top:2px; }
  .msc-opt.on .radio { border-color:#178a6c; background:radial-gradient(circle,#178a6c 45%,#fff 50%); }
  .msc-opt .t1 { font-weight:800; color:var(--msc-ink); font-size:.92rem; } .msc-opt.off .t1 { color:#6b7a8c; }
  .msc-opt .t2 { font-size:.78rem; color:#4a5568; } .msc-opt .why { font-size:.76rem; color:#a33d55; margin-top:2px; }
  .msc-opt .warn { font-size:.74rem; color:#8a5a00; margin-top:2px; }
  .msc-more { border:none; background:none; color:var(--msc-primary); font-weight:700; font-size:.82rem; padding:8px 0; }
  .msc-gps { border:1px dashed #b9d3ee; border-radius:14px; padding:10px 12px; display:flex; align-items:center; gap:10px; font-size:.84rem; color:#4a5568; margin:14px 0; }
  .msc-gps .icon { color:#178a6c; font-size:1.2rem; }
  .msc-gps button { margin-left:auto; border:1px solid #d5dfeb; background:#fff; border-radius:10px; font-size:.78rem; font-weight:700; padding:5px 10px; color:#1e67a8; }
  .msc-list { display:flex; flex-direction:column; gap:10px; }
  .msc-item { border:1px solid var(--msc-line); border-radius:14px; padding:12px 14px; background:#fff; display:flex; flex-direction:column; gap:4px; }
  .msc-item .top { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .msc-item .ref { font-weight:800; color:var(--msc-ink); }
  .msc-item .when { margin-left:auto; font-size:.74rem; color:var(--msc-muted); }
  .msc-item .ln { font-size:.8rem; color:#4a5568; }
  .msc-item .acts { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
  .msc-item .acts button, .msc-item .acts a { border-radius:10px; font-size:.78rem; font-weight:700; padding:5px 12px; border:1px solid #d5dfeb; background:#fff; color:#1e67a8; text-decoration:none; display:inline-flex; align-items:center; gap:4px; }
  .msc-item .acts .primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; }
  .msc-item .acts .danger { color:#c43257; border-color:#f3c3cf; }
  .msc-badge { border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; white-space:nowrap; display:inline-flex; align-items:center; gap:4px; }
  .msc-badge.pending { background:#fff4e5; color:#b26a00; } .msc-badge.new { background:#eef6ff; color:#1e67a8; }
  .msc-badge.done { background:#e7f7ee; color:#18794e; } .msc-badge.rej { background:#fdecf0; color:#c43257; }
  .msc-badge.type { background:#eef3f9; color:#4a5568; } .msc-badge.warn { background:#fff1d6; color:#a15c00; }
  .msc-empty { text-align:center; padding:30px 14px; color:var(--msc-muted); }
  .msc-empty .icon { font-size:1.8rem; color:var(--msc-primary); }
  .msc-chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px; align-items:center; }
  .msc-chip { border:1px solid #d5dfeb; background:#fff; color:#4a5568; border-radius:999px; padding:5px 13px; font-size:.8rem; font-weight:700; }
  .msc-chip.on { background:#1e67a8; border-color:#1e67a8; color:#fff; }
  .msc-chips .form-control { max-width:280px; min-height:36px; border-radius:999px; font-size:.85rem; margin-left:auto; }
  .msc-kv { display:grid; grid-template-columns:120px 1fr; gap:4px 10px; font-size:.84rem; margin-top:10px; }
  .msc-kv span { color:var(--msc-muted); } .msc-kv b { color:var(--msc-ink); word-break:break-word; font-weight:600; }
  .msc-banner { border-radius:14px; padding:14px 16px; margin-bottom:14px; border:1px solid #b9d3ee; background:linear-gradient(135deg,#f3f8fe,#e9f6f1); }
  .msc-banner.is-done { border-color:#b7e2c8; background:#eefaf3; } .msc-banner.is-error { border-color:#f3c3cf; background:#fff5f7; }
  .msc-banner.is-warn { border-color:#ffe29a; background:#fffbee; }
  .msc-banner-head { display:flex; gap:12px; align-items:flex-start; }
  .msc-banner-icon { width:38px; height:38px; border-radius:12px; background:#178a6c; color:#fff; display:flex; align-items:center; justify-content:center; font-size:1.2rem; flex-shrink:0; }
  .msc-banner-title { font-weight:800; color:#1f2d3d; } .msc-banner-msg { font-size:.84rem; color:#4a5568; }
  .msc-modal .modal-content { border:none; border-radius:16px; overflow:hidden; }
  .msc-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); border:none; }
  .msc-modal .modal-title { color:#fff; font-weight:800; font-size:1rem; }
  .msc-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .msc-swal-popup { border-radius:16px !important; } .msc-swal-title { font-size:1.12rem !important; font-weight:800 !important; color:#1f2d3d !important; }
  .msc-swal-html { font-size:.92rem !important; }
  .msc-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .msc-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  .msc-swal-input { border-radius:10px !important; font-size:.92rem !important; }
  .msc-ref { display:inline-block; margin-top:6px; padding:8px 16px; border-radius:12px; background:#effaf5; border:1px dashed #2fb38c; font-size:1.25rem; font-weight:800; letter-spacing:.04em; color:#0f5c4a; }
  @media (max-width:576px) { .msc-body { padding:14px 12px 18px; } .msc-kv { grid-template-columns:1fr; } .msc-hero { padding:16px; } .msc-hero-side { margin-left:0; width:100%; } .msc-chips .form-control { max-width:none; margin-left:0; } }
`;
