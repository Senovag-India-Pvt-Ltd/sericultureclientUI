// TG-007: choose how a district target is split to its TSCs, preview the split and apply it.
import { useEffect, useState } from "react";
import { Card, Form, Row, Col, Button } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import api from "../../../services/auth/api";
import {
  baseURLTargetSetting, baseURLMasterData, showError, showSuccess, formatDateTime,
  useFinancialYears, useDistricts, tcStyles,
} from "./tcShared";

const METHODS = [
  { value: "MANUAL", label: "Manual - entered TSC by TSC (current way)" },
  { value: "EQUAL", label: "Equal - same share for every TSC" },
  { value: "PREVIOUS_YEAR_SHARE", label: "Previous year share - in proportion to last year's TSC targets" },
];
const CATEGORIES = [
  { value: "MULBERRY", label: "Area under mulberry" },
  { value: "PRODUCTION", label: "Physical / production" },
];
const methodLabel = (m) => (METHODS.find((x) => x.value === m) || { label: m }).label;
const fmt = (v) => (v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: 3 }));

function TargetDistribution() {
  const { t, i18n } = useTranslation();
  const { years, defaultYear } = useFinancialYears();
  const districts = useDistricts();

  const [canManage, setCanManage] = useState(false);
  const [configs, setConfigs] = useState([]);
  const [cfg, setCfg] = useState({ financialYearMasterId: "", targetCategory: "MULBERRY", distributionMethod: "EQUAL", remarks: "" });

  const [sel, setSel] = useState({ financialYearMasterId: "", targetCategory: "MULBERRY", districtId: "", mulberryTargetTypeId: "", targetType: "NON NAREGA", raceMasterId: "" });
  const [types, setTypes] = useState([]);
  const [races, setRaces] = useState([]);
  const [preview, setPreview] = useState(null);
  const [officers, setOfficers] = useState({});
  const [tscUsers, setTscUsers] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (defaultYear) {
      setCfg((c) => ({ ...c, financialYearMasterId: c.financialYearMasterId || defaultYear }));
      setSel((s) => ({ ...s, financialYearMasterId: s.financialYearMasterId || defaultYear }));
    }
  }, [defaultYear]);

  useEffect(() => {
    api.get(baseURLTargetSetting + `targetFreeze/status/0`)
      .then((r) => setCanManage(!!r.data.content.canManage)).catch(() => setCanManage(false));
    api.get(baseURLMasterData + `raceMaster/get-all`)
      .then((r) => setRaces(r.data.content.raceMaster || [])).catch(() => setRaces([]));
    loadConfigs();
  }, []);

  useEffect(() => {
    const url = sel.targetCategory === "MULBERRY" ? "mulberryTargetType/get-by-required-true" : "mulberryTargetType/get-by-required-false";
    api.get(baseURLMasterData + url)
      .then((r) => setTypes(r.data.mulberryTargetType || (r.data.content && r.data.content.mulberryTargetType) || []))
      .catch(() => setTypes([]));
    setSel((s) => ({ ...s, mulberryTargetTypeId: "" }));
    setPreview(null);
  }, [sel.targetCategory]);

  const loadConfigs = () =>
    api.get(baseURLTargetSetting + `targetDistribution/config`)
      .then((r) => setConfigs(r.data.content || [])).catch(() => setConfigs([]));

  const saveConfig = () => {
    if (!cfg.financialYearMasterId) return showError("Select the financial year.");
    api.post(baseURLTargetSetting + `targetDistribution/config/save`, { ...cfg, allocationLevel: "DISTRICT_TO_TSC" })
      .then(() => { showSuccess("Distribution method saved"); loadConfigs(); setPreview(null); })
      .catch((e) => showError(e));
  };

  const loadPreview = () => {
    if (!sel.financialYearMasterId || !sel.districtId || !sel.mulberryTargetTypeId) {
      return showError("Select financial year, district and target type.");
    }
    setBusy(true);
    api.post(baseURLTargetSetting + `targetDistribution/preview`, body())
      .then((r) => {
        const p = r.data.content;
        setPreview(p);
        const o = {};
        p.rows.forEach((row) => { o[row.tscMasterId] = row.userMasterId || ""; });
        setOfficers(o);
        p.rows.forEach((row) => {
          if (tscUsers[row.tscMasterId]) return;
          api.get(baseURLMasterData + `userMaster/get-by-tsc-master-id/${row.tscMasterId}`)
            .then((u) => setTscUsers((prev) => ({ ...prev, [row.tscMasterId]: u.data.content.userMaster || [] })))
            .catch(() => {});
        });
      })
      .catch((e) => { setPreview(null); showError(e, "Could not calculate"); })
      .finally(() => setBusy(false));
  };

  const body = () => ({
    financialYearMasterId: sel.financialYearMasterId,
    targetCategory: sel.targetCategory,
    districtId: sel.districtId,
    mulberryTargetTypeId: sel.mulberryTargetTypeId,
    targetType: sel.targetCategory === "MULBERRY" ? sel.targetType : null,
    raceMasterId: sel.targetCategory === "PRODUCTION" && sel.raceMasterId ? sel.raceMasterId : null,
  });

  const apply = () => {
    const hasExisting = preview.rows.some((r) => Object.keys(r.existing || {}).length);
    Swal.fire({
      icon: "question",
      title: "Apply this distribution?",
      html: hasExisting
        ? "Some TSCs already have targets for this selection. They will be <b>replaced</b> with the values shown."
        : "TSC targets will be created with the values shown.",
      showCancelButton: true,
      confirmButtonText: "Apply",
    }).then((res) => {
      if (!res.isConfirmed) return;
      const off = {};
      Object.entries(officers).forEach(([k, v]) => { if (v) off[k] = Number(v); });
      setBusy(true);
      api.post(baseURLTargetSetting + `targetDistribution/apply`, { ...body(), officers: off })
        .then((r) => { showSuccess("TSC targets saved", `${r.data.content.rowsWritten} monthly rows written.`); loadPreview(); })
        .catch((e) => showError(e))
        .finally(() => setBusy(false));
    });
  };

  const handle = (setter) => (e) => { const { name, value } = e.target; setter((s) => ({ ...s, [name]: value })); };
  const handleSel = (e) => { handle(setSel)(e); setPreview(null); };

  return (
    <Layout title={t("Target Distribution")}>
      <style>{tcStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.Title tag="h2" className="sh-page-title">{t("Target Distribution Method")}</Block.Title>
          <div className="sh-page-sub">{t("Head Office sets how each district target is split between its TSCs. The split can then be applied to create the TSC-wise targets.")}</div>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        <Card>
          <Card.Header className="sh-section-header"><Icon name="setting" /><span>{t("Distribution Settings (District to TSC)")}</span></Card.Header>
          <Card.Body>
            {canManage ? (
              <Row className="g-2 align-items-end mb-3">
                <Col md={2}>
                  <Form.Label>{t("Financial Year")}</Form.Label>
                  <Form.Select name="financialYearMasterId" value={cfg.financialYearMasterId} onChange={handle(setCfg)}>
                    <option value="">{t("Select")}</option>
                    {years.map((y) => <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>)}
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <Form.Label>{t("Target Category")}</Form.Label>
                  <Form.Select name="targetCategory" value={cfg.targetCategory} onChange={handle(setCfg)}>
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
                  </Form.Select>
                </Col>
                <Col md={4}>
                  <Form.Label>{t("Method")}</Form.Label>
                  <Form.Select name="distributionMethod" value={cfg.distributionMethod} onChange={handle(setCfg)}>
                    {METHODS.map((m) => <option key={m.value} value={m.value}>{t(m.label)}</option>)}
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Label>{t("Remarks / Order reference")}</Form.Label>
                  <Form.Control name="remarks" maxLength={500} value={cfg.remarks} onChange={handle(setCfg)} />
                </Col>
                <Col md={1}><Button className="sh-cta-btn-solid w-100" onClick={saveConfig}>{t("Save")}</Button></Col>
              </Row>
            ) : (
              <div className="alert alert-info py-2">{t("Only Head Office users can change the distribution method.")}</div>
            )}
            <div className="tc-scroll">
              <table className="tc-table">
                <thead><tr><th>{t("Financial Year")}</th><th>{t("Target Category")}</th><th>{t("Method")}</th><th>{t("Remarks")}</th><th>{t("Approved By / On")}</th></tr></thead>
                <tbody>
                  {configs.length === 0 && <tr><td colSpan={5} className="text-center">{t("No method set yet - every year is Manual.")}</td></tr>}
                  {configs.map((c) => (
                    <tr key={c.id}>
                      <td>{c.financialYear}</td>
                      <td>{(CATEGORIES.find((x) => x.value === c.targetCategory) || { label: c.targetCategory }).label}</td>
                      <td>{methodLabel(c.distributionMethod)}</td>
                      <td>{c.remarks || "-"}</td>
                      <td>{c.approvedBy} {formatDateTime(c.approvedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card.Body>
        </Card>

        <Card>
          <Card.Header className="sh-section-header"><Icon name="share" /><span>{t("Distribute a District Target to TSCs")}</span></Card.Header>
          <Card.Body>
            <Row className="g-2 align-items-end mb-3">
              <Col md={2}>
                <Form.Label>{t("Financial Year")}</Form.Label>
                <Form.Select name="financialYearMasterId" value={sel.financialYearMasterId} onChange={handleSel}>
                  <option value="">{t("Select")}</option>
                  {years.map((y) => <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("Target Category")}</Form.Label>
                <Form.Select name="targetCategory" value={sel.targetCategory} onChange={handleSel}>
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("District")}</Form.Label>
                <Form.Select name="districtId" value={sel.districtId} onChange={handleSel}>
                  <option value="">{t("Select")}</option>
                  {districts.map((d) => <option key={d.districtId} value={d.districtId}>{d.districtName}</option>)}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Label>{t("Target Type")}</Form.Label>
                <Form.Select name="mulberryTargetTypeId" value={sel.mulberryTargetTypeId} onChange={handleSel}>
                  <option value="">{t("Select")}</option>
                  {types.map((x) => (
                    <option key={x.mulberryTargetTypeId} value={x.mulberryTargetTypeId}>
                      {i18n.language === "kn" ? x.mulberryTargetTypeNameInKannada : x.mulberryTargetTypeName}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              {sel.targetCategory === "MULBERRY" ? (
                <Col md={2}>
                  <Form.Label>{t("NAREGA / Non NAREGA")}</Form.Label>
                  <Form.Select name="targetType" value={sel.targetType} onChange={handleSel}>
                    <option value="NON NAREGA">{t("NON NAREGA")}</option>
                    <option value="NAREGA">{t("NAREGA")}</option>
                  </Form.Select>
                </Col>
              ) : (
                <Col md={2}>
                  <Form.Label>{t("Race")}</Form.Label>
                  <Form.Select name="raceMasterId" value={sel.raceMasterId} onChange={handleSel}>
                    <option value="">{t("Not race-wise")}</option>
                    {races.map((r) => (
                      <option key={r.raceMasterId} value={r.raceMasterId}>
                        {i18n.language === "kn" ? r.raceNameInKannada : r.raceMasterName}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
              )}
              <Col md={2}><Button className="sh-cta-btn-solid w-100" disabled={busy} onClick={loadPreview}>{t("Calculate")}</Button></Col>
            </Row>

            {preview && (
              <>
                <div className="mb-2">
                  <b>{t("Method")}:</b> {methodLabel(preview.distributionMethod)}
                  {!preview.configured && <span className="text-muted"> ({t("not set for this year")})</span>}
                  {" | "}<b>{t("District total")}:</b> {fmt(preview.districtTotal)}
                </div>
                {preview.note && <div className="alert alert-warning py-2">{preview.note}</div>}
                {preview.months.length === 0 && (
                  <div className="alert alert-warning py-2">{t("No district target is set for this selection. Set the district target first.")}</div>
                )}
                {preview.distributionMethod === "MANUAL" && (
                  <div className="alert alert-info py-2">{t("This year is set to Manual. Enter TSC targets on the TSC-wise target pages, or ask Head Office to set a method.")}</div>
                )}
                {preview.months.length > 0 && (
                  <div className="tc-scroll">
                    <table className="tc-table">
                      <thead>
                        <tr>
                          <th>{t("TSC")}</th><th>{t("Officer")}</th><th className="num">{t("Share %")}</th>
                          {preview.months.map((m) => <th key={m} className="num">{m.substring(0, 3)}</th>)}
                          <th className="num">{t("Total")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ background: "#f8fafc", fontWeight: 600 }}>
                          <td colSpan={3}>{t("District target")}</td>
                          {preview.months.map((m) => <td key={m} className="num">{fmt(preview.districtMonthTotals[m])}</td>)}
                          <td className="num">{fmt(preview.districtTotal)}</td>
                        </tr>
                        {preview.rows.map((row) => (
                          <tr key={row.tscMasterId}>
                            <td>{row.tscName}</td>
                            <td style={{ minWidth: 170 }}>
                              <Form.Select size="sm" value={officers[row.tscMasterId] || ""}
                                onChange={(e) => setOfficers({ ...officers, [row.tscMasterId]: e.target.value })}>
                                <option value="">{row.username || t("Select")}</option>
                                {(tscUsers[row.tscMasterId] || []).map((u) => (
                                  <option key={u.userMasterId} value={u.userMasterId}>{u.username}</option>
                                ))}
                              </Form.Select>
                            </td>
                            <td className="num">{fmt(row.sharePercent)}</td>
                            {preview.months.map((m) => (
                              <td key={m} className="num" title={row.existing[m] !== undefined ? `Current: ${fmt(row.existing[m])}` : "Not set yet"}>
                                {fmt(row.allocation[m])}
                                {row.existing[m] !== undefined && Number(row.existing[m]) !== Number(row.allocation[m]) && (
                                  <div className="text-muted" style={{ fontSize: 11 }}>({fmt(row.existing[m])})</div>
                                )}
                              </td>
                            ))}
                            <td className="num"><b>{fmt(row.total)}</b></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="text-muted mt-1" style={{ fontSize: 12 }}>{t("Values in brackets are the TSC's current target, where it differs.")}</div>
                  </div>
                )}
                {preview.months.length > 0 && preview.distributionMethod !== "MANUAL" && preview.rows.length > 0 && (
                  <div className="text-end mt-3">
                    <Button className="sh-cta-btn-solid" disabled={busy} onClick={apply}>{t("Apply to TSC targets")}</Button>
                  </div>
                )}
              </>
            )}
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

export default TargetDistribution;
