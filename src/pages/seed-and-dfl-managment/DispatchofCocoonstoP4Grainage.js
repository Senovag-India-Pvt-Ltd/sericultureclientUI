import { Card, Form, Row, Col, Button, Modal } from "react-bootstrap";
import { useState, useEffect } from "react";

import { Link } from "react-router-dom";

import Layout from "../../layout/default";
import Block from "../../components/Block/Block";

import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import api from "../../../src/services/auth/api";
import { getFarmLotDefaults, toLocalDate, asField } from "../../services/lotDefaults";
import DatePicker from "react-datepicker";
import { Icon } from "../../components";
import { useTranslation } from "react-i18next";

const baseURL2 = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURLSeedDfl = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

function DispatchofCocoonstoP4Grainage() {
  const { t } = useTranslation();
  const [data, setData] = useState({
    grainageUserMasterId: "",
    lineYear: "",
    sourceMasterId: "",
    screeningBatchNo: "",
    generationNumberId: "",
    spunOnDate: "",
    lotNumber: "",
    numberOfCocoonsDispatched: "",
    dateOfSupply: "",
    dispatchDate: "",
    spunOnToDate: "",
    marketId: "",
    numberOfCocoonsDispatchedMarket: "",
    cropNumber: "",
    cocoonSuppliedInKg: "",
  });

  const [validated, setValidated] = useState(false);


  let name, value;
  const handleInputs = (e) => {
    name = e.target.name;
    value = e.target.value;
    setData({ ...data, [name]: value });
    if (name === "lotNumber") {
      applyLotDefaults(value);
    }
  };

  // After a Lot Number is chosen, pre-fill Line Details, Screening Batch No,
  // Generation Number, Crop Number and Spun-on dates from the farm's own records
  // for that lot (receipt / screening batch / rearing). All stay editable.
  const [lotInfo, setLotInfo] = useState({ status: "", lot: "" });
  const pick = (v, fallback) =>
    v === null || v === undefined || v === "" ? fallback : v;

  const applyLotDefaults = (lotNumber) => {
    if (!lotNumber) {
      setLotInfo({ status: "", lot: "" });
      return;
    }
    setLotInfo({ status: "loading", lot: lotNumber });
    getFarmLotDefaults(lotNumber)
      .then((d) => {
        // ignore a late answer for a lot that is no longer selected
        setLotInfo((cur) =>
          cur.lot !== lotNumber ? cur : { status: d ? "filled" : "none", lot: lotNumber }
        );
        if (!d) return;
        setData((prev) =>
          prev.lotNumber !== lotNumber
            ? prev
            : {
                ...prev,
                lineYear: pick(asField(d.lineNameId), prev.lineYear),
                generationNumberId: pick(asField(d.generationNumberId), prev.generationNumberId),
                screeningBatchNo: pick(asField(d.screeningBatchNo), prev.screeningBatchNo),
                cropNumber: pick(asField(d.cropNumber), prev.cropNumber),
                spunOnDate: pick(toLocalDate(d.spunOnDate), prev.spunOnDate),
                spunOnToDate: pick(toLocalDate(d.spunOnToDate), prev.spunOnToDate),
              }
        );
      })
      .catch(() => {
        setLotInfo((cur) =>
          cur.lot !== lotNumber ? cur : { status: "none", lot: lotNumber }
        );
      });
  };
  // const handleDateChange = (newDate) => {
  //   setData({ ...data, applicationDate: newDate });
  // };

  const _header = { "Content-Type": "application/json", accept: "*/*" };

  const formatDate = (date) => {
    if (!date) return ""; // Handle null or undefined dates
    return (
      date.getFullYear() +
      "-" +
      (date.getMonth() + 1).toString().padStart(2, "0") +
      "-" +
      date.getDate().toString().padStart(2, "0")
    );
  };

  const postData = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
      // event.stopPropagation();
      const formattedReleaseDate = formatDate(data.dateOfSupply);
      const formattedBoxingDate = formatDate(data.dispatchDate);
      const formattedDateOfDisposal = formatDate(data.spunOnDate);
      const formattedSpunOnToDate = formatDate(data.spunOnToDate);
      const payload = {
        ...data,
        dateOfSupply: formattedReleaseDate,
        dispatchDate: formattedBoxingDate,
        spunOnDate: formattedDateOfDisposal,
        spunOnToDate: formattedSpunOnToDate,
      };

      api
        .post(baseURLSeedDfl + `DispatchOfCocoons/add-info`, payload)
        .then((response) => {
          if (response.data.error) {
            saveError(response.data.message);
          } else {
            saveSuccess(response.data.invoice_no);
            // setData({
            //   grainageUserMasterId: "",
            //   lineYear: "",
            //   sourceMasterId: "",
            //   screeningBatchNo: "",
            //   generationNumberId: "",
            //   spunOnDate: "",
            //   lotNumber: "",
            //   numberOfCocoonsDispatched: "",
            //   dateOfSupply: "",
            //   dispatchDate: "",
            // });
            clear();
            setValidated(false);
          }
        })
        .catch((err) => {
          if (Object.keys(err.response.data.validationErrors).length > 0) {
            saveError(err.response.data.validationErrors);
          }
        });
      setValidated(true);
    }
  };


  const clear = () => {
    setData({
      grainageUserMasterId: "",
      lineYear: "",
      sourceMasterId: "",
      screeningBatchNo: "",
      generationNumberId: "",
      spunOnDate: "",
      lotNumber: "",
      numberOfCocoonsDispatched: "",
      dateOfSupply: "",
      dispatchDate: "",
      spunOnToDate: "",
      marketId: "",
      numberOfCocoonsDispatchedMarket: "",
      cropNumber: "",
      cocoonSuppliedInKg: "",
    });
    setLotInfo({ status: "", lot: "" });
  };

  const handleDateChange = (date, type) => {
    setData({ ...data, [type]: date });
  };

  // to get Lot
  const [lotListData, setLotListData] = useState([]);

  const getLotList = () => {
    const response = api
      .get(baseURLSeedDfl + `ReceiptOfDflsFromP4GrainageLinesController/get-all-lot-number-list`)
      .then((response) => {
        setLotListData(response.data);
      })
      .catch((err) => {
        setLotListData([]);
      });
  };

  useEffect(() => {
    getLotList();
  }, []);

  // to get Race
  const [raceListData, setRaceListData] = useState([]);

  const getRaceList = () => {
    const response = api
      .get(baseURL2 + `raceMaster/get-all`)
      .then((response) => {
        setRaceListData(response.data.content.raceMaster);
      })
      .catch((err) => {
        setRaceListData([]);
      });
  };

  useEffect(() => {
    getRaceList();
  }, []);

  // to get Grainage
  const [grainageListData, setGrainageListData] = useState([]);

  const getGrainageList = () => {
    const response = api
      .get(baseURL2 + `grainageMaster/get-all`)
      .then((response) => {
        setGrainageListData(response.data.content.grainageMaster);
      })
      .catch((err) => {
        setGrainageListData([]);
      });
  };

  useEffect(() => {
    getGrainageList();
  }, []);

   // to get Source
   const [sourceListData, setSourceListData] = useState([]);

   const getSourceList = () => {
     const response = api
       .get(baseURL2 + `sourceMaster/get-all`)
       .then((response) => {
         setSourceListData(response.data.content.sourceMaster);
       })
       .catch((err) => {
        setSourceListData([]);
       });
   };
 
   useEffect(() => {
     getSourceList();
   }, []);

   // to get Generation Number
   const [generationListData, setGenerationListData] = useState([]);

   const getGenerationList = () => {
     const response = api
       .get(baseURL2 + `generationNumberMaster/get-all`)
       .then((response) => {
         setGenerationListData(response.data.content.generationNumberMaster);
       })
       .catch((err) => {
        setGenerationListData([]);
       });
   };
 
   useEffect(() => {
     getGenerationList();
   }, []);

    // to get User
       const [marketListData, setMarketListData] = useState([]);
     
       const getMarketList = () => {
         const response = api
           .get(baseURL2 + `marketMaster/get-all`)
           .then((response) => {
             setMarketListData(response.data.content.marketMaster);
           })
           .catch((err) => {
             setMarketListData([]);
           });
       };
     
       useEffect(() => {
         getMarketList();
       }, []);

   // to get Line Year
   const [lineYearListData, setLineYearListData] = useState([]);

   const getLineYearList = () => {
     const response = api
       .get(baseURL2 + `lineNameMaster/get-all`)
       .then((response) => {
         setLineYearListData(response.data.content.lineNameMaster);
       })
       .catch((err) => {
        setLineYearListData([]);
       });
   };
 
   useEffect(() => {
     getLineYearList();
   }, []);
  
  const navigate = useNavigate();
  const saveSuccess = (message) => {
    Swal.fire({
      icon: "success",
      title: "Saved successfully",
      text: `Invoice Number ${message}`,
    });
  };
  const saveError = (message) => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: "Attempt was not successful",
      html: errorMessage,
    });
  };

  return (
    <Layout title={t("Dispatch of Cocoons to P4 Grainage")}>
      <style>{dispatchCocoonsFormStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">
                {t("Dispatch of Cocoons to P4 Grainage")}
              </Block.Title>
            </Block.HeadContent>
            <Block.HeadContent>
              <ul className="d-flex">
                <li>
                  <Link
                    to="/seriui/Dispatch-of-Cocoons-to-P4-Grainage-List"
                    className="btn btn-primary btn-md d-md-none sh-cta-btn"
                  >
                    <Icon name="arrow-long-left" />
                    <span>{t("Go To List")}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/seriui/Dispatch-of-Cocoons-to-P4-Grainage-List"
                    className="btn btn-primary d-none d-md-inline-flex sh-cta-btn"
                  >
                    <Icon name="arrow-long-left" />
                    <span>{t("Go To List")}</span>
                  </Link>
                </li>
              </ul>
            </Block.HeadContent>
          </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        <Form noValidate validated={validated} onSubmit={postData}>
          <Card className="sh-section-card">
            <Card.Header className="sh-section-header">
              <Icon name="truck" />
              <span>{t("Dispatch of Cocoons to P4 Grainage")}</span>
                </Card.Header>
                    <Card.Body>
                        <Row className="g-gs">

                        <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          {t("Grainage")}<span className="text-danger">*</span>
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="grainageUserMasterId"
                              value={data.grainageUserMasterId}
                              onChange={handleInputs}
                              onBlur={() => handleInputs}
                              required
                            >
                              <option value="">{t("Select Grainage")}</option>
                              {grainageListData && grainageListData.length?(grainageListData.map((list) => (
                                <option
                                  key={list.userMasterId}
                                  value={list.userMasterId}
                                >
                                  {list.grainageMasterName}
                                </option>
                              ))):""}
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">
                              {t("Grainage is required")}
                            </Form.Control.Feedback>
                          </div>
                        </Col>
                      </Form.Group>
                    </Col>

                    <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          {t("Market")}
                          {/* <span className="text-danger">*</span> */}
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="marketId"
                              value={data.marketId}
                              onChange={handleInputs}
                              // onBlur={() => handleInputs}
                              // required
                            >
                              <option value="">{t("Select Market")}</option>
                              {marketListData && marketListData.length?(marketListData.map((list) => (
                                <option
                                  key={list.marketMasterId}
                                  value={list.marketMasterId}
                                >
                                  {list.marketMasterName}
                                </option>
                              ))):""}
                            </Form.Select>
                            {/* <Form.Control.Feedback type="invalid">
                              {t("Market is required")}
                            </Form.Control.Feedback> */}
                          </div>
                        </Col>
                      </Form.Group>
                    </Col>

                    <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          {t("Line Details/year")}
                          {/* <span className="text-danger">*</span> */}
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="lineYear"
                              value={data.lineYear}
                              onChange={handleInputs}
                              onBlur={() => handleInputs}
                              // required
                            >
                              <option value="">{t("Select Line Details")}</option>
                              {lineYearListData && lineYearListData.length?(lineYearListData.map((list) => (
                                <option
                                  key={list.lineNameId}
                                  value={list.lineNameId}
                                >
                                  {list.lineName}
                                </option>
                              ))):""}
                            </Form.Select>
                            {/* <Form.Control.Feedback type="invalid">
                              Line Details is required
                            </Form.Control.Feedback> */}
                          </div>
                        </Col>
                      </Form.Group>
                    </Col>

                    {/* <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          Source<span className="text-danger">*</span>
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="sourceMasterId"
                              value={data.sourceMasterId}
                              onChange={handleInputs}
                              onBlur={() => handleInputs}
                              required
                            >
                              <option value="">Select Source</option>
                              {sourceListData && sourceListData.length?(sourceListData.map((list) => (
                                <option
                                  key={list.sourceMasterId}
                                  value={list.sourceMasterId}
                                >
                                  {list.sourceMasterName}
                                </option>
                              ))):""}
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">
                              Source is required
                            </Form.Control.Feedback>
                          </div>
                        </Col>
                      </Form.Group>
                    </Col> */}

                    <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label htmlFor="sordfl">
                          {t("Screening Batch No")}
                        </Form.Label>
                        <div className="form-control-wrap">
                          <Form.Control
                            id="screeningBatchNo"
                            name="screeningBatchNo"
                            value={data.screeningBatchNo}
                            onChange={handleInputs}
                            type="text"
                            placeholder={t("Enter Screening Batch No")}
                            // required
                          />
                          {/* <Form.Control.Feedback type="invalid">
                          Screening Batch No is required
                          </Form.Control.Feedback> */}
                        </div>
                      </Form.Group>
                    </Col>

                    <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          {t("Generation Number")}
                          {/* <span className="text-danger">*</span> */}
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="generationNumberId"
                              value={data.generationNumberId}
                              onChange={handleInputs}
                              onBlur={() => handleInputs}
                              // required
                            >
                              <option value="">{t("Select Generation Number")}</option>
                              {generationListData && generationListData.length?(generationListData.map((list) => (
                                <option
                                  key={list.generationNumberId}
                                  value={list.generationNumberId}
                                >
                                  {list.generationNumber}
                                </option>
                              ))):""}
                            </Form.Select>
                            {/* <Form.Control.Feedback type="invalid">
                              Generation Number is required
                            </Form.Control.Feedback> */}
                          </div>
                        </Col>
                      </Form.Group>
                    </Col>

                    <Col lg="4">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                      {t("Lot Number")}
                    </Form.Label>
                    <Col>
                      <div className="form-control-wrap">
                        <Form.Select
                          name="lotNumber"
                          value={data.lotNumber}
                          onChange={handleInputs}
                          onBlur={() => handleInputs}
                          // required
                        >
                          <option value="">{t("Select Lot Number")}</option>
                          {lotListData && lotListData.length?(lotListData.map((list) => (
                            <option key={list.id} value={list.lotNumber}>
                              {list.lotNumber}
                            </option>
                          ))): ""}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                        {t("Lot Number is required")}
                      </Form.Control.Feedback>
                        {lotInfo.status === "loading" && (
                          <small className="text-muted d-block mt-1">
                            {t("Fetching lot details...")}
                          </small>
                        )}
                        {lotInfo.status === "filled" && (
                          <small className="text-success d-block mt-1">
                            {t("Line details, screening batch and generation number filled from this lot (you can change them)")}
                          </small>
                        )}
                        {lotInfo.status === "none" && (
                          <small className="text-warning d-block mt-1">
                            {t("No earlier details found for this lot. Please enter them.")}
                          </small>
                        )}
                      </div>
                    </Col>
                  </Form.Group>
                </Col>
                {/* <Col lg="4">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="sordfl">
                                Lot Number<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="sordfl"
                                  name="lotNumber"
                                  value={data.lotNumber}
                                  onChange={handleInputs}
                                  type="text"
                                  placeholder="Enter Lot Number"
                                  required
                                />
                                <Form.Control.Feedback type="invalid">
                                Lot Number is required
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col> */}

                          <Col lg="4">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="sordfl">
                                {t("Number of Cocoons Dispatched")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                id="numberOfCocoonsDispatched"
                                name="numberOfCocoonsDispatched"
                                value={data.numberOfCocoonsDispatched}
                                onChange={handleInputs}
                                type="text"
                                placeholder={t("Enter Number of Cocoons Dispatched")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="cropNumber">
                                {t("Crop Number")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                id="cropNumber"
                                name="cropNumber"
                                value={data.cropNumber}
                                onChange={handleInputs}
                                type="text"
                                placeholder={t("Enter Crop Number")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="cocoonSuppliedInKg">
                                {t("Cocoons Supplied in Kg")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                id="cocoonSuppliedInKg"
                                name="cocoonSuppliedInKg"
                                value={data.cocoonSuppliedInKg}
                                onChange={handleInputs}
                                type="number"
                                placeholder={t("Enter Cocoons Supplied in Kg")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="sordfl">
                                {t("Number of Cocoons Dispatched(Market)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                id="numberOfCocoonsDispatchedMarket"
                                name="numberOfCocoonsDispatchedMarket"
                                value={data.numberOfCocoonsDispatchedMarket}
                                onChange={handleInputs}
                                type="text"
                                placeholder={t("Enter Number of Cocoons Dispatched")}
                                />
                              </div>
                            </Form.Group>
                          </Col>


                          <Col lg="2">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="sordfl">
                                {t("Spun on date(From)")}
                                <span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <DatePicker
                                  selected={data.spunOnDate}
                                  onChange={(date) =>
                                    handleDateChange(date, "spunOnDate")
                                  }
                                  peekNextMonth
                                  showMonthDropdown
                                  showYearDropdown
                                  dropdownMode="select"
                                  // maxDate={new Date()}
                                  dateFormat="dd/MM/yyyy"
                                  className="form-control"
                                  required
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="2">
                              <Form.Group className="form-group mt-n4">
                                <Form.Label htmlFor="sordfl">
                                  {t(" Spun On Date(To)")}
                                  {/* <span className="text-danger">*</span> */}
                                </Form.Label>
                                <div className="form-control-wrap">
                                  <DatePicker
                                    selected={data.spunOnToDate}
                                    onChange={(date) =>
                                      handleDateChange(date, "spunOnToDate")
                                    }
                                    peekNextMonth
                                    showMonthDropdown
                                    showYearDropdown
                                    dropdownMode="select"
                                    dateFormat="dd/MM/yyyy"
                                    className="form-control"
                                  />
                                </div>
                              </Form.Group>
                            </Col>

                          <Col lg="2">
                            <Form.Group className="form-group mt-n4 ">
                              <Form.Label>{t("Date of Supply")}
                              <span className="text-danger">*</span></Form.Label>
                              <div className="form-control-wrap">
                                <DatePicker
                                  selected={data.dateOfSupply}
                                  onChange={(date) =>
                                    handleDateChange(date, "dateOfSupply")
                                  }
                                  peekNextMonth
                                  showMonthDropdown
                                  showYearDropdown
                                  dropdownMode="select"
                                  // maxDate={new Date()}
                                  dateFormat="dd/MM/yyyy"
                                  className="form-control"
                                  required
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="2">
                            <Form.Group className="form-group mt-n4">
                              <Form.Label htmlFor="sordfl">
                                {t("Dispatch Date")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <DatePicker
                                  selected={data.dispatchDate}
                                  onChange={(date) =>
                                    handleDateChange(date, "dispatchDate")
                                  }
                                  peekNextMonth
                                  showMonthDropdown
                                  showYearDropdown
                                  dropdownMode="select"
                                  // maxDate={new Date()}
                                  dateFormat="dd/MM/yyyy"
                                  className="form-control"
                                  required
                                />
                              </div>
                            </Form.Group>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>

                <div className="gap-col sh-actions-bar">
              <ul className="d-flex align-items-center justify-content-center gap g-3">
                <li>
                  {/* <Button type="button" variant="primary" onClick={postData}> */}
                  <Button type="submit" variant="primary" className="sh-save-btn">
                    <Icon name="save" />
                    <span>{t("Save")}</span>
                  </Button>
                </li>
                <li>
                  <Button type="button" variant="secondary" onClick={clear} className="sh-cancel-btn">
                    <Icon name="cross" />
                    <span>{t("Cancel")}</span>
                  </Button>
                </li>
              </ul>
            </div>
        </Form>
      </Block>
    </Layout>
  );
}

const dispatchCocoonsFormStyles = `
  .sh-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    border: none;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .sh-page-title {
    margin-bottom: 4px;
    color: #ffffff !important;
    font-weight: 700;
    letter-spacing: 0.2px;
  }
  .sh-cta-btn {
    background: #ffffff;
    color: #1e67a8 !important;
    border: none;
    box-shadow: 0 4px 12px rgba(12, 40, 68, 0.25);
    font-weight: 700;
    padding: 8px 18px;
    border-radius: 8px;
    transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  }
  .sh-cta-btn:hover {
    background: #eef6ff;
    color: #1e67a8 !important;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(12, 40, 68, 0.32);
  }
  .sh-form-wrap {
    background: #eef2f8;
    border-radius: 14px;
    padding: 18px;
  }
  .sh-section-card {
    border: none;
    border-radius: 12px !important;
    box-shadow: 0 4px 14px rgba(30, 103, 168, 0.1);
    overflow: hidden;
    margin-bottom: 20px;
  }
  .sh-section-card .card-body {
    padding: 20px !important;
  }
  .sh-section-header {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important;
    border-bottom: none !important;
    padding: 14px 20px !important;
    font-weight: 700 !important;
    color: #ffffff !important;
    font-size: 15px !important;
    letter-spacing: 0.2px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sh-section-header svg,
  .sh-section-header .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.22);
    color: #ffffff;
    font-size: 15px;
  }
  .sh-actions-bar {
    margin-top: 6px;
  }
  .sh-save-btn,
  .sh-cancel-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-radius: 8px;
    font-weight: 600;
    padding: 8px 22px;
  }
  .sh-save-btn {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border: none;
    box-shadow: 0 4px 12px rgba(30, 103, 168, 0.25);
  }
  .sh-save-btn:hover {
    box-shadow: 0 6px 16px rgba(30, 103, 168, 0.35);
    transform: translateY(-1px);
  }
`;

export default DispatchofCocoonstoP4Grainage;
