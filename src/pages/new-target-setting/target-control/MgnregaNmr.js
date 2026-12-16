// TG-008: MGNREGA Nominal Muster Roll (NMR) for a beneficiary family's plantation / nursery work.
import { useEffect, useState } from "react";
import { Card, Form, Row, Col, Button } from "react-bootstrap";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";
import Layout from "../../../layout/default";
import Block from "../../../components/Block/Block";
import { Icon } from "../../../components";
import DataTable from "../../../components/AppDataTable";
import api from "../../../services/auth/api";
import {
  baseURLTargetSetting, baseURLMasterData, showError, showSuccess, formatDate,
  useFinancialYears, useDistricts, downloadFile, tcStyles,
} from "./tcShared";

const emptyWorker = () => ({ workerName: "", jobCardNumber: "", gender: "", age: "", daysPresent: "" });
const emptyForm = (fy = "") => ({
  mgnregaNmrId: null, financialYearMasterId: fy, districtId: "", talukId: "", gramPanchayat: "", villageName: "",
  workCode: "", workName: "", workCategory: "PLANTATION", fruitsId: "", beneficiaryName: "", jobCardNumber: "",
  periodFrom: "", periodTo: "", wageRate: "", status: "DRAFT", remarks: "", workers: [emptyWorker()],
});

const periodDays = (from, to) => {
  if (!from || !to) return 0;
  const d = (new Date(to) - new Date(from)) / 86400000 + 1;
  return d > 0 ? d : 0;
};

function MgnregaNmr() {
  const { t } = useTranslation();
  const { years, defaultYear } = useFinancialYears();
  const districts = useDistricts();
  const [taluks, setTaluks] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [validated, setValidated] = useState(false);

  const [filter, setFilter] = useState({ financialYearMasterId: "", districtId: "", search: "" });
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (defaultYear) {
      setFilter((f) => ({ ...f, financialYearMasterId: f.financialYearMasterId || defaultYear }));
      setForm((f) => ({ ...f, financialYearMasterId: f.financialYearMasterId || defaultYear }));
    }
  }, [defaultYear]);

  useEffect(() => { loadList(0, size); }, // load on financial year change only
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [filter.financialYearMasterId]);

  useEffect(() => {
    if (!form.districtId) { setTaluks([]); return; }
    api.get(baseURLMasterData + `taluk/get-by-district-id/${form.districtId}`)
      .then((r) => setTaluks(r.data.content.taluk || []))
      .catch(() => setTaluks([]));
  }, [form.districtId]);

  const loadList = (p = page, s = size) => {
    setLoading(true);
    const params = new URLSearchParams({ pageNumber: p, size: s });
    Object.entries(filter).forEach(([k, v]) => v && params.append(k, v));
    api.get(baseURLTargetSetting + `mgnrega/nmr/list?${params.toString()}`)
      .then((r) => { setList(r.data.content.nmr || []); setTotal(r.data.content.totalRecords || 0); })
      .catch(() => { setList([]); setTotal(0); })
      .finally(() => setLoading(false));
  };

  const setField = (e) => { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); };
  const setWorker = (i, name, value) =>
    setForm((f) => ({ ...f, workers: f.workers.map((w, j) => (j === i ? { ...w, [name]: value } : w)) }));

  const addBeneficiaryAsWorker = () => {
    if (!form.beneficiaryName) return;
    setForm((f) => ({
      ...f,
      workers: [{ ...emptyWorker(), workerName: f.beneficiaryName, jobCardNumber: f.jobCardNumber },
        ...f.workers.filter((w) => w.workerName || w.jobCardNumber)],
    }));
  };

  const days = periodDays(form.periodFrom, form.periodTo);
  const persondays = form.workers.reduce((s, w) => s + (Number(w.daysPresent) || 0), 0);
  const totalWage = persondays * (Number(form.wageRate) || 0);

  const save = (e, status) => {
    e.preventDefault();
    const formEl = document.getElementById("nmr-form");
    if (!formEl.checkValidity()) { setValidated(true); return; }
    const body = {
      ...form,
      status,
      talukId: form.talukId || null,
      wageRate: Number(form.wageRate),
      workers: form.workers
        .filter((w) => w.workerName || w.jobCardNumber)
        .map((w) => ({ ...w, age: w.age ? Number(w.age) : null, daysPresent: Number(w.daysPresent) || 0 })),
    };
    const go = () =>
      api.post(baseURLTargetSetting + `mgnrega/nmr/save`, body)
        .then((r) => {
          showSuccess(status === "FINAL" ? "NMR finalised" : "NMR saved", r.data.content.nmrNumber);
          setShowForm(false);
          setForm(emptyForm(defaultYear));
          setValidated(false);
          loadList(0, size);
        })
        .catch((err) => showError(err));
    if (status === "FINAL") {
      Swal.fire({ icon: "warning", title: "Finalise this NMR?", text: "A final NMR cannot be edited or deleted.", showCancelButton: true, confirmButtonText: "Finalise" })
        .then((res) => res.isConfirmed && go());
    } else go();
  };

  const edit = (row) => {
    api.get(baseURLTargetSetting + `mgnrega/nmr/get/${row.mgnregaNmrId}`)
      .then((r) => {
        const n = r.data.content;
        setForm({
          ...emptyForm(), ...n,
          talukId: n.talukId || "", fruitsId: n.fruitsId || "", gramPanchayat: n.gramPanchayat || "",
          villageName: n.villageName || "", remarks: n.remarks || "",
          periodFrom: String(n.periodFrom).substring(0, 10), periodTo: String(n.periodTo).substring(0, 10),
          workers: (n.workers || []).map((w) => ({ ...w, age: w.age ?? "", gender: w.gender || "" })),
        });
        setShowForm(true);
        window.scrollTo(0, 0);
      })
      .catch((e) => showError(e, "Could not open"));
  };

  const remove = (row) =>
    Swal.fire({ icon: "warning", title: `Delete ${row.nmrNumber}?`, showCancelButton: true, confirmButtonText: "Delete" })
      .then((res) => res.isConfirmed &&
        api.post(baseURLTargetSetting + `mgnrega/nmr/delete/${row.mgnregaNmrId}`)
          .then(() => { showSuccess("Deleted"); loadList(page, size); })
          .catch((e) => showError(e, "Not deleted")));

  const pdf = (row) =>
    downloadFile(baseURLTargetSetting + `mgnrega/nmr/pdf/${row.mgnregaNmrId}`, `${row.nmrNumber.replace(/\//g, "_")}.pdf`)
      .catch((e) => showError(e, "Could not download"));

  const columns = [
    { name: t("NMR No."), selector: (r) => r.nmrNumber, minWidth: "190px", wrap: true },
    { name: t("District / Taluk"), cell: (r) => `${r.districtName || ""}${r.talukName ? " / " + r.talukName : ""}`, minWidth: "150px", wrap: true },
    { name: t("Work"), cell: (r) => <div><b>{r.workCode}</b><br />{r.workName} ({r.workCategory})</div>, minWidth: "220px", wrap: true },
    { name: t("Beneficiary / Job Card"), cell: (r) => <div>{r.beneficiaryName}<br /><small>{r.jobCardNumber}</small></div>, minWidth: "180px", wrap: true },
    { name: t("Period"), cell: (r) => `${formatDate(r.periodFrom)} to ${formatDate(r.periodTo)}`, minWidth: "170px" },
    { name: t("Persondays"), selector: (r) => r.totalPersondays, right: true },
    { name: t("Wage (Rs)"), selector: (r) => Number(r.totalWage).toLocaleString("en-IN"), right: true },
    { name: t("Status"), selector: (r) => r.status },
    {
      name: t("Action"), minWidth: "200px",
      cell: (r) => (
        <div className="d-flex gap-1 py-1">
          <Button size="sm" variant="outline-primary" onClick={() => pdf(r)}>PDF</Button>
          {r.status !== "FINAL" && <Button size="sm" variant="primary" onClick={() => edit(r)}>{t("Edit")}</Button>}
          {r.status !== "FINAL" && <Button size="sm" variant="danger" onClick={() => remove(r)}>{t("Delete")}</Button>}
        </div>
      ),
    },
  ];

  return (
    <Layout title={t("MGNREGA NMR")}>
      <style>{tcStyles}</style>
      <Block.Head>
        <div className="sh-page-header d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <Block.Title tag="h2" className="sh-page-title">{t("MGNREGA Nominal Muster Roll (NMR)")}</Block.Title>
            <div className="sh-page-sub">{t("Create the NMR for a beneficiary family's mulberry plantation / nursery work with job card and attendance details.")}</div>
          </div>
          {!showForm && (
            <Button variant="light" onClick={() => { setForm(emptyForm(defaultYear)); setValidated(false); setShowForm(true); }}>
              <Icon name="plus" /> {t("New NMR")}
            </Button>
          )}
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        {showForm && (
          <Form id="nmr-form" noValidate validated={validated} onSubmit={(e) => save(e, "DRAFT")}>
            <Card>
              <Card.Header className="sh-section-header"><Icon name="file-text" /><span>{form.mgnregaNmrId ? `${t("Edit")} ${form.nmrNumber}` : t("New NMR")}</span></Card.Header>
              <Card.Body>
                <Row className="g-3">
                  <Col md={3}>
                    <Form.Label>{t("Financial Year")} *</Form.Label>
                    <Form.Select name="financialYearMasterId" value={form.financialYearMasterId} onChange={setField} required>
                      <option value="">{t("Select")}</option>
                      {years.map((y) => <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>)}
                    </Form.Select>
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("District")} *</Form.Label>
                    <Form.Select name="districtId" value={form.districtId} onChange={(e) => setForm((f) => ({ ...f, districtId: e.target.value, talukId: "" }))} required>
                      <option value="">{t("Select")}</option>
                      {districts.map((d) => <option key={d.districtId} value={d.districtId}>{d.districtName}</option>)}
                    </Form.Select>
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Taluk")}</Form.Label>
                    <Form.Select name="talukId" value={form.talukId} onChange={setField}>
                      <option value="">{t("Select")}</option>
                      {taluks.map((x) => <option key={x.talukId} value={x.talukId}>{x.talukName}</option>)}
                    </Form.Select>
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Gram Panchayat")}</Form.Label>
                    <Form.Control name="gramPanchayat" value={form.gramPanchayat} onChange={setField} maxLength={150} />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Village")}</Form.Label>
                    <Form.Control name="villageName" value={form.villageName} onChange={setField} maxLength={150} />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Work Code")} *</Form.Label>
                    <Form.Control name="workCode" value={form.workCode} onChange={setField} maxLength={60} required />
                  </Col>
                  <Col md={4}>
                    <Form.Label>{t("Work Name")} *</Form.Label>
                    <Form.Control name="workName" value={form.workName} onChange={setField} maxLength={300} required />
                  </Col>
                  <Col md={2}>
                    <Form.Label>{t("Work Category")} *</Form.Label>
                    <Form.Select name="workCategory" value={form.workCategory} onChange={setField} required>
                      <option value="PLANTATION">{t("Plantation")}</option>
                      <option value="NURSERY">{t("Nursery")}</option>
                      <option value="OTHER">{t("Other")}</option>
                    </Form.Select>
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("FRUITS ID")}</Form.Label>
                    <Form.Control name="fruitsId" value={form.fruitsId} onChange={setField} maxLength={50} />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Beneficiary Name")} *</Form.Label>
                    <Form.Control name="beneficiaryName" value={form.beneficiaryName} onChange={setField} maxLength={200} required />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Job Card Number")} *</Form.Label>
                    <Form.Control name="jobCardNumber" value={form.jobCardNumber} onChange={setField} maxLength={60} required placeholder="KN-05-004-012-001/123" />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Wage Rate per Day (Rs)")} *</Form.Label>
                    <Form.Control type="number" min="1" step="0.01" name="wageRate" value={form.wageRate} onChange={setField} required />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Period From")} *</Form.Label>
                    <Form.Control type="date" name="periodFrom" value={form.periodFrom} onChange={setField} required />
                  </Col>
                  <Col md={3}>
                    <Form.Label>{t("Period To")} * <small className="text-muted">({t("max 15 days")})</small></Form.Label>
                    <Form.Control type="date" name="periodTo" value={form.periodTo} min={form.periodFrom || undefined} onChange={setField} required />
                  </Col>
                  <Col md={6}>
                    <Form.Label>{t("Remarks")}</Form.Label>
                    <Form.Control name="remarks" value={form.remarks} onChange={setField} maxLength={500} />
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            <Card>
              <Card.Header className="sh-section-header"><Icon name="users" /><span>{t("Workers and Attendance")}</span></Card.Header>
              <Card.Body>
                <div className="mb-2 d-flex gap-2">
                  <Button size="sm" variant="outline-primary" onClick={() => setForm((f) => ({ ...f, workers: [...f.workers, emptyWorker()] }))}>+ {t("Add worker")}</Button>
                  <Button size="sm" variant="outline-secondary" onClick={addBeneficiaryAsWorker} disabled={!form.beneficiaryName}>{t("Add beneficiary as worker")}</Button>
                </div>
                <div className="tc-scroll">
                  <table className="tc-table">
                    <thead>
                      <tr><th>#</th><th>{t("Worker Name")} *</th><th>{t("Job Card No.")} *</th><th>{t("Gender")}</th><th>{t("Age")}</th>
                        <th>{t("Days Present")}{days ? ` (0-${days})` : ""}</th><th className="num">{t("Amount (Rs)")}</th><th></th></tr>
                    </thead>
                    <tbody>
                      {form.workers.map((w, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td><Form.Control size="sm" value={w.workerName} maxLength={200} required onChange={(e) => setWorker(i, "workerName", e.target.value)} /></td>
                          <td><Form.Control size="sm" value={w.jobCardNumber} maxLength={60} required onChange={(e) => setWorker(i, "jobCardNumber", e.target.value)} /></td>
                          <td>
                            <Form.Select size="sm" value={w.gender} onChange={(e) => setWorker(i, "gender", e.target.value)}>
                              <option value="">-</option><option value="M">M</option><option value="F">F</option><option value="O">O</option>
                            </Form.Select>
                          </td>
                          <td style={{ width: 80 }}><Form.Control size="sm" type="number" min="18" max="100" value={w.age} onChange={(e) => setWorker(i, "age", e.target.value)} /></td>
                          <td style={{ width: 120 }}><Form.Control size="sm" type="number" min="0" max={days || undefined} value={w.daysPresent} onChange={(e) => setWorker(i, "daysPresent", e.target.value)} /></td>
                          <td className="num">{((Number(w.daysPresent) || 0) * (Number(form.wageRate) || 0)).toLocaleString("en-IN")}</td>
                          <td>
                            {form.workers.length > 1 && (
                              <Button size="sm" variant="link" className="text-danger" onClick={() => setForm((f) => ({ ...f, workers: f.workers.filter((_, j) => j !== i) }))}>✕</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr style={{ fontWeight: 600, background: "#f8fafc" }}>
                        <td colSpan={5} className="num">{t("Total")}</td>
                        <td>{persondays} {t("persondays")}</td>
                        <td className="num">{totalWage.toLocaleString("en-IN")}</td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-3">
                  <Button variant="secondary" onClick={() => { setShowForm(false); setValidated(false); }}>{t("Cancel")}</Button>
                  <Button type="submit" className="sh-cta-btn-solid">{t("Save Draft")}</Button>
                  <Button variant="success" onClick={(e) => save(e, "FINAL")}>{t("Save & Finalise")}</Button>
                </div>
              </Card.Body>
            </Card>
          </Form>
        )}

        <Card>
          <Card.Header className="sh-section-header"><Icon name="list" /><span>{t("NMR List")}</span></Card.Header>
          <Card.Body>
            <Row className="g-2 align-items-end mb-3">
              <Col md={3}>
                <Form.Label>{t("Financial Year")}</Form.Label>
                <Form.Select value={filter.financialYearMasterId} onChange={(e) => setFilter({ ...filter, financialYearMasterId: e.target.value })}>
                  <option value="">{t("All")}</option>
                  {years.map((y) => <option key={y.financialYearMasterId} value={y.financialYearMasterId}>{y.financialYear}</option>)}
                </Form.Select>
              </Col>
              <Col md={3}>
                <Form.Label>{t("District")}</Form.Label>
                <Form.Select value={filter.districtId} onChange={(e) => setFilter({ ...filter, districtId: e.target.value })}>
                  <option value="">{t("All")}</option>
                  {districts.map((d) => <option key={d.districtId} value={d.districtId}>{d.districtName}</option>)}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>{t("Search")}</Form.Label>
                <Form.Control value={filter.search} placeholder={t("NMR no, job card, beneficiary, work code, FRUITS ID")}
                  onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") { setPage(0); loadList(0, size); } }} />
              </Col>
              <Col md={2} className="d-flex gap-2">
                <Button className="sh-cta-btn-solid" onClick={() => { setPage(0); loadList(0, size); }}>{t("Search")}</Button>
                <Button variant="secondary" onClick={() => setFilter({ financialYearMasterId: "", districtId: "", search: "" })}>{t("Clear")}</Button>
              </Col>
            </Row>
            <DataTable columns={columns} data={list} progressPending={loading} pagination paginationServer
              paginationTotalRows={total} paginationPerPage={size}
              onChangePage={(p) => { setPage(p - 1); loadList(p - 1, size); }}
              onChangeRowsPerPage={(s) => { setSize(s); setPage(0); loadList(0, s); }}
              highlightOnHover dense />
          </Card.Body>
        </Card>
      </Block>
    </Layout>
  );
}

export default MgnregaNmr;
