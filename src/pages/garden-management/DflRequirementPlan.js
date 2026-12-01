import { Card, Form, Row, Col, Table, Alert, Spinner } from "react-bootstrap";
import { useEffect, useMemo, useState } from "react";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import api from "../../../src/services/auth/api";
import { useTranslation } from "react-i18next";

const baseURL2 = process.env.REACT_APP_API_BASE_URL_GARDEN_MANAGEMENT;

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const fmt = (v, digits = 2) =>
  Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: digits });

// Estimates how many DFLs the next batch can take, from the mulberry leaf actually
// available (latest harvested leaf per farm plot + purchased leaf) divided by the
// leaf this farm has historically consumed per brushed DFL (Rearing of DFLs records).
function DflRequirementPlan() {
  const { t } = useTranslation();

  const [plots, setPlots] = useState([]);
  const [rearings, setRearings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [purchasedLeafKg, setPurchasedLeafKg] = useState("");
  const [leafPerDflOverride, setLeafPerDflOverride] = useState("");

  useEffect(() => {
    Promise.allSettled([
      api.get(baseURL2 + `Mulberry-garden/available-leaf`),
      api.get(baseURL2 + `Rearing-of-dfls/get-info`),
    ]).then(([p, r]) => {
      if (p.status === "fulfilled") setPlots(Array.isArray(p.value.data) ? p.value.data : []);
      if (r.status === "fulfilled") setRearings(Array.isArray(r.value.data) ? r.value.data : []);
      if (p.status === "rejected" || r.status === "rejected") setLoadFailed(true);
      setLoading(false);
    });
  }, []);

  // Farm leaf: latest harvested leaf (kg) recorded for each plot
  const farmLeafKg = useMemo(
    () => plots.reduce((sum, p) => sum + num(p.leafQuantityKg), 0),
    [plots]
  );
  const plotsWithoutLeaf = plots.filter((p) => !(num(p.leafQuantityKg) > 0)).length;

  // Historical leaf consumption per DFL: only batches with both values recorded
  const history = useMemo(() => {
    const used = rearings.filter(
      (r) => num(r.leafQuantityUsed) > 0 && num(r.actualBrushedDfls) > 0
    );
    const leaf = used.reduce((s, r) => s + num(r.leafQuantityUsed), 0);
    const dfls = used.reduce((s, r) => s + num(r.actualBrushedDfls), 0);
    return { batches: used.length, leaf, dfls, rate: dfls > 0 ? leaf / dfls : null };
  }, [rearings]);

  const overrideRate = num(leafPerDflOverride);
  const leafPerDfl = overrideRate > 0 ? overrideRate : history.rate;
  const rateSource =
    overrideRate > 0 ? "manual" : history.rate ? "history" : null;

  const purchasedKg = Math.max(0, num(purchasedLeafKg));
  const totalLeafKg = farmLeafKg + purchasedKg;

  const dflsFrom = (kg) => (leafPerDfl > 0 ? Math.floor(kg / leafPerDfl) : null);
  const estimatedDfls = dflsFrom(totalLeafKg);

  return (
    <Layout title={t("DFL Requirement Plan")}>
      <Block.Head>
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2">{t("DFL Requirement Plan")}</Block.Title>
          </Block.HeadContent>
        </Block.HeadBetween>
      </Block.Head>

      <Block className="mt-n4">
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" />
          </div>
        ) : (
          <>
            {loadFailed && (
              <Alert variant="warning">
                {t("Could not load all mulberry / rearing data. The estimate may be incomplete.")}
              </Alert>
            )}

            <Card className="mb-3">
              <Card.Header>
                <strong>{t("Planning Inputs")}</strong>
              </Card.Header>
              <Card.Body>
                <Row className="g-3">
                  <Col lg="4">
                    <Form.Group>
                      <Form.Label>{t("Farm Mulberry Leaf Available (Kg)")}</Form.Label>
                      <Form.Control value={fmt(farmLeafKg)} readOnly />
                      <Form.Text muted>
                        {t("Latest harvested leaf recorded per plot in Maintenance of Mulberry Garden")}
                      </Form.Text>
                    </Form.Group>
                  </Col>
                  <Col lg="4">
                    <Form.Group>
                      <Form.Label htmlFor="purchasedLeafKg">
                        {t("Purchased Mulberry Leaf (Kg)")}
                      </Form.Label>
                      <Form.Control
                        id="purchasedLeafKg"
                        type="number"
                        min="0"
                        step="any"
                        value={purchasedLeafKg}
                        onChange={(e) => setPurchasedLeafKg(e.target.value)}
                        placeholder={t("Enter Purchased Mulberry Leaf (Kg)")}
                      />
                    </Form.Group>
                  </Col>
                  <Col lg="4">
                    <Form.Group>
                      <Form.Label htmlFor="leafPerDfl">{t("Leaf Required per DFL (Kg)")}</Form.Label>
                      <Form.Control
                        id="leafPerDfl"
                        type="number"
                        min="0"
                        step="any"
                        value={leafPerDflOverride}
                        onChange={(e) => setLeafPerDflOverride(e.target.value)}
                        placeholder={
                          history.rate
                            ? `${fmt(history.rate, 3)} (${t("from rearing history")})`
                            : t("Enter Leaf Required per DFL (Kg)")
                        }
                      />
                      <Form.Text muted>
                        {history.rate
                          ? t("Leave blank to use this farm's rearing history")
                          : t("No rearing history with leaf used and brushed DFLs — enter a value")}
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            <Card className="mb-3 border-success">
              <Card.Header>
                <strong>{t("Estimated DFLs for Next Batch")}</strong>
              </Card.Header>
              <Card.Body>
                {estimatedDfls === null ? (
                  <Alert variant="info" className="mb-0">
                    {t("Leaf required per DFL is not available. Record Leaf Quantity Used and Actual Brushed DFLs in Rearing of DFLs, or enter the value above.")}
                  </Alert>
                ) : (
                  <Row className="g-3 text-center">
                    <Col md="3">
                      <div className="text-muted small">{t("Total Leaf Available (Kg)")}</div>
                      <div className="fs-4 fw-bold">{fmt(totalLeafKg)}</div>
                      <div className="small text-muted">
                        {t("Farm")} {fmt(farmLeafKg)} + {t("Purchased")} {fmt(purchasedKg)}
                      </div>
                    </Col>
                    <Col md="3">
                      <div className="text-muted small">{t("Leaf per DFL (Kg)")}</div>
                      <div className="fs-4 fw-bold">{fmt(leafPerDfl, 3)}</div>
                      <div className="small text-muted">
                        {rateSource === "history"
                          ? `${t("From")} ${history.batches} ${t("rearing batch(es)")}`
                          : t("Entered manually")}
                      </div>
                    </Col>
                    <Col md="3">
                      <div className="text-muted small">{t("From Farm / Purchased")}</div>
                      <div className="fs-4 fw-bold">
                        {fmt(dflsFrom(farmLeafKg), 0)} / {fmt(dflsFrom(purchasedKg), 0)}
                      </div>
                    </Col>
                    <Col md="3">
                      <div className="text-muted small">{t("Estimated DFLs Required")}</div>
                      <div className="fs-2 fw-bold text-success">{fmt(estimatedDfls, 0)}</div>
                      <div className="small text-muted">
                        {fmt(totalLeafKg)} ÷ {fmt(leafPerDfl, 3)}
                      </div>
                    </Col>
                  </Row>
                )}
              </Card.Body>
            </Card>

            <Row className="g-3">
              <Col lg="7">
                <Card>
                  <Card.Header>
                    <strong>{t("Farm Mulberry by Plot")}</strong>
                  </Card.Header>
                  <Card.Body className="p-0">
                    <Table responsive bordered size="sm" className="mb-0">
                      <thead>
                        <tr>
                          <th>{t("Plot Number")}</th>
                          <th>{t("Mulberry Variety")}</th>
                          <th className="text-end">{t("Area(In Acres)")}</th>
                          <th className="text-end">{t("Uprooted Area")}</th>
                          <th className="text-end">{t("Leaf Quantity (Kg)")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plots.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center text-muted">
                              {t("No mulberry garden records found")}
                            </td>
                          </tr>
                        ) : (
                          plots.map((p) => (
                            <tr key={p.plotNumber}>
                              <td>{p.plotNumber}</td>
                              <td>{p.varietyName || "—"}</td>
                              <td className="text-end">{fmt(p.areaUnderEachVariety)}</td>
                              <td className="text-end">{p.uprootedArea ? fmt(p.uprootedArea) : "—"}</td>
                              <td className="text-end">
                                {num(p.leafQuantityKg) > 0 ? (
                                  fmt(p.leafQuantityKg)
                                ) : (
                                  <span className="text-warning">{t("Not recorded")}</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      {plots.length > 0 && (
                        <tfoot>
                          <tr className="fw-bold">
                            <td colSpan={4}>{t("Total")}</td>
                            <td className="text-end">{fmt(farmLeafKg)}</td>
                          </tr>
                        </tfoot>
                      )}
                    </Table>
                  </Card.Body>
                  {plotsWithoutLeaf > 0 && (
                    <Card.Footer className="small text-warning">
                      {plotsWithoutLeaf} {t("plot(s) have no leaf quantity recorded and are not counted.")}
                    </Card.Footer>
                  )}
                </Card>
              </Col>

              <Col lg="5">
                <Card>
                  <Card.Header>
                    <strong>{t("Leaf Consumption History")}</strong>
                  </Card.Header>
                  <Card.Body>
                    <Table size="sm" className="mb-0">
                      <tbody>
                        <tr>
                          <td>{t("Rearing batches used")}</td>
                          <td className="text-end">{history.batches}</td>
                        </tr>
                        <tr>
                          <td>{t("Total Leaf Quantity Used (Kg)")}</td>
                          <td className="text-end">{fmt(history.leaf)}</td>
                        </tr>
                        <tr>
                          <td>{t("Total Actual Brushed DFLs")}</td>
                          <td className="text-end">{fmt(history.dfls, 0)}</td>
                        </tr>
                        <tr className="fw-bold">
                          <td>{t("Leaf per DFL (Kg)")}</td>
                          <td className="text-end">{history.rate ? fmt(history.rate, 3) : "—"}</td>
                        </tr>
                      </tbody>
                    </Table>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Block>
    </Layout>
  );
}

export default DflRequirementPlan;
