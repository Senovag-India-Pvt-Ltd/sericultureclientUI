import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Form, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";

// IN-015: notice to adjoining sericulturists before the site inspection of a land subsidy case. Registered farmers with
// land on the same survey number (other hissas) or the adjoining survey number of the same village are suggested; the
// inspector confirms the list (untick / add by FRUITS ID), sets the proposed inspection date and sends the notice (SMS +
// printable notice). The case cannot leave pre-inspection until a notice is recorded.
// Backend: dbt /v1/inspection-neighbour-notice/*

const BASE = `${process.env.REACT_APP_API_BASE_URL_DBT || ""}inspection-neighbour-notice/`;
const RELATION = { SAME_SURVEY: "Same survey no.", ADJOINING_SURVEY: "Adjoining survey no.", ADDED_BY_OFFICER: "Added by inspector" };
const SMS = {
  SENT: { label: "SMS sent", tone: "ok" }, QUEUED: { label: "SMS queued", tone: "info" }, FAILED: { label: "SMS failed", tone: "bad" },
  NO_MOBILE: { label: "No mobile", tone: "warn" }, NO_TEMPLATE: { label: "SMS template not set", tone: "warn" }, DISABLED: { label: "SMS off", tone: "warn" },
};
const swalClass = { popup: "sh-swal-popup", confirmButton: "sh-swal-confirm", cancelButton: "sh-swal-cancel" };

const styles = `
  .nbn { background:#fff; border:1px solid #dbe6f3; border-radius:14px; margin-bottom:16px; overflow:hidden; }
  .nbn-head { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:10px 14px; background:linear-gradient(90deg,#f3f8fe,#e6f0fb); border-bottom:1px solid #dbe6f3; }
  .nbn-head b { color:#174f86; font-size:.95rem; } .nbn-head small { display:block; color:#526484; font-size:.76rem; }
  .nbn-body { padding:12px 14px; }
  .nbn-grp { font-size:.74rem; font-weight:800; color:#174f86; text-transform:uppercase; letter-spacing:.03em; margin:10px 0 4px; }
  .nbn-row { display:flex; align-items:flex-start; gap:10px; padding:7px 8px; border:1px solid #eef2f7; border-radius:10px; margin-bottom:6px; font-size:.82rem; }
  .nbn-row.off { opacity:.55; } .nbn-row .who { flex:1; } .nbn-row .who b { color:#1f2d3d; }
  .nbn-row .who span { color:#6b7a8c; font-size:.76rem; display:block; }
  .nbn-pill { border-radius:999px; padding:2px 9px; font-size:.68rem; font-weight:800; white-space:nowrap; display:inline-flex; }
  .nbn-pill.ok { background:#e3f6ec; color:#18794e; } .nbn-pill.bad { background:#fde3e8; color:#b4234a; }
  .nbn-pill.warn { background:#fff4d6; color:#946200; } .nbn-pill.info { background:#eaf3fd; color:#1e67a8; }
  .nbn-form { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:10px; margin-top:10px; }
  .nbn-form .form-label { font-size:12px; font-weight:600; color:#526484; margin-bottom:4px; }
  .nbn-notice { border:1px solid #e3eaf3; border-radius:12px; padding:10px 12px; margin-bottom:10px; background:#fbfdff; }
  .nbn-notice .top { display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center; font-size:.82rem; }
  .nbn-table { width:100%; font-size:.78rem; border-collapse:collapse; margin-top:8px; }
  .nbn-table th { background:#eef3f9; color:#526484; padding:5px 7px; text-align:left; font-weight:700; }
  .nbn-table td { border-top:1px solid #eef2f7; padding:5px 7px; vertical-align:top; }
`;

const showDate = (s) => {
  if (!s) return "-";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return String(s);
  const p = (n) => String(n).padStart(2, "0");
  let h = d.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(h)}:${p(d.getMinutes())} ${ampm}`;
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function NeighbourNotice({ applicationId }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState({});
  const [added, setAdded] = useState([]);
  const [proposedAt, setProposedAt] = useState("");
  const [remarks, setRemarks] = useState("");
  const [fruits, setFruits] = useState("");
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    api.get(`${BASE}case/${applicationId}`)
      .then((r) => {
        const c = r.data?.content;
        if (c?.error) { setError(c.error_description); return; }
        setData(c);
        setError(null);
        const sel = {};
        (c.parcels || []).forEach((p) => (p.suggestions || []).forEach((s) => { sel[s.farmerId] = true; }));
        setSelected(sel);
        setOpen(c.required);
      })
      .catch(() => setError(t("The notice details could not be loaded.")));
  }, [applicationId, t]);

  useEffect(load, [load]);

  // one row per farmer: the first parcel that suggested them
  const suggestions = useMemo(() => {
    const seen = new Set();
    const groups = [];
    (data?.parcels || []).forEach((p) => {
      const rows = (p.suggestions || []).filter((s) => !seen.has(s.farmerId)).map((s) => ({ ...s, parcelId: p.parcelId }));
      rows.forEach((s) => seen.add(s.farmerId));
      groups.push({ parcel: p, rows });
    });
    return groups;
  }, [data]);

  const chosen = [
    ...suggestions.flatMap((g) => g.rows).filter((s) => selected[s.farmerId]),
    ...added.filter((a) => !suggestions.some((g) => g.rows.some((s) => s.farmerId === a.farmerId))),
  ];

  const search = () => {
    if (fruits.trim().length < 6) {
      Swal.fire({ icon: "info", title: t("Enter at least 6 characters of the FRUITS ID."), customClass: swalClass });
      return;
    }
    api.get(`${BASE}farmer`, { params: { fruitsId: fruits.trim() } })
      .then((r) => {
        const c = r.data?.content;
        if (c?.error) { Swal.fire({ icon: "warning", title: c.error_description, customClass: swalClass }); return; }
        setFound(c || []);
        if (!c || c.length === 0) Swal.fire({ icon: "info", title: t("No registered farmer with that FRUITS ID."), customClass: swalClass });
      })
      .catch(() => setFound([]));
  };

  const addFarmer = (f) => {
    if (added.some((a) => a.farmerId === f.farmerId)) return;
    setAdded([...added, { ...f, relation: "ADDED_BY_OFFICER", adjoiningSurvey: "", parcelId: null }]);
    setFound([]);
    setFruits("");
  };

  const send = async () => {
    if (!proposedAt) {
      Swal.fire({ icon: "info", title: t("Enter the proposed inspection date and time."), customClass: swalClass });
      return;
    }
    if (chosen.length === 0 && remarks.trim().length < 10) {
      Swal.fire({ icon: "info", title: t("No farmer selected"), text: t("If no registered sericulturist adjoins the parcel, say so in the remarks (at least 10 characters)."), customClass: swalClass });
      return;
    }
    const ok = await Swal.fire({
      icon: "question",
      title: t("Send the inspection notice?"),
      html: `${esc(t("Proposed inspection"))}: <b>${esc(showDate(proposedAt))}</b><br/>${esc(t("Adjoining sericulturists"))}: <b>${chosen.length}</b>`
        + (data?.smsActive ? "" : `<div style="font-size:.8rem;color:#946200;margin-top:8px">${esc(t("SMS is not configured yet; print the notice and hand it over / display it."))}</div>`),
      showCancelButton: true, confirmButtonText: t("Send notice"), cancelButtonText: t("Cancel"), customClass: swalClass,
    });
    if (!ok.isConfirmed) return;
    setBusy(true);
    try {
      const r = await api.post(`${BASE}case/${applicationId}/notify`, {
        proposedAt,
        remarks: remarks.trim(),
        recipients: chosen.map((s) => ({ farmerId: s.farmerId, parcelId: s.parcelId, relation: s.relation, adjoiningSurvey: s.adjoiningSurvey })),
      });
      const c = r.data?.content;
      if (c?.error) {
        Swal.fire({ icon: "warning", title: t("Notice not sent"), text: c.error_description, customClass: swalClass });
        return;
      }
      setData(c);
      setAdded([]);
      setRemarks("");
      setOpen(false);
      Swal.fire({ icon: "success", title: t("Notice recorded"), text: t("You can print it for the file / village notice board."), customClass: swalClass });
    } catch {
      Swal.fire({ icon: "error", title: t("Notice not sent"), text: t("Something went wrong!"), customClass: swalClass });
    } finally {
      setBusy(false);
    }
  };

  const print = (n) => {
    const rows = (n.recipients || []).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.farmerName)}</td><td>${esc(r.fruitsId || "")}</td>`
      + `<td>${esc(r.adjoiningSurvey || "-")}</td><td>${esc(t(RELATION[r.relation] || r.relation))}</td><td>${esc(r.mobileNumber || "-")}</td><td></td></tr>`).join("");
    const w = window.open("", "_blank");
    if (!w) { Swal.fire({ icon: "info", title: t("Allow pop-ups to print the notice."), customClass: swalClass }); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(t("Inspection notice"))}</title><style>
      body{font-family:Arial,sans-serif;font-size:12px;color:#1f2d3d;margin:28px}h2{font-size:17px;margin:0 0 2px}h3{font-size:13px;margin:0 0 14px;color:#526484;font-weight:normal}
      p{line-height:1.5}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #c9d3df;padding:6px;vertical-align:top}th{background:#eef3f9;text-align:left}
      .sig{margin-top:50px;display:flex;justify-content:space-between}</style></head><body>`
      + `<h2>${esc(t("Department of Sericulture, Government of Karnataka"))}</h2><h3>${esc(t("Notice to adjoining land owners - proposed site inspection"))}</h3>`
      + `<p>${esc(t("The site inspection for"))} <b>${esc(n.subSchemeName || "-")}</b> ${esc(t("applied by"))} <b>${esc(n.applicantName || "-")}</b> `
      + `(${esc(t("ARN"))} ${esc(n.arn || "-")}) ${esc(t("at"))} <b>${esc(n.siteDescription || "-")}</b> ${esc(t("is proposed on"))} <b>${esc(showDate(n.proposedInspectionAt))}</b>. `
      + `${esc(t("As registered sericulturists owning adjoining land, you may be present at the inspection."))}</p>`
      + (n.recipients?.length ? `<table><thead><tr><th>#</th><th>${esc(t("Name"))}</th><th>FRUITS ID</th><th>${esc(t("Survey no."))}</th><th>${esc(t("Adjoins as"))}</th><th>${esc(t("Mobile"))}</th><th>${esc(t("Signature / acknowledgement"))}</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<p><i>${esc(t("No registered sericulturist adjoins the parcel."))} ${esc(n.remarks || "")}</i></p>`)
      + (n.remarks && n.recipients?.length ? `<p>${esc(t("Remarks"))}: ${esc(n.remarks)}</p>` : "")
      + `<div class="sig"><div>${esc(t("Date"))}: ${esc(showDate(n.createdDate))}</div><div>${esc(t("Inspecting officer"))}: ${esc(n.createdByUsername || "")}</div></div>`
      + `<script>window.onload=function(){window.print();}</script></body></html>`);
    w.document.close();
  };

  if (error) return null;
  if (!data || ((data.parcels || []).length === 0)) return null;

  return (
    <div className="nbn">
      <style>{styles}</style>
      <div className="nbn-head">
        <div>
          <b><Icon name="users" /> {t("Notice to adjoining sericulturists")}</b>
          <small>{t("Registered farmers with land on the same or adjoining survey number are informed of the proposed site inspection.")}</small>
        </div>
        <div className="d-flex gap-2 align-items-center">
          {data.required
            ? <span className="nbn-pill bad">{t("Required before the case can leave pre-inspection")}</span>
            : data.notices?.length ? <span className="nbn-pill ok">{t("Notice recorded")}</span> : null}
          {data.canNotify && !open && (
            <Button size="sm" variant="outline-primary" onClick={() => setOpen(true)}>
              <Icon name="send" /><span>{data.notices?.length ? t("Send another notice") : t("Prepare notice")}</span>
            </Button>
          )}
        </div>
      </div>
      <div className="nbn-body">
        {open && data.canNotify && (
          <>
            {suggestions.map(({ parcel, rows }) => (
              <div key={parcel.parcelId}>
                <div className="nbn-grp">{t("Survey No.")} {parcel.surveyNumber || "-"}{parcel.hissa ? `/${parcel.hissa}` : ""}{parcel.villageName ? ` · ${parcel.villageName}` : ""}</div>
                {!parcel.villageResolved && <div className="small text-warning mb-2">{t("The village of this parcel could not be matched, so no suggestion is possible. Add the adjoining owners by FRUITS ID.")}</div>}
                {parcel.villageResolved && rows.length === 0 && <div className="small text-soft mb-2">{t("No other registered sericulturist on this or the adjoining survey number.")}</div>}
                {rows.map((s) => (
                  <label key={s.farmerId} className={`nbn-row ${selected[s.farmerId] ? "" : "off"}`}>
                    <Form.Check type="checkbox" checked={!!selected[s.farmerId]} onChange={() => setSelected({ ...selected, [s.farmerId]: !selected[s.farmerId] })} />
                    <div className="who"><b>{s.farmerName}</b><span>{s.fruitsId} · {t("Sy.")} {s.adjoiningSurvey} · {s.mobile || t("no mobile")}</span></div>
                    <span className="nbn-pill info">{t(RELATION[s.relation] || s.relation)}</span>
                  </label>
                ))}
              </div>
            ))}
            {added.length > 0 && <div className="nbn-grp">{t("Added by you")}</div>}
            {added.map((a) => (
              <div key={a.farmerId} className="nbn-row">
                <div className="who"><b>{a.farmerName}</b><span>{a.fruitsId} · {a.mobile || t("no mobile")}</span></div>
                <Button size="sm" variant="outline-danger" onClick={() => setAdded(added.filter((x) => x.farmerId !== a.farmerId))}><Icon name="trash" /></Button>
              </div>
            ))}
            <div className="nbn-form">
              <div>
                <Form.Label>{t("Add an adjoining owner (FRUITS ID)")}</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control value={fruits} onChange={(e) => setFruits(e.target.value)} placeholder="FID..." />
                  <Button variant="outline-primary" onClick={search}><Icon name="search" /></Button>
                </div>
                {found.map((f) => (
                  <div key={f.farmerId} className="nbn-row mt-1">
                    <div className="who"><b>{f.farmerName}</b><span>{f.fruitsId} · {f.mobile || t("no mobile")}</span></div>
                    <Button size="sm" variant="primary" onClick={() => addFarmer(f)}><Icon name="plus" /></Button>
                  </div>
                ))}
              </div>
              <div>
                <Form.Label>{t("Proposed inspection date and time")} <span className="text-danger">*</span></Form.Label>
                <Form.Control type="datetime-local" value={proposedAt} onChange={(e) => setProposedAt(e.target.value)} />
              </div>
              <div>
                <Form.Label>{t("Remarks")}{chosen.length === 0 ? " *" : ""}</Form.Label>
                <Form.Control as="textarea" rows={2} maxLength={900} value={remarks} onChange={(e) => setRemarks(e.target.value)}
                  placeholder={chosen.length === 0 ? t("Required when no adjoining sericulturist is notified") : ""} />
              </div>
            </div>
            <div className="d-flex gap-2 mt-3 flex-wrap align-items-center">
              <Button variant="primary" disabled={busy} onClick={send}>
                {busy ? <Spinner size="sm" /> : <Icon name="send" />}<span>{t("Send notice")} ({chosen.length})</span>
              </Button>
              {!data.required && <Button variant="light" onClick={() => setOpen(false)}>{t("Cancel")}</Button>}
              {!data.smsActive && <span className="nbn-pill warn">{t("SMS not configured - print the notice")}</span>}
            </div>
          </>
        )}

        {(data.notices || []).map((n) => (
          <div key={n.id} className="nbn-notice mt-2">
            <div className="top">
              <div>
                <b>{t("Inspection on")} {showDate(n.proposedInspectionAt)}</b>
                <div className="text-soft small">{n.siteDescription} · {t("sent by")} {n.createdByUsername || "-"} · {showDate(n.createdDate)}</div>
              </div>
              <Button size="sm" variant="outline-primary" onClick={() => print(n)}><Icon name="printer" /><span>{t("Print notice")}</span></Button>
            </div>
            {n.recipients?.length ? (
              <div className="table-responsive">
                <table className="nbn-table">
                  <thead><tr><th>{t("Farmer")}</th><th>{t("Survey no.")}</th><th>{t("Adjoins as")}</th><th>SMS</th></tr></thead>
                  <tbody>
                    {n.recipients.map((r) => {
                      const s = SMS[r.smsStatus] || { label: r.smsStatus || "-", tone: "info" };
                      return (
                        <tr key={r.farmerId}>
                          <td><b>{r.farmerName}</b><div className="text-soft">{r.fruitsId} · {r.mobileNumber || t("no mobile")}</div></td>
                          <td>{r.adjoiningSurvey || "-"}</td>
                          <td>{t(RELATION[r.relation] || r.relation)}</td>
                          <td><span className={`nbn-pill ${s.tone}`}>{t(s.label)}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="small text-soft mt-1">{t("No adjoining registered sericulturist")}{n.remarks ? ` - ${n.remarks}` : ""}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default NeighbourNotice;
