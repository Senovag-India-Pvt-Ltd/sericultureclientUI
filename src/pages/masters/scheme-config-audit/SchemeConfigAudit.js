import { useCallback, useEffect, useState } from "react";
import { Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Layout from "../../../layout/default";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import AuditEventCard from "../../../components/config-audit/AuditEventCard";
import {
  ACTIONS, AUDIT_BASE, auditStyles, fieldLabel, fmtDate, groupByDay, groupEvents, relTime,
} from "../../../components/config-audit/configAuditUi";

// SV-017: Scheme Config Audit Log. Every add / change / delete of a scheme rule or incentive / subsidy parameter
// (Component Type, Component, Unit Cost, Scheme Quota, Calculation masters, Bonus and RH Amount) with old and new
// values, who made it, their role and when, plus attempts refused because the role lacked the screen permission.

const PAGE_SIZE = 50;
const EMPTY = { configName: "", action: "", changedBy: "", recordId: "", fromDate: "", toDate: "" };
const TILE_ORDER = ["", "EDIT", "ADD", "DELETE", "DENIED"];

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const fyStart = () => { const d = new Date(); return `${d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1}-04-01`; };
const PRESETS = [
  { key: "today", label: "Today", from: () => daysAgo(0) },
  { key: "7d", label: "Last 7 days", from: () => daysAgo(6) },
  { key: "30d", label: "Last 30 days", from: () => daysAgo(29) },
  { key: "fy", label: "This financial year", from: fyStart },
];

const pageStyles = `
.sca-hero{position:relative;overflow:hidden;border-radius:16px;padding:22px 24px;margin-bottom:18px;color:#fff;
  background:linear-gradient(120deg,#0b3d91 0%,#1565c0 55%,#1e88e5 100%);box-shadow:0 10px 30px rgba(11,61,145,.25)}
.sca-hero:after{content:"";position:absolute;right:-60px;top:-60px;width:220px;height:220px;border-radius:50%;background:rgba(255,255,255,.07)}
.sca-hero:before{content:"";position:absolute;right:90px;bottom:-90px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.05)}
.sca-hero-in{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:16px}
.sca-hero-ic{width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font-size:26px}
.sca-hero h2{color:#fff;margin:0;font-size:22px;font-weight:700}
.sca-hero p{margin:4px 0 0;color:rgba(255,255,255,.85);font-size:13.5px;max-width:720px}
.sca-hero .sp{flex:1}
.sca-hero .btn-export{background:#fff;color:#0b3d91;border:0;font-weight:600;border-radius:10px;padding:9px 16px;box-shadow:0 4px 12px rgba(0,0,0,.12)}
.sca-hero .btn-export:hover{background:#eef4ff}
.sca-hero .btn-export:disabled{opacity:.7}
.sca-last{font-size:12px;color:rgba(255,255,255,.8);margin-top:6px}

.sca-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:18px}
.sca-tile{display:flex;align-items:center;gap:12px;text-align:left;background:#fff;border:1px solid #e6eaf2;border-radius:14px;padding:14px;cursor:pointer;transition:all .15s;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.sca-tile:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(16,24,40,.08)}
.sca-tile.on{border-color:#1565c0;box-shadow:0 0 0 3px rgba(21,101,192,.15)}
.sca-tile .ic{flex:0 0 40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:19px}
.sca-tile .ic.all{background:#eef1f8;color:#364a63}
.sca-tile .n{font-size:22px;font-weight:700;color:#1c2b46;line-height:1.1}
.sca-tile .l{font-size:12px;color:#8094ae;font-weight:500}

.sca-filters{background:#fff;border:1px solid #e6eaf2;border-radius:14px;padding:18px;margin-bottom:18px;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.sca-filters .form-label{font-size:12px;font-weight:600;color:#526484;margin-bottom:5px}
.sca-filters .form-control,.sca-filters .form-select{border-radius:10px;min-height:42px}
.sca-filters-hd{display:flex;align-items:center;gap:8px;font-weight:700;color:#1c2b46;margin-bottom:14px}
.sca-filters-hd .icon{color:#1565c0}
.sca-filters-hd .sp{flex:1}
.sca-iw{position:relative}
.sca-iw .icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#8094ae;pointer-events:none}
.sca-iw .form-control{padding-left:34px}
.sca-presets{display:flex;flex-wrap:wrap;gap:6px}
.sca-chip{border:1px solid #dbe2ee;background:#fff;color:#526484;border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:500;cursor:pointer;transition:all .12s}
.sca-chip:hover{border-color:#1565c0;color:#1565c0}
.sca-chip.on{background:#1565c0;border-color:#1565c0;color:#fff}
.sca-actions .btn{border-radius:10px;min-height:42px;padding-left:18px;padding-right:18px}
.sca-active{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;padding-top:14px;border-top:1px dashed #e6eaf2}
.sca-active .tag{display:inline-flex;align-items:center;gap:6px;background:#eef4ff;color:#1d4fb8;border-radius:999px;padding:3px 6px 3px 10px;font-size:12px;font-weight:500}
.sca-active .tag button{border:0;background:rgba(29,79,184,.12);color:#1d4fb8;border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;padding:0;cursor:pointer}

.sca-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px;color:#526484;font-size:13px}
.sca-bar b{color:#1c2b46}
.sca-day{display:flex;align-items:center;gap:10px;margin:18px 0 10px;font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#526484}
.sca-day:after{content:"";flex:1;height:1px;background:#e3e8f1}
.sca-day .cnt{background:#eef1f8;color:#526484;border-radius:999px;padding:1px 8px;font-size:11px;letter-spacing:0}
.sca-results{background:#f6f8fc;border:1px solid #e6eaf2;border-radius:16px;padding:6px 16px 16px}
.sca-skel{height:96px;border-radius:12px;margin:12px 0;background:linear-gradient(90deg,#eef1f6 25%,#f7f9fc 50%,#eef1f6 75%);background-size:200% 100%;animation:sca-sh 1.2s infinite}
@keyframes sca-sh{0%{background-position:200% 0}100%{background-position:-200% 0}}
.sca-pager{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;font-size:13px;color:#526484}
.sca-pager .btn{border-radius:10px}
@media (max-width:1200px){.sca-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:576px){.sca-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.sca-hero{padding:18px}.sca-hero h2{font-size:19px}.sca-results{padding:4px 10px 12px}}
`;

const TILE_META = {
  "": { label: "All activity", icon: "activity", tone: "all" },
  EDIT: { label: "Changed", icon: ACTIONS.EDIT.icon, tone: "edit" },
  ADD: { label: "Added", icon: ACTIONS.ADD.icon, tone: "add" },
  DELETE: { label: "Deleted", icon: ACTIONS.DELETE.icon, tone: "del" },
  DENIED: { label: "Refused", icon: ACTIONS.DENIED.icon, tone: "deny" },
};

const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function SchemeConfigAudit() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [names, setNames] = useState([]);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [counts, setCounts] = useState({});
  const [latest, setLatest] = useState(null);

  useEffect(() => {
    api.get(AUDIT_BASE + "config-names")
      .then((r) => setNames(r.data?.content?.configNames || []))
      .catch(() => setNames([]));
    api.post(AUDIT_BASE + "search", { ...EMPTY, pageNumber: 0, pageSize: 1 })
      .then((r) => setLatest(r.data?.content?.items?.[0] || null))
      .catch(() => setLatest(null));
  }, []);

  const load = useCallback((f, p) => {
    setLoading(true);
    api.post(AUDIT_BASE + "search", { ...f, pageNumber: p, pageSize: PAGE_SIZE })
      .then((r) => {
        const c = r.data?.content || {};
        if (c.error) {
          Swal.fire({ icon: "warning", title: t("Not available"), text: c.error_description });
          setData({ items: [], totalItems: 0, totalPages: 0 });
        } else {
          setData(c);
        }
      })
      .catch(() => setData({ items: [], totalItems: 0, totalPages: 0 }))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => { load(applied, page); }, [applied, page, load]);

  // Tile counts follow every filter except the action itself, so the tiles show the split of the current search.
  const { configName, changedBy, recordId, fromDate, toDate } = applied;
  useEffect(() => {
    const base = { configName, changedBy, recordId, fromDate, toDate, pageNumber: 0, pageSize: 1 };
    let live = true;
    Promise.all(TILE_ORDER.map((a) =>
      api.post(AUDIT_BASE + "search", { ...base, action: a })
        .then((r) => (r.data?.content?.error ? null : r.data?.content?.totalItems ?? 0))
        .catch(() => null)))
      .then((vals) => { if (live) setCounts(Object.fromEntries(TILE_ORDER.map((a, i) => [a, vals[i]]))); });
    return () => { live = false; };
  }, [configName, changedBy, recordId, fromDate, toDate]);

  const set = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const apply = (f) => { setFilters(f); setPage(0); setApplied(f); };
  const search = (e) => { e?.preventDefault(); apply({ ...filters }); };
  const reset = () => apply(EMPTY);
  const pickAction = (a) => apply({ ...applied, ...filters, action: a });
  const today = ymd(new Date());
  const activePreset = PRESETS.find((p) => filters.fromDate === p.from() && filters.toDate === today)?.key;
  const pickPreset = (p) => apply(activePreset === p.key
    ? { ...filters, fromDate: "", toDate: "" }
    : { ...filters, fromDate: p.from(), toDate: today });

  const chips = [
    applied.configName && { k: "configName", label: `${t("Screen")}: ${applied.configName}` },
    applied.action && { k: "action", label: `${t("Action")}: ${t((ACTIONS[applied.action] || {}).label || applied.action)}` },
    applied.changedBy && { k: "changedBy", label: `${t("User")}: ${applied.changedBy}` },
    applied.recordId && { k: "recordId", label: `${t("Record")} #${applied.recordId}` },
    applied.fromDate && { k: "fromDate", label: `${t("From")} ${applied.fromDate.split("-").reverse().join("-")}` },
    applied.toDate && { k: "toDate", label: `${t("To")} ${applied.toDate.split("-").reverse().join("-")}` },
  ].filter(Boolean);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const r = await api.post(AUDIT_BASE + "search", { ...applied, pageNumber: 0, pageSize: 5000 });
      const items = r.data?.content?.items || [];
      const head = ["Date", "Screen", "Record ID", "Action", "Field", "Old value", "New value", "Changed by", "Role", "Service"];
      const rows = items.map((i) => [
        fmtDate(i.changedDate), i.configName, i.recordId, (ACTIONS[i.action] || {}).label || i.action,
        fieldLabel(i.fieldName), i.oldValue, i.newValue, i.changedBy, i.roleName, i.sourceService,
      ]);
      const csv = "﻿" + [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `scheme-config-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      Swal.fire({ icon: "error", title: t("Export failed"), text: t("Something went wrong!") });
    } finally {
      setExporting(false);
    }
  };

  const events = groupEvents(data?.items);
  const days = groupByDay(events);
  const total = data?.totalItems || 0;
  const pages = data?.totalPages || 0;
  const from = total ? page * PAGE_SIZE + 1 : 0;
  const to = Math.min(total, (page + 1) * PAGE_SIZE);

  return (
    <Layout title={t("Scheme Config Audit Log")}>
      <style>{auditStyles + pageStyles}</style>

      <div className="sca-hero">
        <div className="sca-hero-in">
          <div className="sca-hero-ic"><Icon name="shield-check" /></div>
          <div>
            <h2>{t("Scheme Config Audit Log")}</h2>
            <p>{t("Every change to scheme rules and incentive / subsidy settings: the old and new values, who changed them, and when. Blocked attempts are shown too.")}</p>
            {latest && (
              <div className="sca-last">
                <Icon name="clock" /> {t("Last change")}: <b>{latest.configName}</b> {t("by")} <b>{latest.changedBy}</b> · {relTime(latest.changedDate)}
              </div>
            )}
          </div>
          <span className="sp" />
          <Button className="btn-export" disabled={exporting || total === 0} onClick={exportCsv}>
            {exporting ? <Spinner size="sm" /> : <Icon name="download" />}
            <span>{t("Export to Excel (CSV)")}</span>
          </Button>
        </div>
      </div>

      <div className="sca-tiles">
        {TILE_ORDER.map((a) => {
          const m = TILE_META[a];
          return (
            <button type="button" key={a || "all"} className={`sca-tile ${applied.action === a ? "on" : ""}`} onClick={() => pickAction(a)}>
              <span className={`ic ${m.tone === "all" ? "all" : `cah-dot ${m.tone}`}`}><Icon name={m.icon} /></span>
              <span>
                <span className="n d-block">{counts[a] == null ? "–" : counts[a]}</span>
                <span className="l d-block">{t(m.label)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <Form className="sca-filters" onSubmit={search}>
        <div className="sca-filters-hd">
          <Icon name="filter-alt" /><span>{t("Filters")}</span>
          <span className="sp" />
          <div className="sca-presets">
            {PRESETS.map((p) => (
              <button type="button" key={p.key} className={`sca-chip ${activePreset === p.key ? "on" : ""}`} onClick={() => pickPreset(p)}>
                {t(p.label)}
              </button>
            ))}
          </div>
        </div>
        <Row className="g-3">
          <Col lg={4} md={6}>
            <Form.Label>{t("Screen")}</Form.Label>
            <Form.Select name="configName" value={filters.configName} onChange={set}>
              <option value="">{t("All screens")}</option>
              {names.map((n) => <option key={n} value={n}>{n}</option>)}
            </Form.Select>
          </Col>
          <Col lg={2} md={6}>
            <Form.Label>{t("Action")}</Form.Label>
            <Form.Select name="action" value={filters.action} onChange={set}>
              <option value="">{t("All")}</option>
              {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}
            </Form.Select>
          </Col>
          <Col lg={3} md={6}>
            <Form.Label>{t("Changed by (username)")}</Form.Label>
            <div className="sca-iw">
              <Icon name="user" />
              <Form.Control name="changedBy" value={filters.changedBy} onChange={set} placeholder={t("e.g. SIPLTEST")} />
            </div>
          </Col>
          <Col lg={3} md={6}>
            <Form.Label>{t("Record ID")}</Form.Label>
            <div className="sca-iw">
              <Icon name="hash" />
              <Form.Control name="recordId" value={filters.recordId} onChange={set} placeholder={t("e.g. 1")} />
            </div>
          </Col>
          <Col lg={3} md={6}>
            <Form.Label>{t("From date")}</Form.Label>
            <Form.Control type="date" name="fromDate" value={filters.fromDate} max={filters.toDate || undefined} onChange={set} />
          </Col>
          <Col lg={3} md={6}>
            <Form.Label>{t("To date")}</Form.Label>
            <Form.Control type="date" name="toDate" value={filters.toDate} min={filters.fromDate || undefined} onChange={set} />
          </Col>
          <Col lg={6} className="d-flex align-items-end gap-2 sca-actions">
            <Button type="submit" variant="primary" disabled={loading}><Icon name="search" /><span>{t("Search")}</span></Button>
            <Button type="button" variant="light" onClick={reset}><Icon name="reload" /><span>{t("Reset")}</span></Button>
          </Col>
        </Row>
        {chips.length > 0 && (
          <div className="sca-active">
            {chips.map((c) => (
              <span key={c.k} className="tag">
                {c.label}
                <button type="button" aria-label={t("Remove")} onClick={() => apply({ ...applied, [c.k]: "" })}>
                  <Icon name="cross" />
                </button>
              </span>
            ))}
          </div>
        )}
      </Form>

      <div className="sca-results">
        <div className="sca-bar pt-2">
          <Icon name="list" />
          <span>
            {loading || !data
              ? t("Loading…")
              : total === 0
                ? t("No records")
                : <>{t("Showing")} <b>{from}–{to}</b> {t("of")} <b>{total}</b> {t("field change(s)")}</>}
          </span>
        </div>

        {loading || !data ? (
          [0, 1, 2].map((i) => <div key={i} className="sca-skel" />)
        ) : events.length === 0 ? (
          <div className="cah-empty">
            <Icon name="search" />
            <div className="fw-bold" style={{ color: "#364a63" }}>{t("No changes match these filters.")}</div>
            {chips.length > 0 && (
              <Button size="sm" variant="link" onClick={reset}>{t("Clear all filters")}</Button>
            )}
          </div>
        ) : (
          days.map((g) => (
            <div key={g.key}>
              <div className="sca-day">
                <Icon name="calendar" /> {t(g.label)} <span className="cnt">{g.events.length}</span>
              </div>
              {g.events.map((e) => <AuditEventCard key={e.key} event={e} />)}
            </div>
          ))
        )}

        {pages > 1 && (
          <div className="sca-pager">
            <span>{t("Page")} <b>{page + 1}</b> {t("of")} <b>{pages}</b></span>
            <div className="d-flex gap-2">
              <Button size="sm" variant="outline-primary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
                <Icon name="chevron-left" /><span>{t("Previous")}</span>
              </Button>
              <Button size="sm" variant="outline-primary" disabled={page + 1 >= pages || loading} onClick={() => setPage(page + 1)}>
                <span>{t("Next")}</span><Icon name="chevron-right" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default SchemeConfigAudit;
