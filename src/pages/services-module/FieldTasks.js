import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Icon } from "../../components";
import api from "../../services/auth/api";
import { refreshMyTasksAlert } from "../../layout/default/Header/MyTasksAlert";

// SV-005: a TSC user assigns an inspection / task to a field officer of the same TSC (or a direct report); the officer
// sees it in-app ("N new tasks" in the header + My tasks), acknowledges, starts, completes (with outcome) or returns it
// (with reason); the assigner tracks it and can cancel. Every status change is kept as a timeline.
// Backend: master-data /v1/field-task/*

const baseURL = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const swalClass = { popup: "ftk-swal-popup", title: "ftk-swal-title", confirmButton: "ftk-swal-confirm", cancelButton: "ftk-swal-cancel" };
const swal = (o) => Swal.fire({ buttonsStyling: false, customClass: swalClass, ...o });

const TYPES = { INSPECTION: "Inspection", FIELD_VISIT: "Field visit", VERIFICATION: "Verification", OTHER: "Other" };
const STATUS = {
  ASSIGNED: { label: "New", tone: "new" },
  ACKNOWLEDGED: { label: "Acknowledged", tone: "ack" },
  IN_PROGRESS: { label: "In progress", tone: "prog" },
  COMPLETED: { label: "Completed", tone: "done" },
  RETURNED: { label: "Returned", tone: "ret" },
  CANCELLED: { label: "Cancelled", tone: "can" },
};
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dmy = (iso) => {
  if (!iso) return "-";
  const [y, m, d] = String(iso).substring(0, 10).split("-");
  const time = String(iso).length > 15 ? ` ${String(iso).substring(11, 16)}` : "";
  return d && m && y ? `${d}-${m}-${y}${time}` : iso;
};
const emptyTask = { assignedTo: "", taskType: "INSPECTION", title: "", description: "", fruitsId: "", reference: "", priority: "NORMAL", dueDate: "" };

const styles = `
  .ftk { --ftk-primary:#1e67a8; --ftk-ink:#1f2d3d; --ftk-muted:#6b7a8c; --ftk-line:#e3eaf3; --ftk-soft:#f4f8fd; }
  .ftk-hero { position:relative; overflow:hidden; display:flex; flex-wrap:wrap; align-items:center; gap:18px; padding:20px 24px; border-radius:16px; margin-bottom:14px;
              background:linear-gradient(120deg,#174f86 0%,#1e67a8 45%,#3b8dd6 100%); box-shadow:0 8px 24px rgba(23,79,134,.28); }
  .ftk-hero:after { content:""; position:absolute; right:-60px; top:-80px; width:260px; height:260px; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.18),rgba(255,255,255,0) 70%); }
  .ftk-hero-icon { width:56px; height:56px; border-radius:14px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.28); color:#fff; font-size:1.7rem; flex-shrink:0; }
  .ftk-hero h2 { color:#fff !important; margin:0; font-size:1.4rem; font-weight:800; }
  .ftk-hero p { color:#dceafa; margin:4px 0 0; font-size:.88rem; }
  .ftk-card { background:#fff; border-radius:16px; box-shadow:0 4px 20px rgba(16,42,77,.10); overflow:hidden; }
  .ftk-tabs { display:flex; gap:6px; padding:14px 18px 0; border-bottom:1px solid var(--ftk-line); background:#fbfdff; flex-wrap:wrap; }
  .ftk-tab { border:none; background:transparent; padding:10px 16px 12px; font-weight:700; color:var(--ftk-muted); font-size:.92rem; border-bottom:3px solid transparent; display:flex; align-items:center; gap:8px; }
  .ftk-tab.active { color:var(--ftk-primary); border-bottom-color:var(--ftk-primary); }
  .ftk-tab .cnt { background:#c43257; color:#fff; border-radius:99px; padding:0 7px; font-size:.72rem; }
  .ftk-body { padding:20px 22px 24px; }
  .ftk .form-label { font-size:.78rem; font-weight:700; color:#4a5568; text-transform:uppercase; letter-spacing:.03em; }
  .ftk .form-control, .ftk .form-select { border-radius:10px; border-color:#d5dfeb; min-height:42px; }
  .ftk-btn { border-radius:10px !important; font-weight:700 !important; min-height:42px; display:inline-flex !important; align-items:center; justify-content:center; gap:6px; }
  .ftk-btn-primary { background:linear-gradient(90deg,#1e67a8,#3b8dd6) !important; border:none !important; color:#fff !important; }
  .ftk-chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px; }
  .ftk-chip { border:1px solid #d5dfeb; background:#fff; color:#4a5568; border-radius:999px; padding:4px 12px; font-size:.78rem; font-weight:700; }
  .ftk-chip.on { background:#1e67a8; border-color:#1e67a8; color:#fff; }
  .ftk-list { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:12px; }
  .ftk-task { border:1px solid var(--ftk-line); border-radius:14px; padding:14px; background:#fff; display:flex; flex-direction:column; gap:6px; cursor:pointer; transition:box-shadow .15s,border-color .15s; }
  .ftk-task:hover { border-color:#b9d3ee; box-shadow:0 4px 14px rgba(16,42,77,.08); }
  .ftk-task.new { border-left:4px solid #c43257; }
  .ftk-task .top { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .ftk-task .no { font-size:.72rem; color:var(--ftk-muted); font-weight:700; margin-left:auto; }
  .ftk-task .ttl { font-weight:800; color:var(--ftk-ink); }
  .ftk-task .ln { font-size:.8rem; color:#4a5568; display:flex; gap:6px; align-items:flex-start; }
  .ftk-task .ln .icon { color:#8aa4c0; margin-top:2px; }
  .ftk-badge { border-radius:999px; padding:2px 9px; font-size:.7rem; font-weight:800; white-space:nowrap; }
  .ftk-badge.new { background:#fdecf0; color:#c43257; } .ftk-badge.ack { background:#eef6ff; color:#1e67a8; }
  .ftk-badge.prog { background:#fff4e5; color:#b26a00; } .ftk-badge.done { background:#e7f7ee; color:#18794e; }
  .ftk-badge.ret { background:#f1edfd; color:#6b4bc4; } .ftk-badge.can { background:#f0f2f5; color:#6b7a8c; }
  .ftk-badge.type { background:#eef3f9; color:#4a5568; } .ftk-badge.high { background:#c43257; color:#fff; }
  .ftk-badge.over { background:#fff1d6; color:#a15c00; }
  .ftk-empty { text-align:center; padding:32px 16px; color:var(--ftk-muted); }
  .ftk-empty .icon { font-size:1.8rem; color:var(--ftk-primary); }
  .ftk-off { display:flex; justify-content:space-between; gap:8px; }
  .ftk-modal .modal-content { border:none; border-radius:16px; overflow:hidden; }
  .ftk-modal .modal-header { background:linear-gradient(90deg,#174f86,#3b8dd6); border:none; }
  .ftk-modal .modal-title { color:#fff; font-weight:800; font-size:1rem; }
  .ftk-modal .btn-close { filter:invert(1) grayscale(1) brightness(2); }
  .ftk-kv { display:grid; grid-template-columns:130px 1fr; gap:4px 10px; font-size:.85rem; margin-bottom:12px; }
  .ftk-kv span { color:var(--ftk-muted); } .ftk-kv b { color:var(--ftk-ink); word-break:break-word; }
  .ftk-tl { border-left:2px solid var(--ftk-line); margin-left:6px; padding-left:14px; }
  .ftk-tl div { position:relative; font-size:.8rem; color:#4a5568; margin-bottom:8px; }
  .ftk-tl div:before { content:""; position:absolute; left:-20px; top:4px; width:10px; height:10px; border-radius:50%; background:#3b8dd6; }
  .ftk-tl b { color:var(--ftk-ink); }
  .ftk-acts { display:flex; gap:8px; flex-wrap:wrap; }
  .ftk-swal-popup { border-radius:16px !important; } .ftk-swal-title { font-size:1.1rem !important; font-weight:800 !important; }
  .ftk-swal-confirm { background:linear-gradient(90deg,#1e67a8,#3b8dd6); color:#fff; border:none; border-radius:10px; padding:9px 24px; font-weight:700; margin:0 6px; }
  .ftk-swal-cancel { background:#fff; color:#4a5568; border:1px solid #d5dfeb; border-radius:10px; padding:9px 22px; font-weight:700; margin:0 6px; }
  @media (max-width:576px) { .ftk-body { padding:16px 14px; } .ftk-kv { grid-template-columns:1fr; } }
`;

const isError = (res) => res.data?.content?.error === true;
const errorText = (res) => res.data?.content?.error_description || res.data?.errorMessages?.[0];

function TaskCard({ task, mine, onOpen, t }) {
  const st = STATUS[task.status] || { label: task.status, tone: "can" };
  return (
    <div className={`ftk-task ${mine && task.status === "ASSIGNED" ? "new" : ""}`} onClick={() => onOpen(task)} role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen(task); }}>
      <div className="top">
        <span className={`ftk-badge ${st.tone}`}>{t(st.label)}</span>
        <span className="ftk-badge type">{t(TYPES[task.taskType] || task.taskType)}</span>
        {task.priority === "HIGH" && <span className="ftk-badge high">{t("High")}</span>}
        {task.overdue && <span className="ftk-badge over">{t("Overdue")}</span>}
        <span className="no">{task.taskNo}</span>
      </div>
      <div className="ttl">{task.title}</div>
      {task.fruitsId && <div className="ln"><Icon name="user" /> {task.farmerName || "-"} · {task.fruitsId}</div>}
      <div className="ln"><Icon name="calendar" /> {t("Due")} {task.dueDate ? dmy(task.dueDate) : t("no date")}</div>
      <div className="ln"><Icon name="users" /> {mine ? `${t("From")} ${task.assignedByName || "-"}` : `${t("To")} ${task.assignedToName || "-"}${task.assignedToDesignation ? ` (${task.assignedToDesignation})` : ""}`}</div>
    </div>
  );
}

function FieldTasks() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  // The tab lives in the URL (?tab=my|assign|sent) so the header "New tasks" pill always lands on My tasks.
  const tabParam = new URLSearchParams(location.search).get("tab");
  const tab = ["my", "assign", "sent"].includes(tabParam) ? tabParam : "my";
  const setTab = (k) => navigate(`${location.pathname}?tab=${k}`, { replace: true });
  const [status, setStatus] = useState("OPEN");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState({ newTasks: 0 });
  const [officers, setOfficers] = useState(null);
  const [form, setForm] = useState(emptyTask);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(null); // task detail
  const [acting, setActing] = useState(false);

  const loadCounts = () => api.get(baseURL + "field-task/my/counts").then((r) => setCounts(r.data?.content || { newTasks: 0 })).catch(() => {});
  const loadTasks = (which = tab, st = status) => {
    if (which === "assign") return;
    setLoading(true);
    api.get(baseURL + (which === "my" ? "field-task/my" : "field-task/assigned-by-me"), { params: { status: st } })
      .then((r) => setTasks(Array.isArray(r.data?.content) ? r.data.content : []))
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  };
  const loadOfficers = () => api.get(baseURL + "field-task/officers").then((r) => setOfficers(r.data?.content || { officers: [] })).catch(() => setOfficers({ officers: [] }));

  useEffect(() => { loadCounts(); }, []);
  useEffect(() => {
    if (tab === "assign") { if (!officers) loadOfficers(); } else loadTasks(tab, status);
  }, [tab, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (e) => { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); setErrors((x) => ({ ...x, [name]: undefined })); };

  const assign = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.assignedTo) er.assignedTo = t("Select the field officer");
    if (!form.title.trim()) er.title = t("Enter the task title");
    if (form.dueDate && form.dueDate < todayIso()) er.dueDate = t("Due date cannot be in the past");
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const res = await api.post(baseURL + "field-task/assign", { ...form, assignedTo: Number(form.assignedTo), dueDate: form.dueDate || null });
      if (isError(res)) { swal({ icon: "warning", title: t("Not assigned"), text: errorText(res) }); return; }
      const task = res.data?.content;
      setForm(emptyTask);
      loadOfficers();
      swal({ icon: "success", title: t("Task assigned"), text: `${task?.taskNo} - ${t("the officer is notified in e-Reshme")}` });
    } catch {
      swal({ icon: "error", title: t("Not assigned"), text: t("Something went wrong!") });
    } finally {
      setSaving(false);
    }
  };

  const openTask = (task) => {
    api.get(baseURL + `field-task/${task.id}`)
      .then((r) => { if (isError(r)) swal({ icon: "warning", title: errorText(r) }); else setOpen(r.data?.content); })
      .catch(() => swal({ icon: "error", title: t("Task could not be loaded") }));
  };

  const act = async (action) => {
    let remarks = null;
    if (action === "COMPLETE" || action === "RETURN") {
      const ans = await swal({
        title: action === "COMPLETE" ? t("Complete the task") : t("Return the task"),
        input: "textarea", inputPlaceholder: action === "COMPLETE" ? t("What was done / the outcome") : t("Reason for returning"),
        inputAttributes: { maxlength: 1000 }, showCancelButton: true, confirmButtonText: t("Submit"), cancelButtonText: t("Cancel"),
        inputValidator: (v) => (!v || !v.trim() ? t("This is required") : undefined),
      });
      if (!ans.isConfirmed) return;
      remarks = ans.value;
    } else if (action === "CANCEL") {
      const ans = await swal({ icon: "warning", title: t("Cancel this task?"), showCancelButton: true, confirmButtonText: t("Cancel task"), cancelButtonText: t("Keep") });
      if (!ans.isConfirmed) return;
    }
    setActing(true);
    try {
      const res = await api.post(baseURL + `field-task/${open.id}/action`, { action, remarks });
      if (isError(res)) { swal({ icon: "warning", title: t("Not done"), text: errorText(res) }); return; }
      refreshMyTasksAlert();
      loadCounts();
      loadTasks();
      openTask(open);
    } catch {
      swal({ icon: "error", title: t("Not done"), text: t("Something went wrong!") });
    } finally {
      setActing(false);
    }
  };

  const mineOpen = open && tab === "my";
  const officerList = useMemo(() => officers?.officers || [], [officers]);
  const selectedOfficer = useMemo(() => officerList.find((o) => String(o.userMasterId) === String(form.assignedTo)), [officerList, form.assignedTo]);

  return (
    <Layout title={t("Field Tasks")}>
      <style>{styles}</style>
      <div className="ftk">
        <Block.Head>
          <div className="ftk-hero">
            <div className="ftk-hero-icon"><Icon name="clipboard" /></div>
            <div style={{ flex: "1 1 320px", position: "relative", zIndex: 1 }}>
              <h2>{t("Field Tasks")}</h2>
              <p>{t("Assign inspections / tasks to field officers of your TSC and track them until they are done.")}</p>
            </div>
          </div>
        </Block.Head>
        <Block>
          <div className="ftk-card">
            <div className="ftk-tabs">
              <button type="button" className={`ftk-tab ${tab === "my" ? "active" : ""}`} onClick={() => setTab("my")}>
                <Icon name="inbox" /> {t("My tasks")} {counts.newTasks > 0 && <span className="cnt">{counts.newTasks}</span>}
              </button>
              <button type="button" className={`ftk-tab ${tab === "assign" ? "active" : ""}`} onClick={() => setTab("assign")}><Icon name="send" /> {t("Assign task")}</button>
              <button type="button" className={`ftk-tab ${tab === "sent" ? "active" : ""}`} onClick={() => setTab("sent")}><Icon name="list" /> {t("Assigned by me")}</button>
            </div>
            <div className="ftk-body">
              {(tab === "my" || tab === "sent") && (
                <>
                  <div className="ftk-chips">
                    {[["OPEN", "Open"], ["OVERDUE", "Overdue"], ["COMPLETED", "Completed"], ["RETURNED", "Returned"], ["CANCELLED", "Cancelled"], ["ALL", "All"]].map(([k, l]) => (
                      <button type="button" key={k} className={`ftk-chip ${status === k ? "on" : ""}`} onClick={() => setStatus(k)}>{t(l)}</button>
                    ))}
                  </div>
                  {loading ? <div className="ftk-empty"><Spinner /></div> : tasks.length === 0 ? (
                    <div className="ftk-empty"><Icon name="inbox" /><p className="mt-2 mb-0">{tab === "my" ? t("No tasks here.") : t("You have not assigned tasks in this status.")}</p></div>
                  ) : (
                    <div className="ftk-list">{tasks.map((x) => <TaskCard key={x.id} task={x} mine={tab === "my"} onOpen={openTask} t={t} />)}</div>
                  )}
                </>
              )}

              {tab === "assign" && (
                !officers ? <div className="ftk-empty"><Spinner /></div> : officerList.length === 0 ? (
                  <div className="ftk-empty"><Icon name="users" /><p className="mt-2 mb-0">{t("No field officers found in your TSC or reporting to you.")}</p></div>
                ) : (
                  <Form noValidate onSubmit={assign}>
                    <div className="mb-3" style={{ fontSize: ".85rem", color: "#4a5568" }}><Icon name="building" /> {t("TSC")}: <b>{officers.tscName || "-"}</b> · {officerList.length} {t("officers")}</div>
                    <Row className="g-3">
                      <Col md={6}>
                        <Form.Label>{t("Field officer")} <span className="text-danger">*</span></Form.Label>
                        <Form.Select name="assignedTo" value={form.assignedTo} onChange={set} isInvalid={!!errors.assignedTo}>
                          <option value="">{t("Select")}</option>
                          {officerList.map((o) => (
                            <option key={o.userMasterId} value={o.userMasterId}>{o.name || o.username}{o.designation ? ` - ${o.designation}` : ""}{o.openTasks ? ` (${o.openTasks} ${t("open")})` : ""}</option>
                          ))}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">{errors.assignedTo}</Form.Control.Feedback>
                        {selectedOfficer && <Form.Text muted>{selectedOfficer.username}{selectedOfficer.phone ? ` · ${selectedOfficer.phone}` : ""}{selectedOfficer.sameTsc ? "" : ` · ${t("reports to you")}`}</Form.Text>}
                      </Col>
                      <Col md={3}>
                        <Form.Label>{t("Task type")}</Form.Label>
                        <Form.Select name="taskType" value={form.taskType} onChange={set}>
                          {Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}
                        </Form.Select>
                      </Col>
                      <Col md={3}>
                        <Form.Label>{t("Priority")}</Form.Label>
                        <Form.Select name="priority" value={form.priority} onChange={set}>
                          <option value="NORMAL">{t("Normal")}</option><option value="HIGH">{t("High")}</option>
                        </Form.Select>
                      </Col>
                      <Col md={8}>
                        <Form.Label>{t("Task")} <span className="text-danger">*</span></Form.Label>
                        <Form.Control name="title" value={form.title} onChange={set} maxLength={200} isInvalid={!!errors.title} placeholder={t("e.g. Inspect mulberry garden before sanction")} />
                        <Form.Control.Feedback type="invalid">{errors.title}</Form.Control.Feedback>
                      </Col>
                      <Col md={4}>
                        <Form.Label>{t("Due date")}</Form.Label>
                        <Form.Control type="date" name="dueDate" min={todayIso()} value={form.dueDate} onChange={set} isInvalid={!!errors.dueDate} />
                        <Form.Control.Feedback type="invalid">{errors.dueDate}</Form.Control.Feedback>
                      </Col>
                      <Col md={6}>
                        <Form.Label>{t("Farmer FRUITS ID (optional)")}</Form.Label>
                        <Form.Control name="fruitsId" value={form.fruitsId} onChange={set} maxLength={30} placeholder="FID..." />
                      </Col>
                      <Col md={6}>
                        <Form.Label>{t("Reference (optional)")}</Form.Label>
                        <Form.Control name="reference" value={form.reference} onChange={set} maxLength={100} placeholder={t("ARN / application / lot no.")} />
                      </Col>
                      <Col md={12}>
                        <Form.Label>{t("Details")}</Form.Label>
                        <Form.Control as="textarea" rows={3} name="description" value={form.description} onChange={set} maxLength={1000} />
                      </Col>
                    </Row>
                    <div className="d-flex justify-content-end mt-3">
                      <Button type="submit" disabled={saving} className="ftk-btn ftk-btn-primary px-4">{saving ? <Spinner size="sm" /> : <Icon name="send" />} <span>{t("Assign task")}</span></Button>
                    </div>
                  </Form>
                )
              )}
            </div>
          </div>
        </Block>
      </div>

      <Modal show={!!open} onHide={() => !acting && setOpen(null)} size="lg" centered className="ftk-modal">
        <Modal.Header closeButton><Modal.Title>{open?.taskNo} · {open?.title}</Modal.Title></Modal.Header>
        <Modal.Body>
          {open && (
            <>
              <div className="ftk-kv">
                <span>{t("Status")}</span><b><span className={`ftk-badge ${(STATUS[open.status] || {}).tone}`}>{t((STATUS[open.status] || {}).label || open.status)}</span>{open.overdue && <span className="ftk-badge over ms-1">{t("Overdue")}</span>}</b>
                <span>{t("Type / priority")}</span><b>{t(TYPES[open.taskType] || open.taskType)} · {open.priority === "HIGH" ? t("High") : t("Normal")}</b>
                <span>{t("Assigned by")}</span><b>{open.assignedByName || "-"} · {dmy(open.createdOn)}</b>
                <span>{t("Assigned to")}</span><b>{open.assignedToName || "-"}{open.assignedToDesignation ? ` (${open.assignedToDesignation})` : ""}</b>
                <span>{t("Due date")}</span><b>{open.dueDate ? dmy(open.dueDate) : "-"}</b>
                {open.fruitsId && <><span>{t("Farmer")}</span><b>{open.farmerName || "-"} · {open.fruitsId}</b></>}
                {open.reference && <><span>{t("Reference")}</span><b>{open.reference}</b></>}
                {open.description && <><span>{t("Details")}</span><b>{open.description}</b></>}
                {open.outcomeRemarks && <><span>{t("Outcome / reason")}</span><b>{open.outcomeRemarks}</b></>}
              </div>
              <div style={{ fontWeight: 800, fontSize: ".85rem", marginBottom: 8 }}>{t("Timeline")}</div>
              <div className="ftk-tl">
                {(open.events || []).map((ev, i) => (
                  <div key={i}><b>{t((STATUS[ev.to] || {}).label || ev.to)}</b> · {dmy(ev.on)} · {ev.by || "-"}{ev.remarks ? ` - ${ev.remarks}` : ""}</div>
                ))}
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <div className="ftk-acts">
            {mineOpen && open.status === "ASSIGNED" && <Button variant="primary" disabled={acting} onClick={() => act("ACKNOWLEDGE")}><Icon name="check" /> {t("Acknowledge")}</Button>}
            {mineOpen && ["ASSIGNED", "ACKNOWLEDGED"].includes(open.status) && <Button variant="outline-primary" disabled={acting} onClick={() => act("START")}><Icon name="play" /> {t("Start")}</Button>}
            {mineOpen && ["ASSIGNED", "ACKNOWLEDGED", "IN_PROGRESS"].includes(open.status) && <Button variant="success" disabled={acting} onClick={() => act("COMPLETE")}><Icon name="check-circle" /> {t("Complete")}</Button>}
            {mineOpen && ["ASSIGNED", "ACKNOWLEDGED", "IN_PROGRESS"].includes(open.status) && <Button variant="outline-secondary" disabled={acting} onClick={() => act("RETURN")}><Icon name="undo" /> {t("Return")}</Button>}
            {!mineOpen && open && ["ASSIGNED", "ACKNOWLEDGED", "IN_PROGRESS"].includes(open.status) && <Button variant="outline-danger" disabled={acting} onClick={() => act("CANCEL")}><Icon name="cross-circle" /> {t("Cancel task")}</Button>}
            <Button variant="light" onClick={() => setOpen(null)} disabled={acting}>{t("Close")}</Button>
          </div>
        </Modal.Footer>
      </Modal>
    </Layout>
  );
}

export default FieldTasks;
