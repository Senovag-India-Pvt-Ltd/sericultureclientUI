import { Card, Form, Row, Col, Button, Modal } from "react-bootstrap";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useEffect } from "react";
import api from "../../../src/services/auth/api";
import DatePicker from "react-datepicker";
import { Icon } from "../../components";
import { useTranslation } from "react-i18next";

const baseURLMasterData = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURL2 = process.env.REACT_APP_API_BASE_URL_GARDEN_MANAGEMENT;
const baseURLSeedDfl = process.env.REACT_APP_API_BASE_URL_SEED_DFL;

function PreparationofeggsDFLsEdit() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [data, setData] = useState({
    numberOfCocoonsCB: "",
    dateOfMothEmergence: "",
    laidOnDate: "",
    eggSheetSerialNumber: "",
    numberOfPairs: "",
    numberOfRejection: "",
    dflsObtained: "",
    eggRecoveryPercentage: "",
    testResults: "",
    certification: "",
    additionalRemarks: "",
    // varietyId: "",
    generationNumberId: "",
    lineNameId: "",
    raceId: "",
    parentLotNumber: "",
    selectedCocoonsNo: "",
    rejectedCocoonsNo: "",
    errPerSelectedCocoonsNo:"",
    errPerRejectedCocoonsNo: "",
    pairNoSelectedCocoonsNo:"",
    pairNoRejectedCocoonsNo: "",
    eggSheetSerialNos:"",
    remainingDfls :"",
    secondParentLotNumber: "",
    rejectedPairsExamined: "",
    rejectedPairsOther: "",
    pebrineDiseaseBeds: "",
    lotNumber: "",
    autoGenerateLot: "no",
  });
  const [loading, setLoading] = useState(false);

  const [validated, setValidated] = useState(false);

  let name, value;
  // const handleInputs = (e) => {
  //   name = e.target.name;
  //   value = e.target.value;
  //   setData({ ...data, [name]: value });
  // };
  const handleInputs = (e) => {
    name = e.target.name;
    value = e.target.value;
  
    // Update the data state for the input field
    setData((prevData) => {
      // Calculate DFLs obtained if numberOfPairs or numberOfRejection is updated
      let dflsObtained = prevData.dflsObtained;
      if (name === "numberOfPairs" || name === "numberOfRejection") {
        const numberOfPairs = name === "numberOfPairs" ? parseInt(value) : parseInt(prevData.numberOfPairs);
        const numberOfRejection = name === "numberOfRejection" ? parseInt(value) : parseInt(prevData.numberOfRejection);
        dflsObtained = numberOfPairs - numberOfRejection;
      }
  
      // Calculate Egg Recovery %
  //  let eggRecoveryPercentage = prevData.eggRecoveryPercentage;
  //  const pairNoSelectedCocoonsNo = name === "pairNoSelectedCocoonsNo" ? parseInt(value) : parseInt(prevData.pairNoSelectedCocoonsNo);
  //  if (pairNoSelectedCocoonsNo && dflsObtained) {
  //    eggRecoveryPercentage = (dflsObtained / pairNoSelectedCocoonsNo) * 100;
  //  }

   return {
     ...prevData,
     [name]: value,
     dflsObtained,
    //  eggRecoveryPercentage,
   };
 });
  };

  
  const handleInputsForLotNumber = (e) => {
  const { name, value } = e.target;
  setData((prev) => ({
    ...prev,
    [name]: value,
    ...(name === "autoGenerateLot" && value === "yes" ? { lotNumber: "" } : {})
  }));
};

  const handleDateChange = (date, type) => {
    setData({ ...data, [type]: date });
  };

  // ---- extra DFL batches of this lot (DFL Details 2, 3, ...); DFL Details 1 is the main entry ----
  const emptyDflBatch = () => ({
    id: null,
    dateOfMothEmergence: "",
    laidOnDate: "",
    eggSheetSerialNumber: "",
    numberOfPairs: "",
    numberOfRejection: "",
    dflsObtained: "",
    testResults: "",
    additionalRemarks: "",
  });

  const [dflBatches, setDflBatches] = useState([]);
  const [batchesLoaded, setBatchesLoaded] = useState(false);

  const addDflBatch = () => setDflBatches((prev) => [...prev, emptyDflBatch()]);

  const removeDflBatch = (index) =>
    setDflBatches((prev) => prev.filter((_, i) => i !== index));

  const handleBatchInput = (index, name, value) => {
    setDflBatches((prev) =>
      prev.map((batch, i) => {
        if (i !== index) return batch;
        const next = { ...batch, [name]: value };
        // DFLs obtained = number of pairs - number of rejection (same rule as the main entry)
        if (name === "numberOfPairs" || name === "numberOfRejection") {
          const pairs = parseInt(next.numberOfPairs) || 0;
          const rejection = parseInt(next.numberOfRejection) || 0;
          next.dflsObtained =
            next.numberOfPairs === "" && next.numberOfRejection === "" ? "" : pairs - rejection;
        }
        return next;
      })
    );
  };

  const batchDflsTotal = dflBatches.reduce(
    (sum, b) => sum + (parseInt(b.dflsObtained) || 0),
    0
  );
  const mainDfls = parseInt(data.dflsObtained) || 0;

  // "yyyy-MM-dd" from the API -> local Date for the date picker (no timezone shift)
  const toPickerDate = (v) => {
    if (!v) return "";
    if (v instanceof Date) return v;
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
  };
  // local Date -> "yyyy-MM-dd" for the API
  const toApiDate = (d) => {
    if (!d) return null;
    if (!(d instanceof Date)) return String(d).slice(0, 10);
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  };

  const [selectedLotType, setSelectedLotType] = useState("newLot");

  const handleLotTypeChange = (event) => {
    setSelectedLotType(event.target.value);
  };

  const isDateOfMothEmergence = !!data.dateOfMothEmergence;
  const isLaidOnDate = !!data.laidOnDate;

  // const formatDate = (date) => {
  //   if (!date) return ""; // Handle null or undefined dates
  //   return (
  //     date.getFullYear() +
  //     "-" +
  //     (date.getMonth() + 1).toString().padStart(2, "0") +
  //     "-" +
  //     date.getDate().toString().padStart(2, "0")
  //   );
  // };

    const [isSubmitting, setIsSubmitting] = useState(false);

  const postData = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
      // event.stopPropagation();
      // const formattedReleaseDate = formatDate(data.dateOfMothEmergence);
      // const formattedBoxingDate = formatDate(data.laidOnDate);
      // // const formattedDateOfDisposal = formatDate(data.spunOnDate);
      // // const formattedExpectedDateOfHatching = formatDate(data.hatchingDate);
      // const payload = {
      //   ...data,
      //   dateOfMothEmergence: formattedReleaseDate,
      //   laidOnDate: formattedBoxingDate,
      //   // spunOnDate: formattedDateOfDisposal,
      //   // hatchingDate: formattedExpectedDateOfHatching,
      // };
      const toNumberOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
      const payload = {
        ...data,
        // DFL Details 1 only; the server adds the extra batches to get the lot total
        dflsObtained: toNumberOrNull(data.dflsObtained),
        additionalDfls: !batchesLoaded ? null : dflBatches.map((b) => ({
          id: b.id,
          dateOfMothEmergence: toApiDate(b.dateOfMothEmergence),
          laidOnDate: toApiDate(b.laidOnDate),
          eggSheetSerialNumber: b.eggSheetSerialNumber,
          numberOfPairs: toNumberOrNull(b.numberOfPairs),
          numberOfRejection: toNumberOrNull(b.numberOfRejection),
          dflsObtained: toNumberOrNull(b.dflsObtained),
          testResults: b.testResults,
          additionalRemarks: b.additionalRemarks,
        })),
      };
      api
        .post(baseURLSeedDfl + `EggPreparation/update-info`, payload)
        .then((response) => {
          //   const trScheduleId = response.data.content.trScheduleId;
          //   if (trScheduleId) {
          //     handlePPtUpload(trScheduleId);
          //   }
          if (response.data.error) {
            updateError(response.data.message);
          } else {
            updateSuccess();
            clear();
             setIsSubmitting(true); 
          }
        })
        .catch((err) => {
          // const message = err.response.data.errorMessages[0].message[0].message;
          updateError();
        });
      setValidated(true);
    }
  };

  const clear = () => {
    setData({
      numberOfCocoonsCB: "",
      dateOfMothEmergence: "",
      laidOnDate: "",
      eggSheetSerialNumber: "",
      numberOfPairs: "",
      numberOfRejection: "",
      dflsObtained: "",
      eggRecoveryPercentage: "",
      testResults: "",
      certification: "",
      additionalRemarks: "",
      varietyId: "",
      generationNumberId: "",
      lineNameId: "",
      raceId: "",
      parentLotNumber: "",
      selectedCocoonsNo: "",
      rejectedCocoonsNo: "",
      errPerSelectedCocoonsNo:"",
      errPerRejectedCocoonsNo: "",
      pairNoSelectedCocoonsNo:"",
      pairNoRejectedCocoonsNo: "",
      eggSheetSerialNos:"",
      remainingDfls :"",
      secondParentLotNumber: "",
      rejectedPairsExamined: "",
      rejectedPairsOther: "",
      pebrineDiseaseBeds: "",
      lotNumber: "",
      autoGenerateLot: "no",
    });
    setDflBatches([]);
    setValidated(false);
    // getIdList();
  };

  //   to get data from api
  const getIdList = () => {
    setLoading(true);
    const response = api
      .get(baseURLSeedDfl + `EggPreparation/get-info-by-id/${id}`)
      .then((response) => {
        const main = response.data || {};
        // batch rows of this entry; the oldest row is DFL Details 1 (the main entry itself), the rest are extra batches
        return api
          .get(baseURLSeedDfl + `EggPreparation/get-preparation-of-present-lotno-dfls-by-preparationOfEggsId/${id}`)
          .then((res) => (Array.isArray(res.data) ? res.data : []))
          .catch(() => null)
          .then((rows) => {
            if (rows === null) {
              // could not read the batches: keep the old single-entry behaviour, never drop batches on save
              setData(main);
              setDflBatches([]);
              setBatchesLoaded(false);
              return;
            }
            const extras = [...rows].sort((a, b) => a.id - b.id).slice(1);
            const batches = extras.map((r) => ({
              id: r.id,
              dateOfMothEmergence: toPickerDate(r.dateOfMothEmergence),
              laidOnDate: toPickerDate(r.laidOnDate),
              eggSheetSerialNumber: r.eggSheetSerialNumber || "",
              numberOfPairs: r.numberOfPairs ?? "",
              numberOfRejection: r.numberOfRejection ?? "",
              dflsObtained: r.dflsObtained ?? "",
              testResults: r.testResults || "",
              additionalRemarks: r.additionalRemarks || "",
            }));
            // the main entry stores the lot total; DFL Details 1 shows its own share
            const hasPairs = main.numberOfPairs !== null && main.numberOfPairs !== undefined && main.numberOfPairs !== "";
            const firstDfls = hasPairs
              ? (parseInt(main.numberOfPairs) || 0) - (parseInt(main.numberOfRejection) || 0)
              : (parseInt(main.dflsObtained) || 0) -
                batches.reduce((sum, b) => sum + (parseInt(b.dflsObtained) || 0), 0);
            setData({ ...main, dflsObtained: firstDfls });
            setDflBatches(batches);
            setBatchesLoaded(true);
          });
      })
      .then(() => {
        setLoading(false);
      })
      .catch((err) => {
        // const message = err.response.data.errorMessages[0].message[0].message;
        setData({});
        // editError(message);
        setLoading(false);
      });
  };

  useEffect(() => {
    getIdList();
  }, [id]);

   // to get Lot
   const [lotListData, setLotListData] = useState([]);

   const getLotList = () => {
     const response = api
       .get(baseURLSeedDfl + `PreservationOfSeed/get-all-parent-lot-number-list`)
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


   // to get Mulberry Variety
   const [varietyListData, setVarietyListData] = useState([]);

   const getVarietyList = () => {
     const response = api
       .get(baseURLMasterData + `mulberry-variety/get-all`)
       .then((response) => {
         setVarietyListData(response.data.content.mulberryVariety);
       })
       .catch((err) => {
         setVarietyListData([]);
       });
   };

   useEffect(() => {
    getVarietyList();
  }, []);

  // to get Race
  const [raceListData, setRaceListData] = useState([]);
  
  const getRaceList = () => {
    const response = api
      .get(baseURLMasterData + `raceMaster/get-all`)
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
 
    // to get Generation Number
    const [generationListData, setGenerationListData] = useState([]);
 
    const getGenerationList = () => {
      const response = api
        .get(baseURLMasterData + `generationNumberMaster/get-all`)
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
 
    // to get Line Year
    const [lineYearListData, setLineYearListData] = useState([]);
 
    const getLineYearList = () => {
      const response = api
        .get(baseURLMasterData + `lineNameMaster/get-all`)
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

  const updateSuccess = () => {
    Swal.fire({
      icon: "success",
      title: t("Updated successfully"),
      // text: "You clicked the button!",
    });
  };
  const updateError = (message) => {
    //   Swal.fire({
    //     icon: "error",
    //     title: "Save attempt was not successful",
    //     text: message,
    //   });
    // };
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: t("Attempt was not successful"),
      html: errorMessage,
    });
  };

  const editError = (message) => {
    Swal.fire({
      icon: "error",
      title: message,
      text: t("Something went wrong!"),
    }).then(() => navigate("#"));
  };
  return (
    <Layout title={t("Edit Preparation of Eggs (DFLs)")}>
      <style>{preparationEggsDFLsEditStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
          <Block.HeadBetween>
            <Block.HeadContent>
              <Block.Title tag="h2" className="sh-page-title">{t("Edit Preparation of Eggs (DFLs)")}</Block.Title>
            </Block.HeadContent>
            <Block.HeadContent>
              <ul className="d-flex">
                <li>
                  <Link
                    to="/seriui/Preparation-of-eggs-DFLs-List"
                    className="btn btn-primary btn-md d-md-none sh-cta-btn"
                  >
                    <Icon name="arrow-long-left" />
                    <span>{t("Go To List")}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/seriui/Preparation-of-eggs-DFLs-List"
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
      {/* <Card>
          <Card.Body>
            <Row lg="12" className="g-gs">
              <Col lg="1">
                <Form.Group as={Row} className="form-group" controlId="farm">
                  <Col sm={1}>
                    <Form.Check
                      type="radio"
                      name="lotType"
                      // label="New Lot"
                      value="newLot"
                      checked={selectedLotType === "newLot"}
                      onChange={handleLotTypeChange}
                    />
                  </Col>
                  <Form.Label column sm={9} className="mt-n2" id="farm">
                    New Lot
                  </Form.Label>
                </Form.Group>
              </Col>
              
              <Col lg="1">
                <Form.Group as={Row} className="form-group" controlId="crc">
                  <Col sm={1}>
                    <Form.Check
                      type="radio"
                      name="lotType"
                      value="presentLot"
                      checked={selectedLotType === "presentLot"}
                      onChange={handleLotTypeChange}
                    />
                  </Col>
                  <Form.Label column sm={9} className="mt-n2" id="crc">
                    Present Lot
                  </Form.Label>
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card> */}
        <Form noValidate validated={validated} onSubmit={postData}>
          <Row className="g-3 ">
            <div>
              <Row className="g-gs">
                <Col lg="12">
                  <Block>
                    <Card className="sh-section-card">
                      <Card.Header className="sh-section-header">
                        <Icon name="grid" />
                        <span>{t("Edit Preparation of Eggs (DFLs)")}</span>
                      </Card.Header>
                      <Card.Body>
                        <Row className="g-gs">
                        {/* <Col lg="4">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                      Mulberry Variety<span className="text-danger">*</span>
                    </Form.Label>
                    <div className="form-control-wrap">
                      <Form.Select
                        name="varietyId"
                        value={data.varietyId}
                        onChange={handleInputs}
                        onBlur={() => handleInputs}
                        // multiple
                        required
                        isInvalid={
                          data.varietyId === undefined || data.varietyId === "0"
                        }
                      >
                        <option value="">Select Mulberry Variety</option>
                        {varietyListData.map((list) => (
                          <option
                            key={list.mulberryVarietyId}
                            value={list.mulberryVarietyId}
                          >
                            {list.mulberryVarietyName}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        Mulberry Variety is required
                      </Form.Control.Feedback>
                    </div>
                  </Form.Group>
                </Col> */}

                {selectedLotType === "presentLot" && (
            <Col lg="4">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                     {t("Lot Number")}
                    </Form.Label>
                    <Col>
                      <div className="form-control-wrap">
                        <Form.Select
                          name="parentLotNumber"
                          value={data.parentLotNumber}
                          onChange={handleInputs}
                          onBlur={() => handleInputs}
                          // required
                        >
                          <option value="">{t("Select Lot Number")}</option>
                          {lotListData && lotListData.length?(lotListData.map((list) => (
                            <option key={list.id} value={list.parentLotNumber}>
                              {list.parentLotNumber}
                            </option>
                          ))): ""}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                        {t("Lot Number is required")}
                      </Form.Control.Feedback>
                      </div>
                    </Col>
                  </Form.Group>
                </Col> 
                    )}

                    {selectedLotType === "newLot" && (
                      <Col lg="4">
                  <Form.Group className="form-group mt-n4">
                    <Form.Label>
                     {t("Cocoon Lot Number")}
                    </Form.Label>
                    <Col>
                      <div className="form-control-wrap">
                        <Form.Select
                          name="parentLotNumber"
                          value={data.parentLotNumber}
                          onChange={handleInputs}
                          onBlur={() => handleInputs}
                          // required
                        >
                          <option value="">{t("Select Lot Number")}</option>
                          {lotListData && lotListData.length?(lotListData.map((list) => (
                            <option key={list.id} value={list.parentLotNumber}>
                              {list.parentLotNumber}
                            </option>
                          ))): ""}
                        </Form.Select>
                        <Form.Control.Feedback type="invalid">
                        {t("Lot Number is required")}
                      </Form.Control.Feedback>
                      </div>
                    </Col>
                  </Form.Group>
                </Col> 
                    )}
                <Col lg="4">
                      <Form.Group className="form-group mt-n4">
                        <Form.Label>
                          {t("Race")}<span className="text-danger">*</span>
                        </Form.Label>
                        <Col>
                          <div className="form-control-wrap">
                            <Form.Select
                              name="raceId"
                              value={data.raceId}
                              onChange={handleInputs}
                              onBlur={() => handleInputs}
                              required
                            >
                              <option value="">{t("Select Race")}</option>
                              {raceListData.map((list) => (
                                <option
                                  key={list.raceMasterId}
                                  value={list.raceMasterId}
                                >
                                  {list.raceMasterName}
                                </option>
                              ))}
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">
                              {t("Race is required")}
                            </Form.Control.Feedback>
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
                              name="lineNameId"
                              value={data.lineNameId}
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
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="numberOfCocoonsCB">
                              {t("Cocoon's Purchased in Kg's")}
                                {/* <span className="text-danger">*</span> */}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="numberOfCocoonsCB"
                                  name="numberOfCocoonsCB"
                                  value={data.numberOfCocoonsCB}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Enter Cocoon's Purchased (in Kg's / Nos)")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                Cocoon's Purchased (in Kg's / Nos) is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>


                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="selectedCocoon">
                              {t("Selected Cocoon's in Nos")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="selectedCocoonsNo"
                                  name="selectedCocoonsNo"
                                  value={data.selectedCocoonsNo}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Selected Cocoon's in Nos")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                Selected Cocoon's in Nos is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="rejectedCocoon">
                              {t("Rejected Cocoon's in Nos")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="rejectedCocoon"
                                  name="rejectedCocoonsNo"
                                  value={data.rejectedCocoonsNo}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Rejected Cocoon's in Nos")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                Rejected Cocoon's in Nos is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="numberOfPairs">
                              {t("No of Pairs(Selected)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="pairNoSelectedCocoonsNo"
                                  name="pairNoSelectedCocoonsNo"
                                  value={data.pairNoSelectedCocoonsNo}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("No of Pairs(Selected)")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                No of Pairs(Selected) is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="numberOfPairs">
                              {t("No of Pairs(Rejected)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="pairNoRejectedCocoonsNo"
                                  name="pairNoRejectedCocoonsNo"
                                  value={data.pairNoRejectedCocoonsNo}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("No of Pairs(Rejected)")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                No of Pairs(Rejected) is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>


                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="eggRecoveryPercentage">
                              {t("Err %(Selected Cocoon's)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="errPerSelectedCocoonsNo"
                                  name="errPerSelectedCocoonsNo"
                                  value={data.errPerSelectedCocoonsNo}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Err %(Selected Cocoon's)")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                Err %(Selected Cocoon's) is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="eggRecoveryPercentage">
                              {t("Err %(Rejected Cocoon's)")}
                                {/* <span className="text-danger">*</span> */}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="errPerRejectedCocoonsNo"
                                  name="errPerRejectedCocoonsNo"
                                  value={data.errPerRejectedCocoonsNo }
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Err %(Rejected Cocoon's)")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                Err %(Rejected Cocoon's) is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="eggRecoveryPercentage">
                                {t("Egg Recovery %")}
                                {/* <span className="text-danger">*</span> */}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="eggRecoveryPercentage"
                                  name="eggRecoveryPercentage"
                                  value={data.eggRecoveryPercentage}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Egg Recovery %")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                  Egg Recovery % is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>

                          {/* <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="testResults">
                                Remaining DFLs 
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="remainingDFLs"
                                  name="remainingDfls"
                                  value={data.remainingDfls}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder="Remaining DFLs"
                                  // required
                                />
                                
                              </div>
                            </Form.Group>
                          </Col> */}


                          {/* <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label>
                                Certification (Yes/No)
                                <span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Select
                                  name="certification"
                                  value={data.certification}
                                  onChange={handleInputs}
                                  required
                                  isInvalid={
                                    data.certification === undefined ||
                                    data.certification === "0"
                                  }
                                >
                                  <option value="">
                                    Select Certification{" "}
                                  </option>
                                  <option value="1">Yes</option>
                                  <option value="2">No</option>
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                  Certification is required
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col> */}


                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="secondParentLotNumber">
                                {t("Second Source Lot Number")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="secondParentLotNumber"
                                  name="secondParentLotNumber"
                                  value={data.secondParentLotNumber}
                                  onChange={handleInputs}
                                  type="text"
                                  placeholder={t("Second Source Lot Number")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="rejectedPairsExamined">
                                {t("Rejected Pairs (Examined)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="rejectedPairsExamined"
                                  name="rejectedPairsExamined"
                                  value={data.rejectedPairsExamined}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Rejected Pairs (Examined)")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="rejectedPairsOther">
                                {t("Rejected Pairs (Other)")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="rejectedPairsOther"
                                  name="rejectedPairsOther"
                                  value={data.rejectedPairsOther}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Rejected Pairs (Other)")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="pebrineDiseaseBeds">
                                {t("Pebrine Disease Beds")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="pebrineDiseaseBeds"
                                  name="pebrineDiseaseBeds"
                                  value={data.pebrineDiseaseBeds}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Pebrine Disease Beds")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="numberOfBeds">
                                {t("Number of Beds")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="numberOfBeds"
                                  name="numberOfBeds"
                                  value={data.numberOfBeds || ""}
                                  onChange={handleInputs}
                                  type="number"
                                  min="0"
                                  placeholder={t("Number of Beds")}
                                />
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="4">
                            <Form.Group className="form-group mt-n3">
                              <Form.Label htmlFor="lowYield">
                                {t("Low Yield")}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="lowYield"
                                  name="lowYield"
                                  value={data.lowYield || ""}
                                  onChange={handleInputs}
                                  type="number"
                                  min="0"
                                  placeholder={t("Low Yield")}
                                />
                              </div>
                            </Form.Group>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>

                    <Card className="mb-4 sh-section-card">
                      <Card.Header className="sh-section-header d-flex align-items-center justify-content-between">
                        <span className="d-inline-flex align-items-center gap-2">
                          <Icon name="layers" />
                          <span>{t("Multiple DFL Details")}</span>
                        </span>
                        {batchesLoaded && (
                          <Button type="button" variant="primary" size="sm" onClick={addDflBatch} className="d-inline-flex align-items-center gap-1">
                            <Icon name="plus" />
                            <span>{t("Add DFL Details")}</span>
                          </Button>
                        )}
                      </Card.Header>
                      <Card.Body>
                        <div className="sh-dfl-batch">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <strong>{t("DFL Details")} 1</strong>
                          </div>
                        <Row className="g-3">
                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="dateOfMothEmergence">
                                {t("Date of moth emergence")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                {isDateOfMothEmergence && (
                                  <DatePicker
                                    selected={
                                      new Date(data.dateOfMothEmergence) || null
                                    }
                                    onChange={(date) =>
                                      handleDateChange(
                                        date,
                                        "dateOfMothEmergence"
                                      )
                                    }
                                    peekNextMonth
                                    showMonthDropdown
                                    showYearDropdown
                                    dropdownMode="select"
                                    // minDate={new Date()}
                                    dateFormat="dd/MM/yyyy"
                                    className="form-control"
                                    required
                                  />
                                )}

                                <Form.Control.Feedback type="invalid">
                                  {t("Date of moth emergence is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="laidOnDate">
                                {t("Laid On Date")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                {isLaidOnDate && (
                                  <DatePicker
                                    selected={new Date(data.laidOnDate) || null}
                                    onChange={(date) =>
                                      handleDateChange(date, "laidOnDate")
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
                                )}

                                <Form.Control.Feedback type="invalid">
                                  {t("Laid On Date is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="eggSheetSerialNumber">
                                {t("Egg sheet serial number")}
                                {/* <span className="text-danger">*</span> */}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="eggSheetSerialNumber"
                                  name="eggSheetSerialNumber"
                                  value={data.eggSheetSerialNumber}
                                  onChange={handleInputs}
                                  type="text"
                                  placeholder={t("Egg sheet serial number")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                  Egg sheet serial number is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>
                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="numberOfPairs">
                                {t("Number of pairs")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="numberOfPairs"
                                  name="numberOfPairs"
                                  value={data.numberOfPairs}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Number of pairs")}
                                  required
                                />
                                <Form.Control.Feedback type="invalid">
                                  {t("Number of pairs is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="numberOfRejection">
                                {t("Number of DFL's Rejection")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="numberOfRejection"
                                  name="numberOfRejection"
                                  value={data.numberOfRejection}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("Number of DFL's Rejection")}
                                  required
                                />
                                <Form.Control.Feedback type="invalid">
                                  {t("Number of DFL's Rejection is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>

                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="dflsObtained">
                                {t("DFLs obtained")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="dflsObtained"
                                  name="dflsObtained"
                                  value={data.dflsObtained}
                                  onChange={handleInputs}
                                  type="number"
                                  placeholder={t("DFLs obtained")}
                                  readOnly
                                  required
                                />
                                <Form.Control.Feedback type="invalid">
                                  {t("DFLs obtained is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>
                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label>
                              {t("Test results")}<span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Select
                                  name="testResults"
                                  value={data.testResults}
                                  onChange={handleInputs}
                                  required
                                  isInvalid={
                                    data.testResults === undefined ||
                                    data.testResults === "0"
                                  }
                                >
                                  <option value="">
                                    {t("Select Test Results")}
                                  </option>
                                  <option value="Diseased">{t("Diseased")}</option>
                                  <option value="Disease-Free">{t("Disease-Free")}</option>
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                {t("Test Results is required")}
                                </Form.Control.Feedback>
                              </div>
                            </Form.Group>
                          </Col>
                          <Col lg="3" md="4">
                            <Form.Group className="form-group">
                              <Form.Label htmlFor="additionalRemarks">
                                {t("Additional remarks")}
                                {/* <span className="text-danger">*</span> */}
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Control
                                  id="additionalRemarks"
                                  name="additionalRemarks"
                                  value={data.additionalRemarks}
                                  onChange={handleInputs}
                                  type="text"
                                  placeholder={t("Additional remarks")}
                                  // required
                                />
                                {/* <Form.Control.Feedback type="invalid">
                                  Additional remarks is required
                                </Form.Control.Feedback> */}
                              </div>
                            </Form.Group>
                          </Col>
                        </Row>
                        </div>
                        {batchesLoaded && (
                          <>
                        {dflBatches.length === 0 ? (
                          <div className="text-muted small">
                            {t("If this lot has more DFL batches, click Add DFL Details to enter each batch here. They are saved together with this lot.")}
                          </div>
                        ) : (
                          dflBatches.map((batch, index) => (
                            <div key={batch.id ?? `new-${index}`} className="sh-dfl-batch">
                              <div className="d-flex align-items-center justify-content-between mb-2">
                                <strong>{t("DFL Details")} {index + 2}</strong>
                                <Button type="button" variant="outline-danger" size="sm" onClick={() => removeDflBatch(index)} className="d-inline-flex align-items-center gap-1">
                                  <Icon name="trash" />
                                  <span>{t("Remove")}</span>
                                </Button>
                              </div>
                              <Row className="g-3">
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Date of moth emergence")}<span className="text-danger">*</span></Form.Label>
                                <div className="form-control-wrap">
                                  <DatePicker
                                    selected={batch.dateOfMothEmergence}
                                    onChange={(date) => handleBatchInput(index, "dateOfMothEmergence", date)}
                                    peekNextMonth
                                    showMonthDropdown
                                    showYearDropdown
                                    dropdownMode="select"
                                    dateFormat="dd/MM/yyyy"
                                    className="form-control"
                                    required
                                  />
                                </div>
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Laid On Date")}<span className="text-danger">*</span></Form.Label>
                                <div className="form-control-wrap">
                                  <DatePicker
                                    selected={batch.laidOnDate}
                                    onChange={(date) => handleBatchInput(index, "laidOnDate", date)}
                                    peekNextMonth
                                    showMonthDropdown
                                    showYearDropdown
                                    dropdownMode="select"
                                    dateFormat="dd/MM/yyyy"
                                    className="form-control"
                                    required
                                  />
                                </div>
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Egg sheet serial number")}</Form.Label>
                                <Form.Control
                                  type="text"
                                  value={batch.eggSheetSerialNumber}
                                  onChange={(e) => handleBatchInput(index, "eggSheetSerialNumber", e.target.value)}
                                  placeholder={t("Egg sheet serial number")}
                                />
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Number of pairs")}<span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                  type="number"
                                  value={batch.numberOfPairs}
                                  onChange={(e) => handleBatchInput(index, "numberOfPairs", e.target.value)}
                                  placeholder={t("Number of pairs")}
                                  required
                                />
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Number of DFL's Rejection")}<span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                  type="number"
                                  value={batch.numberOfRejection}
                                  onChange={(e) => handleBatchInput(index, "numberOfRejection", e.target.value)}
                                  placeholder={t("Number of DFL's Rejection")}
                                  required
                                />
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("DFLs obtained")}<span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                  type="number"
                                  value={batch.dflsObtained}
                                  onChange={(e) => handleBatchInput(index, "dflsObtained", e.target.value)}
                                  placeholder={t("DFLs obtained")}
                                  readOnly
                                  required
                                />
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Test results")}<span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                  value={batch.testResults}
                                  onChange={(e) => handleBatchInput(index, "testResults", e.target.value)}
                                  required
                                >
                                  <option value="">{t("Select Test Results")}</option>
                                  <option value="Diseased">{t("Diseased")}</option>
                                  <option value="Disease-Free">{t("Disease-Free")}</option>
                                </Form.Select>
                              </Form.Group>
                            </Col>
                            <Col lg="3" md="4">
                              <Form.Group className="form-group">
                                <Form.Label>{t("Additional remarks")}</Form.Label>
                                <Form.Control
                                  type="text"
                                  value={batch.additionalRemarks}
                                  onChange={(e) => handleBatchInput(index, "additionalRemarks", e.target.value)}
                                  placeholder={t("Additional remarks")}
                                />
                              </Form.Group>
                            </Col>
                              </Row>
                            </div>
                          ))
                        )}
                        <div className="sh-dfl-total mt-3">
                          {t("Total DFLs obtained for this lot")}: <strong>{mainDfls + batchDflsTotal}</strong>
                          {dflBatches.length > 0 && (
                            <span className="text-muted ms-2">
                              ({t("Main entry")} {mainDfls} + {t("Additional")} {batchDflsTotal})
                            </span>
                          )}
                        </div>
                          </>
                        )}
                      </Card.Body>
                    </Card>

                     <Card className="mb-4 sh-section-card">
                        <Card.Header className="sh-section-header">
                          <Icon name="hash" />
                          <span>{t("Lot Number Generation")}</span>
                        </Card.Header>
                        <Card.Body>
                          <Row>
                            <Col lg="12">
                              {/* <Form.Group className="form-group mt-n3">
                                <Form.Label>
                                  {t("Do you need to generate autogenerated lot number?")}{" "}
                                  <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="form-control-wrap">
                                  <Form.Check
                                    inline
                                    label={t("Yes")}
                                    type="radio"
                                    name="autoGenerateLot"
                                    id="autoYes"
                                    value="yes"
                                    checked={data.autoGenerateLot === "yes"}
                                    onChange={handleInputs}
                                  />
                                  <Form.Check
                                    inline
                                    label={t("No")}
                                    type="radio"
                                    name="autoGenerateLot"
                                    id="autoNo"
                                    value="no"
                                    checked={data.autoGenerateLot === "no"}
                                    onChange={handleInputs}
                                  />
                                  {!data.autoGenerateLot && (
                                    <div className="text-danger small mt-1">
                                      {t("Please select Yes or No")}
                                    </div>
                                  )}
                                </div>
                              </Form.Group> */}
                              <Form.Group className="form-group mt-n3">
                              <Form.Label>
                                {t("Do you need to generate autogenerated lot number?")}{" "}
                                <span className="text-danger">*</span>
                              </Form.Label>
                              <div className="form-control-wrap">
                                <Form.Check
                                  inline
                                  label={t("Yes")}
                                  type="radio"
                                  name="autoGenerateLot"
                                  id="autoYes"
                                  value="yes"
                                  checked={data.autoGenerateLot === "yes"}
                                  onChange={handleInputs}
                                />
                                <Form.Check
                                  inline
                                  label={t("No")}
                                  type="radio"
                                  name="autoGenerateLot"
                                  id="autoNo"
                                  value="no"
                                  checked={data.autoGenerateLot === "no"}
                                  onChange={handleInputs}
                                />
    
                                {/* HIDDEN input for validation */}
                                <input
                                  type="text"
                                  style={{ display: "none" }}
                                  required
                                  value={data.autoGenerateLot}
                                  onChange={() => {}} // Dummy handler
                                />
    
                                {/* Optional manual error message (visible only if form is invalidated manually) */}
                                {!data.autoGenerateLot && validated && (
                                  <div className="text-danger small mt-1">
                                    {t("Please select Yes or No")}
                                  </div>
                                )}
                              </div>
                            </Form.Group>
    
                            </Col>
    
                            <Col lg="4">
                              <Form.Group className="form-group mt-2">
                                <Form.Label>
                                  {t("Lot Number")} <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="form-control-wrap">
                                  <Form.Control
                                    type="text"
                                    name="lotNumber"
                                    value={data.lotNumber}
                                    onChange={handleInputsForLotNumber}
                                    onBlur={handleInputsForLotNumber}
                                    disabled={data.autoGenerateLot !== "no"}
                                    required={data.autoGenerateLot === "no"}
                                    isInvalid={
                                      data.autoGenerateLot === "no" &&
                                      (!data.lotNumber || data.lotNumber.trim() === "")
                                    }
                                    placeholder={t("Enter Lot Number")}
                                  />
                                  <Form.Control.Feedback type="invalid">
                                    {t("Lot Number is required")}
                                  </Form.Control.Feedback>
                                </div>
                              </Form.Group>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                  </Block>
                  <div className="gap-col mt-2 sh-actions-bar">
                    <ul className="d-flex align-items-center justify-content-center gap g-3">
                      <li>
                        {/* <Button type="button" variant="primary" onClick={postData}> */}
                        <Button type="submit" variant="primary"  disabled={isSubmitting} className="sh-save-btn">
                          <Icon name="save" />
                          <span>{t("Update")}</span>
                        </Button>
                      </li>
                      <li>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={clear}
                          className="sh-cancel-btn"
                        >
                          <Icon name="cross" />
                          <span>{t("Clear")}</span>
                        </Button>
                      </li>
                {/* <li>
                  <Link
                    to="/seriui/Maintenance-of-mulberry-Garden-in-the-Farms-list"
                    className="btn btn-secondary border-0"
                  >
                   Cancel
                  </Link>
                </li> */}
                    </ul>
                  </div>
                </Col>
              </Row>
            </div>
          </Row>
        </Form>
      </Block>
    </Layout>
  );
}

const preparationEggsDFLsEditStyles = `
  .sh-dfl-batch {
    border: 1px solid #e3e8ef;
    border-radius: 8px;
    padding: 14px 16px;
    margin-bottom: 14px;
    background: #fafbfd;
  }
  .sh-dfl-total {
    padding: 10px 14px;
    border-radius: 8px;
    background: #eef5ff;
    color: #1f3b63;
  }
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

export default PreparationofeggsDFLsEdit;
