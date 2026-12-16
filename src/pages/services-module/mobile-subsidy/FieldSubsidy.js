import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Form, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import { BASE, STATUS, errorText, esc, fmt, isError, mapLink, styles, swal, useClearFixedHeader } from "./mobileSubsidyUi";
import { QUEUE_EVENT, discard, enqueue, listQueued, newClientRef, syncQueued } from "./mobileSubsidyQueue";

// SV-012: field officer page (phone-first). Look up the farmer / reeler by FRUITS ID, pick an eligible subsidy and
// start the case with the GPS position. The case is kept on the phone first and synced to e-Reshme (now, or when the
// network is back); it gets a reference (MSC...) and appears for the TSC in "Mobile Subsidy Cases".

const initials = (n = "") => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

function FieldSubsidy() {
  const { t } = useTranslation();
  const headerGapRef = useClearFixedHeader();
  const [tab, setTab] = useState("new");
  const [online, setOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState([]);
  const [syncing, setSyncing] = useState(false);

  const [fruitsId, setFruitsId] = useState("");
  const [looking, setLooking] = useState(false);
  const [found, setFound] = useState(null);
  const [choice, setChoice] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [gps, setGps] = useState({ state: "idle" });
  const [starting, setStarting] = useState(false);

  const [mine, setMine] = useState(null);

  const loadQueue = useCallback(() => listQueued().then(setQueue).catch(() => setQueue([])), []);
  const loadMine = useCallback(() => {
    if (!navigator.onLine) return;
    api.get(BASE + "cases/mine").then((r) => setMine(Array.isArray(r.data?.content) ? r.data.content : [])).catch(() => {});
  }, []);

  const sync = useCallback(async (quiet) => {
    if (!navigator.onLine) return [];
    setSyncing(true);
    try {
      const res = await syncQueued();
      if (!quiet && res.length) {
        const ok = res.filter((r) => r.status === "CREATED" || r.status === "ALREADY_SYNCED").length;
        const bad = res.filter((r) => r.status === "REJECTED").length;
        swal({ icon: bad ? "warning" : "success", title: t("Sync complete"), text: `${ok} ${t("sent to TSC")}${bad ? `, ${bad} ${t("not accepted - see the reason")}` : ""}` });
      }
      loadMine();
      return res;
    } catch (e) {
      if (!quiet) swal({ icon: "error", title: t("Could not sync now"), text: t("The cases stay on this phone and will be sent later.") });
      return [];
    } finally {
      setSyncing(false);
      loadQueue();
    }
  }, [loadMine, loadQueue, t]);

  useEffect(() => {
    loadQueue();
    loadMine();
    sync(true);
    const on = () => { setOnline(true); sync(true); };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener(QUEUE_EVENT, loadQueue);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); window.removeEventListener(QUEUE_EVENT, loadQueue); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const locate = () => {
    if (!navigator.geolocation) { setGps({ state: "unavailable" }); return; }
    setGps({ state: "busy" });
    navigator.geolocation.getCurrentPosition(
      (p) => setGps({ state: "ok", latitude: p.coords.latitude, longitude: p.coords.longitude, accuracyM: p.coords.accuracy }),
      (e) => setGps({ state: e.code === 1 ? "denied" : "unavailable" }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }
    );
  };

  const lookup = async (e) => {
    e && e.preventDefault();
    const fid = fruitsId.trim().toUpperCase();
    if (!fid) return;
    if (!navigator.onLine) { swal({ icon: "info", title: t("You are offline"), text: t("Looking up the farmer needs the network. Cases already started will sync when you are back online.") }); return; }
    setLooking(true);
    setFound(null);
    setChoice(null);
    setShowAll(false);
    try {
      const r = await api.get(BASE + "beneficiary", { params: { fruitsId: fid } });
      if (isError(r)) { swal({ icon: "warning", title: t("Not found"), text: errorText(r) }); return; }
      setFound(r.data.content);
      if (gps.state === "idle") locate();
    } catch {
      swal({ icon: "error", title: t("Could not look up"), text: t("Something went wrong!") });
    } finally {
      setLooking(false);
    }
  };

  const eligible = useMemo(() => (found?.options || []).filter((o) => o.eligible), [found]);
  const notEligible = useMemo(() => (found?.options || []).filter((o) => !o.eligible), [found]);
  const key = (o) => `${o.subSchemeId}-${o.componentId || 0}`;

  const start = async () => {
    if (!choice || !found) return;
    const ben = found.beneficiary;
    const label = `${choice.subSchemeName}${choice.componentName ? ` · ${choice.componentName}` : ""}`;
    const ok = await swal({
      icon: "question", title: t("Start this subsidy case?"),
      html: `<b>${esc(ben.name)}</b> (${esc(ben.fruitsId)})<br/>${esc(label)}`,
      showCancelButton: true, confirmButtonText: t("Start case"), cancelButtonText: t("Cancel"),
    });
    if (!ok.isConfirmed) return;
    setStarting(true);
    const item = {
      clientRef: newClientRef(), fruitsId: ben.fruitsId, beneficiaryName: ben.name, label,
      schemeId: choice.schemeId, subSchemeId: choice.subSchemeId, componentId: choice.componentId || null,
      latitude: gps.state === "ok" ? gps.latitude : null, longitude: gps.state === "ok" ? gps.longitude : null,
      accuracyM: gps.state === "ok" ? gps.accuracyM : null, capturedAt: new Date().toISOString(), remarks: remarks.trim() || null,
    };
    try {
      await enqueue(item);
    } catch (err) {
      setStarting(false);
      swal({ icon: "error", title: t("Could not save on this phone"), text: err.message });
      return;
    }
    const res = navigator.onLine ? await sync(true) : [];
    setStarting(false);
    const mineRes = res.find((x) => x.clientRef === item.clientRef);
    if (mineRes && (mineRes.status === "CREATED" || mineRes.status === "ALREADY_SYNCED")) {
      swal({ icon: "success", title: t("Case started"), html: `${esc(t("Reference"))}<br/><span class="msc-ref">${esc(mineRes.referenceNo)}</span><br/><small>${esc(mineRes.message)}</small>` });
    } else if (mineRes && mineRes.status === "REJECTED") {
      swal({ icon: "warning", title: t("Not accepted"), text: mineRes.message });
    } else {
      swal({ icon: "info", title: t("Saved on this phone"), text: t("It will be sent to the TSC automatically when the network is available. You get the reference then.") });
    }
    setFound(null); setChoice(null); setFruitsId(""); setRemarks("");
  };

  const pendingCount = queue.filter((q) => q.state === "PENDING").length;

  const optionCard = (o, enabled) => (
    <button type="button" key={key(o)} className={`msc-opt ${enabled ? (choice && key(choice) === key(o) ? "on" : "") : "off"}`}
      onClick={() => enabled && setChoice(o)} disabled={!enabled}>
      <span className="radio" />
      <span>
        <div className="t1">{o.subSchemeName}</div>
        <div className="t2">{o.schemeName}{o.componentName ? ` · ${o.componentName}` : ""}</div>
        {!enabled && <div className="why">{o.reason}</div>}
        {enabled && o.warning && <div className="warn">{o.warning}</div>}
      </span>
    </button>
  );

  return (
    <Layout title={t("Start Subsidy (Mobile)")}>
      <style>{styles}</style>
      <div className="msc" ref={headerGapRef}>
        <div className="msc-hero">
          <div className="msc-hero-icon"><Icon name="mobile" /></div>
          <div style={{ flex: "1 1 220px", position: "relative", zIndex: 1 }}>
            <h2>{t("Start Subsidy")}</h2>
            <p>{t("Start an eligible subsidy for a farmer in the field. It is sent to the TSC for processing.")}</p>
          </div>
          <div className="msc-hero-side">
            <span className={`msc-net ${online ? "" : "off"}`}><Icon name={online ? "wifi" : "wifi-off"} /> {online ? t("Online") : t("Offline")}</span>
            {pendingCount > 0 && (
              <button type="button" className="msc-sync" disabled={!online || syncing} onClick={() => sync(false)}>
                {syncing ? <Spinner size="sm" /> : <Icon name="upload-cloud" />} {pendingCount} {t("to sync")}
              </button>
            )}
          </div>
        </div>

        <div className="msc-card">
          <div className="msc-tabs">
            <button type="button" className={`msc-tab ${tab === "new" ? "active" : ""}`} onClick={() => setTab("new")}><Icon name="plus-circle" /> {t("New case")}</button>
            <button type="button" className={`msc-tab ${tab === "mine" ? "active" : ""}`} onClick={() => { setTab("mine"); loadMine(); }}>
              <Icon name="list" /> {t("My cases")} {queue.length > 0 && <span className="cnt">{queue.length}</span>}
            </button>
          </div>
          <div className="msc-body">
            {tab === "new" && (
              <>
                <div className="msc-step"><span className="n">1</span> {t("Farmer / reeler")}</div>
                <Form onSubmit={lookup} className="msc-search">
                  <Form.Control value={fruitsId} onChange={(e) => setFruitsId(e.target.value)} placeholder={t("FRUITS ID")} maxLength={30} inputMode="text" autoCapitalize="characters" />
                  <Button type="submit" className="msc-btn msc-btn-primary px-3" disabled={looking || !fruitsId.trim()}>{looking ? <Spinner size="sm" /> : <Icon name="search" />}</Button>
                </Form>

                {found && (
                  <>
                    <div className="msc-ben">
                      <div className="av">{initials(found.beneficiary.name)}</div>
                      <div>
                        <b>{found.beneficiary.name || "-"}</b> <span className="msc-badge type">{t(found.beneficiary.type)}</span>
                        <div className="ln">{found.beneficiary.fruitsId}{found.beneficiary.mobile ? ` · ${found.beneficiary.mobile}` : ""}</div>
                        <div className="ln">{[found.beneficiary.village, found.beneficiary.hobli, found.beneficiary.taluk, found.beneficiary.district].filter(Boolean).join(", ") || "-"}</div>
                        <div className="ln">{t("TSC")}: {found.beneficiary.tscName || "-"} · {t("FY")} {found.financialYear}</div>
                      </div>
                    </div>

                    <div className="msc-step"><span className="n">2</span> {t("Eligible subsidy")} ({eligible.length})</div>
                    {eligible.length === 0 ? (
                      <div className="msc-empty"><Icon name="alert-circle" /><p className="mt-2 mb-0">{t("No subsidy can be started for this beneficiary now.")}</p></div>
                    ) : (
                      <div className="msc-opts">{eligible.map((o) => optionCard(o, true))}</div>
                    )}
                    {notEligible.length > 0 && (
                      <>
                        <button type="button" className="msc-more" onClick={() => setShowAll((v) => !v)}>
                          {showAll ? t("Hide") : t("Show")} {notEligible.length} {t("not available now")}
                        </button>
                        {showAll && <div className="msc-opts">{notEligible.map((o) => optionCard(o, false))}</div>}
                      </>
                    )}

                    {choice && (
                      <>
                        <div className="msc-step mt-3"><span className="n">3</span> {t("Location and remarks")}</div>
                        <div className="msc-gps">
                          <Icon name="map-pin" />
                          <span>
                            {gps.state === "ok" && <>{gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)} (±{Math.round(gps.accuracyM)} m)</>}
                            {gps.state === "busy" && t("Getting location...")}
                            {gps.state === "denied" && t("Location permission denied - the case can still be started.")}
                            {gps.state === "unavailable" && t("Location not available - the case can still be started.")}
                            {gps.state === "idle" && t("Location not taken")}
                          </span>
                          <button type="button" onClick={locate} disabled={gps.state === "busy"}><Icon name="navigate" /> {t("Refresh")}</button>
                        </div>
                        <Form.Label>{t("Remarks (optional)")}</Form.Label>
                        <Form.Control as="textarea" rows={2} maxLength={500} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                        <Button type="button" className="msc-btn msc-btn-go mt-3" disabled={starting} onClick={start}>
                          {starting ? <Spinner size="sm" /> : <Icon name="send" />} {t("Start case")}
                        </Button>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {tab === "mine" && (
              <div className="msc-list">
                {queue.map((q) => {
                  const st = q.state === "REJECTED" ? STATUS.REJECTED : STATUS.PENDING;
                  return (
                    <div key={q.clientRef} className="msc-item">
                      <div className="top">
                        <span className={`msc-badge ${st.tone}`}><Icon name={st.icon} /> {q.state === "REJECTED" ? t("Not accepted") : t(st.label)}</span>
                        <span className="when">{fmt(q.capturedAt.replace("T", " "))}</span>
                      </div>
                      <div className="ln"><b>{q.beneficiaryName || "-"}</b> · {q.fruitsId}</div>
                      <div className="ln">{q.label}</div>
                      {q.message && <div className="ln" style={{ color: "#a33d55" }}>{q.message}</div>}
                      {q.state === "REJECTED" && (
                        <div className="acts"><button type="button" className="danger" onClick={() => discard(q.clientRef)}><Icon name="trash" /> {t("Discard")}</button></div>
                      )}
                    </div>
                  );
                })}
                {mine === null && online && <div className="msc-empty"><Spinner /></div>}
                {mine && mine.map((c) => {
                  const st = STATUS[c.status] || STATUS.SUBMITTED;
                  return (
                    <div key={c.id} className="msc-item">
                      <div className="top">
                        <span className="ref">{c.referenceNo}</span>
                        <span className={`msc-badge ${st.tone}`}><Icon name={st.icon} /> {t(st.label)}</span>
                        <span className="when">{fmt(c.capturedAt)}</span>
                      </div>
                      <div className="ln"><b>{c.beneficiaryName || "-"}</b> · {c.fruitsId}</div>
                      <div className="ln">{c.subSchemeName}{c.componentName ? ` · ${c.componentName}` : ""}</div>
                      <div className="ln">{t("TSC")}: {c.tscName || t("not yet routed")}{c.officerName ? ` · ${c.officerName}` : ""}</div>
                      {c.arn && <div className="ln">{t("ARN")}: <b>{c.arn}</b>{c.applicationStage ? ` · ${c.applicationStage}` : ""}</div>}
                      {c.status === "REJECTED" && <div className="ln" style={{ color: "#a33d55" }}>{t("Reason")}: {c.rejectReason || "-"}</div>}
                      {c.latitude != null && <div className="acts"><a href={mapLink(c)} target="_blank" rel="noopener noreferrer"><Icon name="map-pin" /> {t("Map")}</a></div>}
                    </div>
                  );
                })}
                {queue.length === 0 && mine && mine.length === 0 && (
                  <div className="msc-empty"><Icon name="inbox" /><p className="mt-2 mb-0">{t("No cases yet.")}</p></div>
                )}
                {!online && !mine && queue.length === 0 && <div className="msc-empty">{t("You are offline.")}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default FieldSubsidy;
