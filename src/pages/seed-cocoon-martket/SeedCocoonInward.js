import { Card, Form, Row, Col, Modal, Button } from "react-bootstrap";
import { Link } from "react-router-dom";
import Layout from "../../layout/default";
import Block from "../../components/Block/Block";
import { Select, Icon } from "../../components";

import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import DatePicker from "react-datepicker";

import React from "react";
import { useState, useEffect } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import api from "../../../src/services/auth/api";
import { useTranslation } from "react-i18next";

const baseURL = process.env.REACT_APP_API_BASE_URL_MARKET_AUCTION;
const baseURL1 = process.env.REACT_APP_API_BASE_URL_MASTER_DATA;
const baseURL2 = process.env.REACT_APP_API_BASE_URL_REGISTRATION;
const baseURLReport = process.env.REACT_APP_API_BASE_URL_REPORT;
const baseURLChawki = process.env.REACT_APP_API_BASE_URL_CHAWKI_MANAGEMENT;

const seedCocoonInwardStyles = `
  .sh-page-header {
    padding: 20px 24px;
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%);
    border-radius: 12px;
    border: none;
    box-shadow: 0 6px 18px rgba(30, 103, 168, 0.22);
    margin-bottom: 22px;
  }
  .sh-page-title { margin-bottom: 4px; color: #ffffff !important; font-weight: 700; letter-spacing: 0.2px; }
  .sh-form-wrap { background: #eef2f8; border-radius: 14px; padding: 18px; }
  .sh-form-wrap .card { border: none; border-radius: 12px !important; box-shadow: 0 4px 14px rgba(30, 103, 168, 0.1); overflow: hidden; }
  .sh-form-wrap .card-header { border-bottom: none !important; }
  .sh-form-wrap .form-label { font-weight: 600; color: #2b3a55; font-size: 13.5px; }
  .sh-form-wrap .form-control, .sh-form-wrap .form-select {
    border-radius: 8px; border: 1px solid #dbe4f0; padding: 9px 12px; font-size: 13.5px;
  }
  .sh-form-wrap .form-control:focus, .sh-form-wrap .form-select:focus {
    border-color: #3b8dd6; box-shadow: 0 0 0 0.2rem rgba(59, 141, 214, 0.15);
  }
  .sh-save-btn {
    background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important; border: none !important;
    font-weight: 600; padding: 8px 22px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px;
    box-shadow: 0 4px 12px rgba(30, 103, 168, 0.25);
  }
  .sh-modal-content { border-radius: 12px !important; border: 1px solid #e3ebf6 !important; overflow: hidden; }
  .sh-modal-content .modal-header { background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%); border-bottom: none; padding: 16px 22px; }
  .sh-modal-content .modal-header .btn-close { filter: brightness(0) invert(1); opacity: 0.85; }
  .sh-modal-content .modal-title { color: #ffffff; font-weight: 700; }
  .sh-modal-content .modal-body { padding: 22px 24px; }
  .sh-modal-content .btn-primary {
    background: linear-gradient(135deg, #1e67a8 0%, #2b7ac0 100%); border: none; border-radius: 8px; font-weight: 600;
  }
  .sh-modal-content .btn-secondary {
    background: #ffffff; color: #e3496a; border: 1.5px solid #e3496a; border-radius: 8px; font-weight: 600;
  }
  .sh-swal-popup { border-radius: 14px !important; }
  .sh-swal-confirm { background: linear-gradient(90deg, #1e67a8 0%, #2b7ac0 60%, #3b8dd6 100%) !important; border-radius: 8px !important; font-weight: 600 !important; }
  .sh-swal-cancel { background: #ffffff !important; color: #c43257 !important; border: 1px solid #e3496a !important; border-radius: 8px !important; font-weight: 600 !important; }
`;

function SeedCocoonInward() {
  const { t } = useTranslation();
  const [farmerDetails, setFarmerDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const [farmer, setFarmer] = useState({
    text: "",
    select: "mobileNumber",
  });

  // Below for modal window for personal details
  const [showModal, setShowModal] = useState(false);
  const handleShowModal = () => setShowModal(true);
  const handleCloseModal = () => setShowModal(false);

  // Below for modal window for FC details
  const [showModalFC, setShowModalFC] = useState(false);
  const handleShowModalFC = () => {
    // getDocumentFile()
    pathList.forEach((path) => {
      // getDocumentFile(path);
    });
    setShowModalFC(true);
  };
  const handleCloseModalFC = () => {
    setSelectedDocumentFile([]);
    setShowModalFC(false);
  };

  // Below for modal window for Crop details
  const [showModalCrop, setShowModalCrop] = useState(false);
  const handleShowModalCrop = () => setShowModalCrop(true);
  const handleCloseModalCrop = () => setShowModalCrop(false);

  // Below for modal window for Initial Weighment
  const [showModalWeighment, setShowModalWeighment] = useState(false);
  const handleShowModalWeighment = () => setShowModalWeighment(true);
  const handleCloseModalWeighment = () => setShowModalWeighment(false);

  // ────────────────────────────────────────────────────────────────────────
  //  Update Bank Details — modal + state + lock check
  //  Mirrors the UpdateBankDetails page so a user can edit the farmer's
  //  bank info inline; blocks the action if the account is locked.
  // ────────────────────────────────────────────────────────────────────────
  const [showBankModal, setShowBankModal] = useState(false);
  const [validatedBank, setValidatedBank] = useState(false);
  const [bankSaving, setBankSaving] = useState(false);
  const [farmerBankReasonList, setFarmerBankReasonList] = useState([]);
  const [bank, setBank] = useState({
    accountImagePath: "",
    farmerId: "",
    farmerBankName: "",
    farmerBankAccountNumber: "",
    farmerBankBranchName: "",
    farmerBankIfscCode: "",
    lock: "",
    remark: "",
    reasonMasterId: "",
  });

  // Pull bank account details for the currently searched farmer.
  const fetchBankDetails = (farmerId) => {
    if (!farmerId) return;
    api
      .get(baseURL2 + `farmer-bank-account/get-by-farmer-id/${farmerId}`)
      .then((response) => {
        if (response?.data?.content) {
          setBank({
            accountImagePath: "",
            remark: "",
            reasonMasterId: "",
            ...response.data.content,
          });
        }
      })
      .catch((err) => {
        // Silent — bank may not exist yet; the modal will still allow input.
        console.error("Failed to fetch bank details:", err);
      });
  };

  // Reason master list (same source as UpdateBankDetails).
  useEffect(() => {
    api
      .get(baseURL1 + `farmerBankAccountReason/get-all`)
      .then((response) => {
        setFarmerBankReasonList(response?.data?.content?.farmerBankAccountReason || []);
      })
      .catch(() => setFarmerBankReasonList([]));
  }, []);

  const handleBankInputs = (e) => {
    const { name, value } = e.target;
    // Mirror UpdateBankDetails: keep IFSC / branch / bank name uppercase.
    if (name === "farmerBankIfscCode" || name === "farmerBankBranchName" || name === "farmerBankName") {
      setBank((prev) => ({ ...prev, [name]: (value || "").toUpperCase() }));
    } else {
      setBank((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Click handler for the "Update Bank Details" button.
  // Refuses the action with a styled alert if the account is locked.
  const handleOpenBankModal = () => {
    if (!farmerDetails?.farmerId) {
      Swal.fire({
        icon: "info",
        title: t("Please Search a Farmer First"),
        text: t("Search and select a farmer before updating bank details."),
        confirmButtonColor: "#1e67a8",
      });
      return;
    }

    // `lock` may come as boolean true/false or as 1/0 — handle both.
    const isLocked =
      bank?.lock === true || bank?.lock === 1 || bank?.lock === "1" || bank?.lock === "true";

    if (isLocked) {
      Swal.fire({
        title: t("Action Not Permitted"),
        html: `
          <div style="padding:6px 4px 8px">
            <div style="background:linear-gradient(135deg,#fff5f5,#fff);border:1.5px solid #feb2b2;border-radius:14px;padding:18px 20px;display:flex;align-items:flex-start;gap:14px;text-align:left">
              <div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#e53e3e,#c53030);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;box-shadow:0 4px 12px rgba(229,62,62,0.35)">🔒</div>
              <div>
                <p style="color:#742a2a;font-size:14px;font-weight:700;margin:0 0 6px">${t("You are not authorised to update these bank details")}</p>
                <p style="color:#9b2c2c;font-size:13px;margin:0 0 8px;line-height:1.6">
                  ${t("This farmer's bank account has been locked by the system.")}
                </p>
                <p style="color:#9b2c2c;font-size:12px;margin:0;line-height:1.55">
                  ${t("Please contact a higher authority to unlock the account before attempting any modification.")}
                </p>
              </div>
            </div>
          </div>`,
        showCloseButton: true,
        confirmButtonText: t("OK"),
        confirmButtonColor: "#e53e3e",
        background: "#fff",
        showClass: { popup: "animate__animated animate__fadeInDown animate__faster" },
        hideClass: { popup: "animate__animated animate__fadeOutUp animate__faster" },
        customClass: { popup: "swal-pop" },
      });
      return;
    }

    setValidatedBank(false);
    setShowBankModal(true);
  };

  const handleCloseBankModal = () => {
    setShowBankModal(false);
    setValidatedBank(false);
  };

  const handleSaveBankDetails = (event) => {
    const form = event.currentTarget;
    event.preventDefault();
    if (form.checkValidity() === false) {
      event.stopPropagation();
      setValidatedBank(true);
      return;
    }
    setBankSaving(true);
    api
      .post(baseURL2 + `farmer-bank-account/edit`, bank)
      .then((response) => {
        setBankSaving(false);
        if (response?.data?.content?.error) {
          Swal.fire({
            icon: "error",
            title: t("Update Failed"),
            html: response.data.content.error_description || t("Could not update bank details."),
            confirmButtonColor: "#e53e3e",
          });
        } else {
          setShowBankModal(false);
          setValidatedBank(false);
          Swal.fire({
            icon: "success",
            title: t("Bank Details Updated"),
            text: t("The farmer's bank details have been updated successfully."),
            confirmButtonColor: "#1e67a8",
          });
          // Refresh bank state so subsequent reads (incl. lock) are current.
          if (farmerDetails?.farmerId) fetchBankDetails(farmerDetails.farmerId);
        }
      })
      .catch((err) => {
        setBankSaving(false);
        const msg =
          err?.response?.data?.validationErrors
            ? Object.values(err.response.data.validationErrors).join("<br>")
            : t("Could not update bank details. Please try again.");
        Swal.fire({
          icon: "error",
          title: t("Update Failed"),
          html: msg,
          confirmButtonColor: "#e53e3e",
        });
      });
  };

  // For handle Date
  const handleDateChange = (date, type) => {
    setData({ ...data, [type]: date });
  };

  // handle intial Weighment
  const [validatedInitialWeighment, setValidatedInitialWeighment] =
    useState(false);
  const handleinitialWeighment = (e) => {
    const form = e.currentTarget;
    if (form.checkValidity() === false) {
      e.preventDefault();
      e.stopPropagation();
      setValidatedInitialWeighment(true);
    } else {
      e.preventDefault();
      // setFamilyMembersList((prev) => [...prev, familyMembers]);
      // setFamilyMembers({
      //   relationshipId: "",
      //   farmerFamilyName: "",
      // });
      setShowModalWeighment(false);
      setValidatedInitialWeighment(false);
    }
    // e.preventDefault();
  };

  const [validated, setValidated] = useState(false);
  const [validatedDisplay, setValidatedDisplay] = useState(false);

  const [isActive, setIsActive] = useState(false);
  const [bankLockError, setBankLockError] = useState(false);
  const [cropDetailsEmpty, setCropDetailsEmpty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // const display = (event) => {
  //   const form = event.currentTarget;
  //   if (form.checkValidity() === false) {
  //     event.preventDefault();
  //     event.stopPropagation();
  //     setValidatedDisplay(true);
  //   } else {
  //     event.preventDefault();

  //     // Reset data state
  //     setData({
  //       farmerId: "",
  //       sourceMasterId: "",
  //       raceMasterId: "",
  //       dflCount: "",
  //       estimatedWeight: "",
  //       numberOfLot: "",
  //       numberOfSmallBin: "",
  //       numberOfBigBin: "",
  //       dflLotNumber: "",  // Initial values are empty
  //       lotVariety: "",
  //       lotParentalLevel: "",
  //       marketId: localStorage.getItem("marketId"),
  //       godownId: localStorage.getItem("godownId") ? localStorage.getItem("godownId") : 0,
  //     });

  //     setValidatedDisplay(false);
  //     setFarmerDetails({});
  //     setAllotedLotList([]);
  //     setBigBinList([]);
  //     setSmallBinList([]);

  //     const { text, select } = farmer;
  //     let sendData = {
  //       text,
  //       type: select,
  //     };

  //     setLoading(true);
  //     api
  //       .post(
  //         baseURL2 +
  //           `farmer/get-farmer-details-by-fruits-id-or-mobile-number-or-csb-register-number`,
  //         sendData
  //       )
  //       .then((response) => {
  //         if (response.data && response.data.length > 0) {
  //           const farmerResponse = response.data[0]; // Accessing the first farmer's details

  //           // Update state with farmer details
  //           setFarmerDetails(farmerResponse);
  //           setData((prev) => ({
  //             ...prev,
  //             farmerId: farmerResponse.farmerId,
  //             dflLotNumber: farmerResponse.numbersOfDfls,  // Set dflLotNumber from response
  //             lotVariety: farmerResponse.raceOfDfls,       // Set lotVariety from response
  //             lotParentalLevel: farmerResponse.lotNumberRsp // Set lotParentLevel from response
  //           }));
  //
  //           setLoading(false);
  //           setIsActive(true);
  //         } else {
  //           searchError("No details found");
  //         }
  //       })
  //       .catch((err) => {
  //         console.error("Error fetching farmer details:", err);
  //         if (err.response?.data?.validationErrors) {
  //           searchError(err.response.data.validationErrors);
  //         } else {
  //           Swal.fire({
  //             icon: "warning",
  //             title: "Details not Found",
  //           });
  //         }
  //         setFarmerDetails({});
  //         setLoading(false);
  //       });
  //   }
  // };
  const display = (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidatedDisplay(true);
    } else {
      event.preventDefault();

      // Reset data state
      setData({
        farmerId: "",
        sourceMasterId: "",
        raceMasterId: "",
        dflCount: "",
        estimatedWeight: "",
        numberOfLot: "",
        numberOfSmallBin: "",
        numberOfBigBin: "",
        dflLotNumber: "", // Initial values are empty
        lotVariety: "",
        lotParentalLevel: "",
        spunFromDate: "",
        spunToDate: "",
        marketId: localStorage.getItem("marketId"),
        godownId: localStorage.getItem("godownId")
          ? localStorage.getItem("godownId")
          : 0,
      });

      setValidatedDisplay(false);
      setFarmerDetails({});
      setAllotedLotList([]);
      setBigBinList([]);
      setSmallBinList([]);

      const { text, select } = farmer;
      let sendData = {
        text,
        type: select,
      };

      setBankLockError(false);
      setLoading(true);
      api
        .post(
          baseURL2 +
            `farmer/get-farmer-details-by-fruits-id-or-mobile-number-or-csb-register-number`,
          sendData
        )
        .then((response) => {
          const resData = response.data;

          // Check for errorMessages in the response body (200 with error content)
          if (resData?.errorMessages && resData.errorMessages.length > 0) {
            const apiMsg =
              resData.errorMessages[0]?.message?.[0]?.message ||
              resData.errorMessages[0]?.message ||
              "Validation error from server.";
            showFarmerSearchError(apiMsg);
            setLoading(false);
            return;
          }

          if (Array.isArray(resData) && resData.length > 0) {
            const farmerResponse = resData[0];
            setFarmerDetails(farmerResponse);
            setData((prev) => ({
              ...prev,
              farmerId: farmerResponse.farmerId,
            }));
            getIdList(farmerResponse.farmerId);
            fetchBankDetails(farmerResponse.farmerId);
            setLoading(false);
            setIsActive(true);
          } else {
            searchError("No details found");
            setLoading(false);
          }
        })
        .catch((err) => {
          console.error("Error fetching farmer details:", err);
          const errData = err.response?.data;
          if (errData?.errorMessages && errData.errorMessages.length > 0) {
            const apiMsg =
              errData.errorMessages[0]?.message?.[0]?.message ||
              errData.errorMessages[0]?.message ||
              "Validation error from server.";
            showFarmerSearchError(apiMsg);
          } else if (errData?.validationErrors) {
            searchError(errData.validationErrors);
          } else {
            Swal.fire({
              icon: "warning",
              title: t("Details not Found"),
            });
          }
          setFarmerDetails({});
          setLoading(false);
        });
    }
  };
  const [fitnessLotOptions, setFitnessLotOptions] = useState([]);
const [selectedParentalLotNumber, setSelectedParentalLotNumber] = useState("");


  const [prepareEggs, setPrepareEggs] = useState([]);
  const [pathList, setPathList] = useState([]);
//   const getIdList = (farmerId) => {
//   setLoading(true);
//   api
//     .get(`${baseURLChawki}cropInspection/getFitnessCertificatePath/${farmerId}`)
//     .then((response) => {
//       const dataResponse = response.data || [];

//       setPrepareEggs(dataResponse);
//       setFitnessLotOptions(dataResponse);
//       setPathList([]);
//       setSelectedDocumentFile([]);

//       if (dataResponse.length > 0) {
//         dataResponse.forEach((data) => {
//           if (data.fitnessCertificatePath) {
//             setPathList((prev) => [...prev, data.fitnessCertificatePath]);
//             getDocumentFile(data.fitnessCertificatePath);
//           }
//         });

//         if (dataResponse.length === 1) {
//           const singleLot = dataResponse[0];

//           // Automatically assign values from the only available entry
//           setSelectedParentalLotNumber(singleLot.lotNumberRsp);
//           setData((prev) => ({
//             ...prev,
//             lotParentalLevel: singleLot.lotNumberRsp,
//             dflLotNumber: singleLot.numbersOfDfls,
//             lotVariety: singleLot.raceOfDfls,
//           }));
//         } else {
//           // Multiple entries - wait for user to input
//           setSelectedParentalLotNumber("");
//           setData((prev) => ({
//             ...prev,
//             lotParentalLevel: "",
//             dflLotNumber: "",
//             lotVariety: "",
//           }));
//         }
//       } else {
//         setPrepareEggs([]);
//         setFitnessLotOptions([]);
//         setPathList([]);
//         setSelectedDocumentFile([]);
//       }

//       setLoading(false);
//     })
//     .catch((err) => {
//       console.error(err);
//       setPrepareEggs([]);
//       setFitnessLotOptions([]);
//       setLoading(false);
//     });
// };

const getIdList = (farmerId) => {
  setLoading(true);
  api
    .get(`${baseURLChawki}cropInspection/getFitnessCertificatePath/${farmerId}`)
    .then(async (response) => {   // ✅ make callback async
      const dataResponse = response.data || [];

      setPrepareEggs(dataResponse);
      setFitnessLotOptions(dataResponse);
      setPathList([]);
      setSelectedDocumentFile([]);

      if (dataResponse.length > 0) {
        setCropDetailsEmpty(false);
        // Fetch all files in parallel
        const updatedData = await Promise.all(
          dataResponse.map(async (data) => {
            // if (data.fitnessCertificatePath) {
            //   const url = await getDocumentFile(data.fitnessCertificatePath);
            //   return { ...data, previewUrl: url };
            // }
            return data;
          })
        );

        setPrepareEggs(updatedData);

        if (dataResponse.length === 1) {
          const singleLot = dataResponse[0];

          // Automatically assign values from the only available entry
          setSelectedParentalLotNumber(singleLot.lotNumberRsp);
          setData((prev) => ({
            ...prev,
            lotParentalLevel: singleLot.lotNumberRsp,
            dflLotNumber: singleLot.numbersOfDfls,
            lotVariety: singleLot.raceOfDfls,
            spunFromDate: singleLot.spunFromDate,
            spunToDate: singleLot.spunToDate,
            fruitsId: singleLot.fruitsId,
            saleAndDisposalId: singleLot.saleAndDisposalId || "",
          }));
        } else {
          // Multiple entries - wait for user to input
          setSelectedParentalLotNumber("");
          setData((prev) => ({
            ...prev,
            lotParentalLevel: "",
            dflLotNumber: "",
            lotVariety: "",
           spunFromDate: "",
           spunToDate: "",
           fruitsId: "",
          }));
        }
      } else {
        setPrepareEggs([]);
        setFitnessLotOptions([]);
        setPathList([]);
        setSelectedDocumentFile([]);
        setCropDetailsEmpty(true);
        Swal.fire({
          icon: "warning",
          title: t("No Crop Details Available"),
          html: `
            <div style="text-align:center; padding: 4px 0 8px;">
              <div style="font-size:48px; margin-bottom:12px;">🌱</div>
              <p style="font-size:15px; color:#444; margin-bottom:8px; font-weight:500;">
                ${t("Crop inspection details are not available for this farmer.")}
              </p>
              <p style="font-size:13px; color:#718096;">
                ${t("Please contact the TSC (Technical Service Centre) to conduct the crop inspection and update the records before proceeding.")}
              </p>
            </div>`,
          confirmButtonText: t("Understood"),
          confirmButtonColor: "#1e67a8",
          customClass: {
            popup: "swal-pop",
            confirmButton: "swal-confirm-btn",
          },
        });
      }

      setLoading(false);
    })
    .catch((err) => {
      console.error(err);
      setPrepareEggs([]);
      setFitnessLotOptions([]);
      setLoading(false);
    });
};



  // const getIdList = (farmerId) => {
  //   setLoading(true);
  //   api
  //     .get(
  //       `${baseURLChawki}cropInspection/getFitnessCertificatePath/${farmerId}`
  //     )
  //     // .then((response) => {
  //     //   if (response.data.length > 0) {
  //     //     const dataResponse = response.data;
  //     //     setPrepareEggs(response.data); // Set to the entire array
  //     //     dataResponse.forEach((data) => {
  //     //       if (data.fitnessCertificatePath) {
  //     //         setPathList((prev) => [...prev, data.fitnessCertificatePath]);
  //     //       }
  //     //     });
  //     //   } else {
  //     //     setPrepareEggs([]); // Handle empty response
  //     //   }
  //     //   // setLoading(false);
  //     //   // handleShowModal1();
  //     // })
  //     .then((response) => {
  //       if (response.data.length > 0) {
  //         const dataResponse = response.data|| [];
  //         setPrepareEggs(dataResponse);
  //         setFitnessLotOptions(dataResponse);
  //         setPathList([]); // clear previous paths
  //         setSelectedDocumentFile([]); // clear previous file previews
  //         dataResponse.forEach((data) => {
  //           if (data.fitnessCertificatePath) {
  //             setPathList((prev) => [...prev, data.fitnessCertificatePath]);
  //             getDocumentFile(data.fitnessCertificatePath); // <-- fetch image preview
  //           }
  //         });
  //       } else {
  //         setPrepareEggs([]);
  //         setFitnessLotOptions([]);
  //         setPathList([]);
  //         setSelectedDocumentFile([]);
  //       }
  //     })

  //     .catch((err) => {
  //       console.error(err);
  //       setPrepareEggs([]);
  //       setFitnessLotOptions([]);
  //       setLoading(false);
  //     });
  // };

  const handleFarmerIdInputs = (e) => {
    // debugger;
    let { name, value } = e.target;
    setFarmer({ ...farmer, [name]: value });
  };

  const [data, setData] = useState({
    marketId: localStorage.getItem("marketId"),
    godownId: localStorage.getItem("godownId")
      ? localStorage.getItem("godownId")
      : 0,
    farmerId: "",
    sourceMasterId: "",
    raceMasterId: "",
    dflCount: "",
    estimatedWeight: "",
    numberOfLot: 1,
    numberOfSmallBin: 0,
    numberOfBigBin: 1,
    dflLotNumber: "",
    lotVariety: "",
    lotParentalLevel: "",
    spunFromDate: "",
    spunToDate: "",
    dob: new Date(),
  });
  console.log(data);

  const { id } = useParams();
  // const [data] = useState(EducationDatas);
  // const [farmerDetails, setFarmerDetails] = useState({});
  // const [loading, setLoading] = useState(false);

  // let name, value;
  // const handleInputs = (e) => {
  //   // debugger;
  //   name = e.target.name;
  //   value = e.target.value;
  //   // setData({ ...data, [name]: value });
  //   setData((prevData) => {
  //     let updatedData = { ...prevData, [name]: value };
  //     if (name === "estimatedWeight") {
  //       const weight = parseInt(value);
  //       // console.log("hello", marketData.lotWeight);
  //       // debugger;
  //       if (isNaN(weight) || weight <= 0) {
  //         updatedData = {
  //           ...updatedData,
  //           numberOfLot: "",
  //           numberOfBigBin: 1,
  //           numberOfSmallBin: 1,
  //         };
  //       } else if (weight >= marketData.lotWeight) {
  //         updatedData = {
  //           ...updatedData,
  //           numberOfLot: Math.floor(weight / marketData.lotWeight) * 1,
  //         };
  //       } else if (weight < marketData.lotWeight) {
  //         updatedData = { ...updatedData, numberOfLot: 1 };
  //       }
  //     }
  //     return updatedData;
  //   });
  // };

  let name, value;
  const handleInputs = (e) => {
    name = e.target.name;
    value = e.target.value;

    setData((prevData) => {
      let updatedData = { ...prevData, [name]: value };

      if (name === "estimatedWeight") {
        const weight = parseInt(value);

        if (isNaN(weight) || weight <= 0) {
          updatedData = {
            ...updatedData,
            numberOfLot: 1,
            numberOfBigBin: 1,
            numberOfSmallBin: 1,
          };
        } else if (weight >= marketData.lotWeight) {
          updatedData = {
            ...updatedData,
            numberOfLot: 1, // Keep it as 1 instead of calculating based on weight
          };
        } else if (weight < marketData.lotWeight) {
          updatedData = { ...updatedData, numberOfLot: 1 };
        }
      }

      return updatedData;
    });
  };

  // const handleDateChange = (newDate) => {
  //   setData({ ...data, marketAuctionDate: newDate });
  // };

  const _header = { "Content-Type": "application/json", accept: "*/*" };

  const [sourceData, setSourceData] = useState({});
  const [allotedLotList, setAllotedLotList] = useState([]);
  const [bigBinList, setBigBinList] = useState([]);
  const [smallBinList, setSmallBinList] = useState([]);

  // const postData = async (event) => {
  //   const form = event.currentTarget;
  //   if (form.checkValidity() === false) {
  //     event.preventDefault();
  //     event.stopPropagation();
  //     setValidated(true);
  //   } else {
  //     event.preventDefault();
  //     // generateBiddingSlip(1);
  //     try {
  //       const addGodown = localStorage.getItem("godownId")
  //         ? localStorage.getItem("godownId")
  //         : 0;
  //       const response = await api.post(baseURL + `cocoon/reserveLot`, {
  //         ...data,
  //         godownId: addGodown,
  //       });
  //       if (response.data.errorCode === 0) {
  //         setSourceData(response.data.content);
  //         // increment(response.data.content.farmerId);
  //         if (response.data.content.allotedLotList) {
  //           setAllotedLotList(response.data.content.allotedLotList);
  //         } else {
  //           setAllotedLotList([]);
  //         }

  //         if (response.data.content.allotedBigBinList) {
  //           setBigBinList(response.data.content.allotedBigBinList);
  //         } else {
  //           setBigBinList([]);
  //         }

  //         if (response.data.content.allotedSmallBinList) {
  //           setSmallBinList(response.data.content.allotedSmallBinList);
  //         } else {
  //           setSmallBinList([]);
  //         }

  //         if (
  //           response.data.content.allotedLotList.length ||
  //           response.data.content.allotedLotList
  //         ) {
  //           const list = response.data.content.allotedLotList;
  //           const openWindows = [];
  //           for (const item of list) {
  //             const promise = generateBiddingSlip(item);
  //             openWindows.push(promise);
  //           }
  //           await Promise.all(openWindows);
  //         }

  //         if (response.data.content) {
  //           let allotedBigBinList;
  //           let allotedSmallBinList;
  //           if (response.data.content.allotedBigBinList) {
  //             allotedBigBinList = response.data.content.allotedBigBinList;
  //           } else {
  //             allotedBigBinList = [];
  //           }

  //           if (response.data.content.allotedSmallBinList) {
  //             allotedSmallBinList = response.data.content.allotedSmallBinList;
  //           } else {
  //             allotedSmallBinList = [];
  //           }

  //           saveSuccess(allotedBigBinList, allotedSmallBinList);
  //         } else {
  //           saveError(response.data.errorMessages[0].message);
  //         }
  //       } else if (response.data.errorCode === -1) {
  //         saveError(response.data.errorMessages[0].message);
  //       }
  //     } catch (err) {
  //       // setData({});
  //       // saveError();
  //     }
  //     setValidated(true);
  //   }
  // };
  const postData = async (event) => {
    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      event.preventDefault();
      event.stopPropagation();
      setValidated(true);
    } else {
      event.preventDefault();
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        const addGodown = localStorage.getItem("godownId")
          ? localStorage.getItem("godownId")
          : 0;
        const response = await api.post(baseURL + `cocoon/reserveLot`, {
          ...data,
          godownId: addGodown,
        });

        if (response.data.errorCode === 0) {
          setSourceData(response.data.content);

          const allotedLotList = response.data.content.allotedLotList || [];
          const allotedBigBinList =
            response.data.content.allotedBigBinList || [];
          const allotedSmallBinList =
            response.data.content.allotedSmallBinList || [];

          // Call the generateBiddingSlip for each item in the allotedLotList
          if (allotedLotList.length > 0) {
            const openWindows = [];
            for (const item of allotedLotList) {
              const promise = generateBiddingSlip(item); // Assuming generateBiddingSlip takes an item as an argument
              openWindows.push(promise);
            }
            await Promise.all(openWindows); // Wait for all bidding slips to be generated
          }

          // Lock the SaleAndDisposalOfDfls record so FitnessCertificateEdit and CropInspectionEdit show the E-Inward Done badge
          if (data.saleAndDisposalId) {
            api.post(`${baseURLChawki}cropInspection/markAsDisposed?saleAndDisposalId=${data.saleAndDisposalId}`)
              .catch(() => {});
          }

          // Pass the alloted lot list, big bin list, and small bin list to saveSuccess
          saveSuccess(allotedLotList, allotedBigBinList, allotedSmallBinList);
        } else if (response.data.errorCode === -1) {
          saveError(response.data.errorMessages[0].message);
        }
      } catch (err) {
        // Handle error
      } finally {
        setIsSubmitting(false);
      }
      setValidated(true);
    }
  };

  console.log(allotedLotList);
  // to get Source
  const [sourceListData, setSourceListData] = useState([]);

  const getSourceList = () => {
    api
      .get(baseURL1 + `sourceMaster/get-all`)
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

  // to get Race
  const [raceListData, setRaceListData] = useState([]);

  const getRaceList = (_id) => {
    api
      .get(baseURL1 + `raceMarketMaster/get-by-market-master-id/${_id}`)
      .then((response) => {
        setRaceListData(response.data.content.raceMaster);
      })
      .catch((err) => {
        // setRaceListData([]);
      });
  };

  useEffect(() => {
    if (data.marketId) {
      getRaceList(data.marketId);
    }
  }, [data.marketId]);

  const [marketData, setMarketData] = useState({});

  const getMarket = (_id) => {
    api
      .get(baseURL1 + `marketMaster/get/${_id}`)
      .then((response) => {
        // debugger;
        setMarketData(response.data.content);
      })
      .catch((err) => {
        // setMarketData([]);
      });
  };

  useEffect(() => {
    if (data.marketId) {
      getMarket(data.marketId);
    }
  }, [data.marketId]);

  // const generateBiddingSlip = async (allotedLotId) => {
  //   const newDate = new Date();
  //   const formattedDate =
  //     newDate.getFullYear() +
  //     "-" +
  //     (newDate.getMonth() + 1).toString().padStart(2, "0") +
  //     "-" +
  //     newDate.getDate().toString().padStart(2, "0");

  //   try {
  //     const response = await axios.post(
  //       // baseURLReport + `getfarmercopy-kannada`,
  //       `https://e-reshme.karnataka.gov.in/reports/marketreport/getfarmercopy-kannada`,

  //       {
  //         marketId: 1,
  //         godownId: 0,
  //         allottedLotId: allotedLotId,
  //         auctionDate: "2024-10-01",
  //       },
  //       {
  //         responseType: "blob", //Force to receive data in a Blob Format
  //         headers: {
  //           Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJnb2Rvd25JZCI6MSwicGhvbmVOdW1iZXIiOiI2MzY2MTI1ODY5Iiwicm9sZUlkIjoxLCJ1c2VyVHlwZSI6MCwidXNlck1hc3RlcklkIjo1OTMsInVzZXJuYW1lIjoibWFya2V0IiwibWFya2V0SWQiOjEsInN1YiI6Im1hcmtldCIsImlhdCI6MTcyNzg4MjM5OCwiZXhwIjoxNzI5NjgyMzk4fQ.sdw6GLGYq0SwrCvtLNvoWyBnwBrmAy0CNW8rkZ8Pu40"
  //         }
  //       }
  //     );

  //     const file = new Blob([response.data], { type: "application/pdf" });
  //     const fileURL = URL.createObjectURL(file);
  //     window.open(fileURL);

  //     // const file = new Blob([response.data], { type: "application/pdf" });
  //     // const fileURL = URL.createObjectURL(file);
  //     // const printWindow = window.open(fileURL);
  //     // if (printWindow) {
  //     //   printWindow.onload = () => {
  //     //     printWindow.print();
  //     //   };
  //     // } else {
  //     //   console.error("Failed to open the print window.");
  //     // }
  //   } catch (error) {
  //     // console.log("error", error);
  //   }
  // };

  const generateBiddingSlip = async (allotedLotId) => {
    const newDate = new Date();
    const formattedDate =
      newDate.getFullYear() +
      "-" +
      (newDate.getMonth() + 1).toString().padStart(2, "0") +
      "-" +
      newDate.getDate().toString().padStart(2, "0");

    try {
      const response = await api.post(
        baseURLReport + `getfarmercopy-kannada-seed`,
        {
          marketId: data.marketId,
          godownId: data.godownId,
          allottedLotId: allotedLotId,
          auctionDate: formattedDate,
        },
        {
          responseType: "blob", //Force to receive data in a Blob Format
        }
      );

      const file = new Blob([response.data], { type: "application/pdf" });
      const fileURL = URL.createObjectURL(file);
      window.open(fileURL);

      // const file = new Blob([response.data], { type: "application/pdf" });
      // const fileURL = URL.createObjectURL(file);
      // const printWindow = window.open(fileURL);
      // if (printWindow) {
      //   printWindow.onload = () => {
      //     printWindow.print();
      //   };
      // } else {
      //   console.error("Failed to open the print window.");
      // }
    } catch (error) {
      // console.log("error", error);
    }
  };

  //  console.log(marketData);
  // console.log("farmerAddress", farmerAddress);

  // const styles = {
  //   ctstyle: {
  //     backgroundColor: "rgb(248, 248, 249, 1)",
  //     color: "rgb(0, 0, 0)",
  //     width: "50%",
  //   },
  //   top: {
  //     backgroundColor: "rgb(15, 108, 190, 1)",
  //     color: "rgb(255, 255, 255)",
  //     width: "50%",
  //     fontWeight: "bold",
  //     fontSize: "25px",
  //     textAlign: "center",
  //   },
  //   bottom: {
  //     fontWeight: "bold",
  //     fontSize: "25px",
  //     textAlign: "center",
  //   },
  //   sweetsize: {
  //     width: "100px",
  //     height: "100px",
  //   },
  // };

  const styles = {
    ctstyle: {
      fontWeight: "bold",
      color: "#2e314a",
      backgroundColor: "#f8f9fa",
      padding: "10px 15px", // Keep some padding for cells
      fontSize: "1rem", // Font size for better readability
    },
    table: {
      borderRadius: "5px",
      boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
      width: "100%", // Full width for the table
      tableLayout: "fixed", // Use fixed layout for better control over column widths
    },
    modalHeader: {
      backgroundColor: "#0f6cbe",
      color: "#fff",
      textAlign: "center",
      padding: "10px", // Reduced padding for a smaller header
      fontSize: "1.2rem", // Reduced font size for the header
    },
    modalTitle: {
      fontWeight: "600",
      fontSize: "1.2rem", // Reduced title font size
    },
    modalBody: {
      padding: "20px", // Padding around the body
      height: "100%", // Expand the body to full height
      overflowY: "auto", // Allow scrolling if content overflows
    },
  };

  console.log("Data", data);
  // const [farmer, setFarmer] = useState({
  //   fruitsId: "",
  // });

  // const [isActive, setIsActive] = useState(false);
  // const display = () => {
  //   const fruitsId = farmer.fruitsId;
  //   if (fruitsId) {
  //   axios
  //     .post(
  //       `http://13.200.62.144:8000/farmer-registration/v1/farmer/get-farmer-details`,{fruitsId}

  //     )
  //     .then((response) => {
  //       console.log('Response:', response.data);
  //       setFarmerDetails(response.data.content.farmerResponse.isFruitService);
  //       // console.log('Farmer Details:', response.data.content.isFruitService);
  //       setLoading(false);
  //     })
  //     .catch((err) => {
  //       setFarmerDetails({});
  //       setLoading(false);
  //     });
  //     setIsActive((current) => !current);
  //   } else {
  //     setFarmerDetails({});
  //   }
  // };

  const [isSubmit, setisSubmit] = useState(false);
  const show = () => {
    setisSubmit((current) => !current);
  };

  const navigate = useNavigate();
  // const saveSuccess = (bigList, smallList) => {
  //   let small;
  //   let big;
  //   if (bigList.length) {
  //     big = ` Big ${bigList.join(",")}`;
  //   } else {
  //     big = "";
  //   }

  //   if (smallList.length) {
  //     small = ` Small ${smallList.join(",")}`;
  //   } else {
  //     small = "";
  //   }
  //   Swal.fire({
  //     icon: "success",
  //     title: "Bidding Slip has been generated",
  //     text: `Alloted Bin number ${big} ${small}`,
  //     width: 300,
  //     // customClass: styles.sweetsize,
  //   });
  // };
  const saveSuccess = (lotList, bigList, smallList) => {
    let small;
    let big;
    let lot;

    if (bigList.length) {
      big = ` Big ${bigList.join(",")}`;
    } else {
      big = "";
    }

    if (smallList.length) {
      small = ` Small ${smallList.join(",")}`;
    } else {
      small = "";
    }

    if (lotList.length) {
      lot = ` Allotted Lot Number: ${lotList.join(",")}`;
    } else {
      lot = "";
    }

    Swal.fire({
      icon: "success",
      title: t("Bidding Slip has been generated"),
      text: `${lot} ${big} ${small}`,
      width: 300,
    }).then(() => {
      // navigate("#");
      window.location.reload();
    });
};

  const saveError = (message = t("Something went wrong!")) => {
    Swal.fire({
      icon: "error",
      title: t("Save attempt was not successful"),
      text: message,
    });
  };

  const showFarmerSearchError = (message) => {
    setBankLockError(true);
    if (!document.getElementById("swal-farmer-error-styles")) {
      const style = document.createElement("style");
      style.id = "swal-farmer-error-styles";
      style.innerHTML = `
        .swal-farmer-error {
          border-radius: 24px !important;
          padding: 0 !important;
          overflow: hidden !important;
          box-shadow: 0 30px 80px rgba(180,0,0,0.22), 0 8px 24px rgba(0,0,0,0.12) !important;
          border: none !important;
        }
        .swal-farmer-error .swal2-icon {
          width: 72px !important; height: 72px !important;
          margin: 28px auto 4px !important;
          border-color: #e53e3e !important;
        }
        .swal-farmer-error .swal2-icon .swal2-icon-content { font-size: 42px !important; color: #e53e3e !important; }
        .swal-farmer-error .swal2-title {
          font-size: 22px !important; font-weight: 800 !important;
          color: #1a202c !important; padding: 0 28px !important; margin-top: 8px !important;
          letter-spacing: -0.3px !important;
        }
        .swal-farmer-error .swal2-html-container { margin: 0 !important; padding: 0 !important; }
        .swal-farmer-error .swal2-actions { padding: 0 28px 28px !important; margin-top: 6px !important; }
        .swal-farmer-error .swal2-confirm {
          border-radius: 12px !important; padding: 12px 36px !important;
          font-weight: 700 !important; font-size: 15px !important;
          letter-spacing: 0.3px !important; box-shadow: 0 6px 20px rgba(229,62,62,0.4) !important;
          transition: transform 0.15s !important;
        }
        .swal-farmer-error .swal2-confirm:hover { transform: translateY(-1px) !important; }
      `;
      document.head.appendChild(style);
    }
    Swal.fire({
      icon: "error",
      title: "",
      html: `
        <div style="
          background: linear-gradient(135deg, #fff5f5 0%, #fff 60%);
          border-top: 4px solid #e53e3e;
          padding: 20px 28px 8px;
          margin-top: 4px;
        ">
          <div style="
            display:flex; align-items:flex-start; gap:12px;
            background:#fff; border:1.5px solid #fed7d7;
            border-radius:14px; padding:16px 18px;
            box-shadow: 0 2px 12px rgba(229,62,62,0.08);
          ">
            <div style="
              min-width:36px; height:36px; border-radius:50%;
              background:linear-gradient(135deg,#e53e3e,#c53030);
              display:flex; align-items:center; justify-content:center;
              font-size:18px; flex-shrink:0; margin-top:1px;
              box-shadow: 0 3px 10px rgba(197,48,48,0.35);
            ">🔒</div>
            <div style="text-align:left">
              <p style="
                color:#c53030; font-size:15px; font-weight:700;
                margin:0 0 6px; line-height:1.5;
              ">${message}</p>
              <p style="
                color:#718096; font-size:12.5px; margin:0; line-height:1.6;
              ">${t("Please resolve the issue before proceeding with the submission.")}</p>
            </div>
          </div>
          <div style="
            margin-top:14px; padding:10px 14px;
            background:#fff8f8; border-radius:10px;
            border-left:4px solid #e53e3e;
          ">
            <p style="color:#742a2a; font-size:12px; margin:0; font-weight:600;">
              ⚠ ${t("Submit button has been disabled until this is resolved.")}
            </p>
          </div>
        </div>`,
      confirmButtonText: t("OK, Understood"),
      confirmButtonColor: "#e53e3e",
      background: "#fff",
      customClass: { popup: "swal-farmer-error" },
      showClass: {
        popup: "animate__animated animate__shakeX animate__faster",
      },
    });
  };

  const searchError = (message = t("Something went wrong!")) => {
    let errorMessage;
    if (typeof message === "object") {
      errorMessage = Object.values(message).join("<br>");
    } else {
      errorMessage = message;
    }
    Swal.fire({
      icon: "error",
      title: t("Details not Found"),
      html: errorMessage,
    });
  };

  const [fitnessCertificate, setFitnessCertificate] = useState({});

  // To get Photo
  const [selectedDocumentFile, setSelectedDocumentFile] = useState([]);

  // const getDocumentFile = async (file) => {
  //   // const parameters = `fileName=${file}`;
  //   try {
  //     const response = await api.get(
  //       baseURLChawki + `getFitenessCertificate`,
  // //       {
  // //         responseType: "arraybuffer",
  // //       }
  // //     );
  // //     const blob = new Blob([response.data]);
  // //     const url = URL.createObjectURL(blob);
  // //     setSelectedDocumentFile((prev) => [...prev, url]);
  // //   } catch (error) {
  // //     console.error("Error fetching file:", error);
  // //   }
  // // };

  // //  {
  // //         applicationFormId: applicationFormId,
  // //         schemeId: schemeId,
  // //       },
  //       {
  //         responseType: "blob", //Force to receive data in a Blob Format
  //       }
  //     );

  //     const file = new Blob([response.data], { type: "application/pdf" });
  //     const fileURL = URL.createObjectURL(file);
  //     window.open(fileURL);
  //   } catch (error) {
  //     // console.log("error", error);
  //   }
  // };

  // const downloadFile = async (fitnessCertificateId, fruitsId) => {
  //   // console.log("file", file);
  //   // const parameters = `fileName=${file}`;
  //   try {
  //     const response = await api.get(
  //       baseURLChawki + `getFitenessCertificate`,
  // //       {
  // //         responseType: "arraybuffer",
  // //       }
  // //     );
  // //     const blob = new Blob([response.data]);
  // //     const url = URL.createObjectURL(blob);

  // //     const fileExtension = file.split(".").pop();

  // //     const link = document.createElement("a");
  // //     link.href = url;

  // //     const modifiedFileName = file.replace(/_([^_]*)$/, ".$1");

  // //     link.download = modifiedFileName;

  // //     document.body.appendChild(link);
  // //     link.click();

  // //     document.body.removeChild(link);
  // //   } catch (error) {
  // //     console.error("Error fetching file:", error);
  // //   }
  // // };
  //  {
  //         fitnessCertificateId: fitnessCertificateId,
  //         fruitsId: fruitsId,
  //       },
  //       {
  //         responseType: "blob", //Force to receive data in a Blob Format
  //       }
  //     );

  //     const file = new Blob([response.data], { type: "application/pdf" });
  //     const fileURL = URL.createObjectURL(file);
  //     window.open(fileURL);
  //   } catch (error) {
  //     // console.log("error", error);
  //   }
  // };

  // Tracks in-flight FC downloads so a double-click doesn't open two PDFs.
  const [downloadingFcIds, setDownloadingFcIds] = useState(new Set());
  const isFcDownloading = (id) => downloadingFcIds.has(id ?? "__nokey__");

  const downloadFile = async (fitnessCertificateId, fruitsId) => {
  const key = fitnessCertificateId ?? "__nokey__";
  if (downloadingFcIds.has(key)) return;
  setDownloadingFcIds((prev) => {
    const next = new Set(prev);
    next.add(key);
    return next;
  });
  try {
    const response = await api.post(
      baseURLReport + `getFitenessCertificate`,
      {
          fitnessCertificateId: fitnessCertificateId,
           fruitsId: fruitsId,
        },
        {
          responseType: "blob", //Force to receive data in a Blob Format
        }

    );

    const head = await response.data.slice(0, 5).text();
    if (!head.startsWith("%PDF")) {
      const msg = await response.data.text();
      Swal.fire({ icon: "warning", title: t("Unable to download Fitness Certificate"), text: msg || t("No Data Found") });
      return;
    }
    const file = new Blob([response.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);

    window.open(fileURL);

  } catch (error) {
    console.error("Error downloading file:", error);
    let msg = "";
    try {
      const b = error?.response?.data;
      if (b instanceof Blob) msg = await b.text();
    } catch (_) {}
    Swal.fire({ icon: "warning", title: t("Unable to download Fitness Certificate"), text: msg || t("Please try again later.") });
  } finally {
    setDownloadingFcIds((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }
};

  return (
    <Layout title={t("Seed Cocoon E-Inward")} show="true">
      <style>{seedCocoonInwardStyles}</style>
      <Block.Head>
        <div className="sh-page-header">
        <Block.HeadBetween>
          <Block.HeadContent>
            <Block.Title tag="h2" className="sh-page-title">{t("Seed Cocoon E-Inward")}</Block.Title>
            {/* <nav>
              <ol className="breadcrumb breadcrumb-arrow mb-0">
                <li className="breadcrumb-item">
                  <Link to="/seriui/">Home</Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  Bidding Slip
                </li>
              </ol>
            </nav> */}
          </Block.HeadContent>
        </Block.HeadBetween>
        </div>
      </Block.Head>

      <Block className="mt-n4 sh-form-wrap">
        {/* <Form action="#"> */}
        <Form noValidate validated={validatedDisplay} onSubmit={display}>
          <Card style={{ borderRadius: "14px", border: "none", boxShadow: "0 4px 24px rgba(30,103,168,0.10)" }}>
            <div style={{ background: "linear-gradient(135deg, #1e67a8 0%, #2d9cdb 100%)", padding: "14px 24px", borderRadius: "14px 14px 0 0", display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "17px" }}>🌾</div>
              <div>
                <div style={{ color: "#fff", fontWeight: 700, fontSize: "15px" }}>{t("Seed Cocoon E-Inward")}</div>
                <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px" }}>{t("Search farmer by mobile number, Fruits ID or CSB number")}</div>
              </div>
            </div>
            <Card.Body style={{ padding: "14px 20px" }}>
              <Col sm={8} lg={12}>
                <Form.Group as={Row} className="form-group mb-0" id="fid">
                  <Form.Label column sm={1} lg={2} style={{ fontWeight: 600, fontSize: "13px", color: "#4a5568" }}>
                    {t("Search Farmer Details By")}
                  </Form.Label>
                  <Col sm={1} lg={2}>
                    <Form.Select name="select" value={farmer.select} onChange={handleFarmerIdInputs} style={{ borderRadius: "8px", border: "1.5px solid #d0d9e8", fontSize: "13px" }}>
                      <option value="mobileNumber">{t("Mobile Number")}</option>
                      <option value="fruitsId">{t("Fruits Id")}</option>
                      <option value="farmerNumber">{t("RSCP Number")}</option>
                    </Form.Select>
                  </Col>
                  <Col sm={2} lg={2}>
                    <Form.Control id="fruitsId" name="text" value={farmer.text} onChange={handleFarmerIdInputs} type="text" placeholder={t("Search")} required style={{ borderRadius: "8px", border: "1.5px solid #d0d9e8", fontSize: "13px" }} />
                    <Form.Control.Feedback type="invalid">{t("Field Value is Required")}</Form.Control.Feedback>
                  </Col>
                  <Col sm={2} lg={3} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <button type="submit" style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", borderRadius: "8px", padding: "7px 22px", fontWeight: 700, fontSize: "13px", color: "#fff", cursor: "pointer", boxShadow: "0 3px 10px rgba(30,103,168,0.30)", whiteSpace: "nowrap" }}>
                      🔍 {t("Search")}
                    </button>
                    <Link to="/seriui/stake-holder-registration" style={{ background: "#f0f6ff", border: "1.5px solid #1e67a8", borderRadius: "8px", padding: "7px 18px", fontWeight: 700, fontSize: "13px", color: "#1e67a8", textDecoration: "none", whiteSpace: "nowrap" }}>
                      ➕ {t("Add New")}
                    </Link>
                  </Col>
                </Form.Group>
              </Col>
            </Card.Body>
          </Card>
        </Form>
        <Form
          noValidate
          validated={validated}
          onSubmit={postData}
          className="mt-2"
        >
          <Row className="g-3 ">
            <div className={isActive ? "" : "d-none"}>
              <Row>
                <Col lg="12">
                  <Card style={{ borderRadius: "14px", border: "none", boxShadow: "0 4px 20px rgba(30,103,168,0.10)", marginTop: "14px" }}>
                    <div style={{ background: "linear-gradient(135deg, #1e67a8 0%, #2d9cdb 100%)", padding: "12px 24px", borderRadius: "14px 14px 0 0", display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontSize: "17px" }}>📋</span>
                      <span style={{ color: "#fff", fontWeight: 700, fontSize: "15px" }}>{t("Farmer Information")}</span>
                      {farmerDetails?.firstName && (
                        <span style={{ marginLeft: "auto", background: "rgba(255,255,255,0.2)", borderRadius: "20px", padding: "3px 14px", color: "#fff", fontSize: "12px", fontWeight: 600 }}>
                          {farmerDetails.firstName}
                        </span>
                      )}
                    </div>
                    <Card.Body style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                        {[
                          { icon: "👤", label: t("Personal Details"), onClick: handleShowModal },
                          { icon: "📄", label: t("FC Details"), onClick: handleShowModalFC },
                          { icon: "🌿", label: t("Crop Details"), onClick: handleShowModalCrop },
                          { icon: "⚖️", label: t("Initial Weighment"), onClick: handleShowModalWeighment },
                        ].map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            style={{
                              background: "#f0f6ff", border: "1.5px solid #bee3f8", borderRadius: "10px",
                              padding: "10px 20px", cursor: "pointer", display: "flex", alignItems: "center",
                              gap: "8px", fontWeight: 600, fontSize: "13px", color: "#1e67a8",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = "#1e67a8"; e.currentTarget.style.color = "#fff"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = "#f0f6ff"; e.currentTarget.style.color = "#1e67a8"; }}
                          >
                            <span style={{ fontSize: "16px" }}>{item.icon}</span>
                            {item.label}
                          </button>
                        ))}

                        {/* Update Bank Details — separate styling so it stands out. */}
                        <button
                          type="button"
                          onClick={handleOpenBankModal}
                          style={{
                            background: "linear-gradient(135deg,#f0fff4,#fff)",
                            border: "1.5px solid #9ae6b4",
                            borderRadius: "10px",
                            padding: "10px 20px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontWeight: 700,
                            fontSize: "13px",
                            color: "#276749",
                            transition: "all 0.15s ease",
                            marginLeft: "auto",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = "linear-gradient(135deg,#38a169,#48bb78)";
                            e.currentTarget.style.color = "#fff";
                            e.currentTarget.style.borderColor = "#38a169";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "linear-gradient(135deg,#f0fff4,#fff)";
                            e.currentTarget.style.color = "#276749";
                            e.currentTarget.style.borderColor = "#9ae6b4";
                          }}
                        >
                          <span style={{ fontSize: "16px" }}>🏦</span>
                          {t("Update Bank Details")}
                        </button>
                      </div>
                    </Card.Body>
                  </Card>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "16px", gap: "6px" }}>
                    <button
                      type="submit"
                      disabled={bankLockError || cropDetailsEmpty || isSubmitting}
                      style={{
                        background: (bankLockError || cropDetailsEmpty || isSubmitting) ? "#c8d6e5" : "linear-gradient(135deg,#1e67a8,#2d9cdb)",
                        border: "none", borderRadius: "10px", padding: "11px 36px",
                        fontWeight: 700, fontSize: "14px", color: "#fff",
                        cursor: (bankLockError || cropDetailsEmpty || isSubmitting) ? "not-allowed" : "pointer",
                        boxShadow: (bankLockError || cropDetailsEmpty || isSubmitting) ? "none" : "0 4px 14px rgba(30,103,168,0.35)",
                        display: "flex", alignItems: "center", gap: "8px",
                      }}
                    >
                      {isSubmitting ? (
                        <><span className="spinner-border spinner-border-sm" /> {t("Submitting…")}</>
                      ) : (
                        <>✅ {t("Submit")}</>
                      )}
                    </button>
                    {bankLockError && (
                      <small style={{ color: "#c53030", fontWeight: 600, fontSize: "12px" }}>
                        ⚠ Submit is disabled due to a validation error.
                      </small>
                    )}
                    {cropDetailsEmpty && (
                      <small style={{ color: "#c53030", fontWeight: 600, fontSize: "12px" }}>
                        ⚠ Submit is disabled — crop inspection details are missing.
                      </small>
                    )}
                  </div>
                </Col>
              </Row>
            </div>
          </Row>
        </Form>
      </Block> 

      {/* ─── Update Bank Details modal ─────────────────────────────────── */}
      <Modal show={showBankModal} onHide={handleCloseBankModal} size="lg" backdrop="static" contentClassName="sh-modal-content">
        <Modal.Header
          closeButton
          style={{
            background: "linear-gradient(135deg,#38a169,#48bb78)",
            border: "none",
            padding: "14px 20px",
          }}
        >
          <Modal.Title
            style={{
              color: "#fff",
              fontWeight: 700,
              fontSize: "15px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: "rgba(255,255,255,0.22)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
              }}
            >
              🏦
            </span>
            {t("Update Bank Details")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: "20px 24px", background: "#f8fafd" }}>
          <Form noValidate validated={validatedBank} onSubmit={handleSaveBankDetails}>
            <Row className="g-3">
              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerBankName">
                    {t("Bank Name")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    id="farmerBankName"
                    name="farmerBankName"
                    value={bank.farmerBankName || ""}
                    onChange={handleBankInputs}
                    type="text"
                    placeholder={t("Enter Bank Name")}
                    required
                  />
                  <Form.Control.Feedback type="invalid">
                    {t("Bank Name is required")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerBankBranchName">
                    {t("Branch Name")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    id="farmerBankBranchName"
                    name="farmerBankBranchName"
                    value={bank.farmerBankBranchName || ""}
                    onChange={handleBankInputs}
                    type="text"
                    placeholder={t("Enter Branch Name")}
                    required
                  />
                  <Form.Control.Feedback type="invalid">
                    {t("Branch Name is required")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerBankIfscCode">
                    {t("IFSC Code")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    id="farmerBankIfscCode"
                    name="farmerBankIfscCode"
                    value={bank.farmerBankIfscCode || ""}
                    onChange={handleBankInputs}
                    type="text"
                    maxLength="11"
                    minLength="11"
                    placeholder={t("Enter IFSC Code")}
                    required
                  />
                  <Form.Control.Feedback type="invalid">
                    {t("IFSC Code is required and must be 11 characters")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerBankAccountNumber">
                    {t("Bank Account Number")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    id="farmerBankAccountNumber"
                    name="farmerBankAccountNumber"
                    value={bank.farmerBankAccountNumber || ""}
                    onChange={handleBankInputs}
                    type="text"
                    placeholder={t("Enter Bank Account Number")}
                    required
                  />
                  <Form.Control.Feedback type="invalid">
                    {t("Bank Account Number is required")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="reasonMasterId">
                    {t("Reason")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    id="reasonMasterId"
                    name="reasonMasterId"
                    value={bank.reasonMasterId || ""}
                    onChange={handleBankInputs}
                    required
                  >
                    <option value="">{t("Select Reason")}</option>
                    {farmerBankReasonList.map((list) => (
                      <option
                        key={list.farmerBankAccountReasonId}
                        value={list.farmerBankAccountReasonId}
                      >
                        {list.farmerBankAccountReason}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {t("Reason is required")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col lg="12">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="remark">
                    {t("Remarks")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    id="remark"
                    name="remark"
                    value={bank.remark || ""}
                    onChange={handleBankInputs}
                    as="textarea"
                    rows={2}
                    placeholder={t("Enter Remarks")}
                    required
                  />
                  <Form.Control.Feedback type="invalid">
                    {t("Remarks is required")}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "12px",
                marginTop: "10px",
              }}
            >
              <Button
                type="submit"
                disabled={bankSaving}
                style={{
                  background: bankSaving
                    ? "#c8d6e5"
                    : "linear-gradient(135deg,#38a169,#48bb78)",
                  border: "none",
                  borderRadius: "10px",
                  padding: "10px 28px",
                  fontWeight: 700,
                  fontSize: "14px",
                  color: "#fff",
                  cursor: bankSaving ? "not-allowed" : "pointer",
                  boxShadow: bankSaving ? "none" : "0 4px 14px rgba(56,161,105,0.35)",
                }}
              >
                {bankSaving ? t("Saving...") : `💾 ${t("Update")}`}
              </Button>
              <Button
                type="button"
                onClick={handleCloseBankModal}
                style={{
                  background: "#f1f5f9",
                  border: "1.5px solid #d0d9e8",
                  borderRadius: "10px",
                  padding: "10px 24px",
                  fontWeight: 600,
                  fontSize: "14px",
                  color: "#4a5568",
                }}
              >
                {t("Cancel")}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      <Modal show={showModal} onHide={handleCloseModal} size="lg" contentClassName="sh-modal-content">
        <Modal.Header closeButton style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", padding: "14px 20px" }}>
          <Modal.Title style={{ color: "#fff", fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>👤</span>
            {t("Personal Details")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: "20px 24px", background: "#f8fafd" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {[
        
              { label: t("Farmer Name"), value: farmerDetails?.firstName },
              { label: t("Father's/Husband's Name"), value: farmerDetails?.fatherName },
              { label: t("Phone Number"), value: farmerDetails?.mobileNumber },
              { label: t("TSC"), value: farmerDetails?.tscName },
              { label: t("State"), value: farmerDetails?.stateName },
              { label: t("District"), value: farmerDetails?.districtName },
              { label: t("Taluk"), value: farmerDetails?.talukName },
              { label: t("Village"), value: farmerDetails?.villageName },
            ].map((item) => (
              <div key={item.label} style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: "10px", padding: "10px 14px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e67a8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "3px" }}>{item.label}</div>
                <div style={{ fontSize: "14px", color: "#2d3748", fontWeight: 500 }}>{item.value || "N/A"}</div>
              </div>
            ))}
          </div>
        </Modal.Body>
      </Modal>

      {/* <Modal show={showModalFC} onHide={handleCloseModalFC} size="lg" contentClassName="sh-modal-content">
        <Modal.Header closeButton>
          <Modal.Title>FC Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="d-flex flex-column justify-content-center">
            <Row className="g-5">
              <Col
                lg="12"
                className="d-flex flex-column justify-content-center align-items-center"
              >
                <h3>Fitness Certificate</h3>
                <img
                  src="https://5.imimg.com/data5/ANDROID/Default/2024/7/434434494/XL/GV/OX/14251721/prod-20240712-2228471980760355427493851-jpg-1000x1000.jpg"
                  alt="FC Details"
                  width="300"
                  height="300"
                />
              </Col>
            </Row>
            <tr>
                      <td style={styles.ctstyle}>Fitness Certificate:</td>
                      <td>

                        {selectedDocumentFile && (
                          <>
                          <img
                            style={{ height: "100px", width: "100px" }}
                            src={selectedDocumentFile}
                            alt="Selected File"
                          />
                          <Button
                                variant="primary"
                                size="sm"
                                className="ms-2"
                                onClick={() =>
                                  downloadFile(fitnessCertificate.fitnessCertificatePath)
                                }
                              >
                                Download File
                              </Button>
                            </>
                        )}
                      </td>
                    </tr>
            <Row className="g-5">
              <Col
                lg="12"
                className="d-flex justify-content-center align-items-center"
              >
                <Form.Group className="form-group mt-3">
                  <Form.Label style={{ fontSize: "20px" }}>
                    Confirmed
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Row className="d-flex align-items-center">
                      <Col lg="auto">
                        <Form.Check
                          type="radio"
                          id="yes"
                          name="subsidyAvailed"
                          label="Yes"
                          value="yes"
                          // onChange={handleChange}
                          // checked={selected === "yes"}
                        />
                      </Col>
                      <Col lg="auto">
                        <Form.Check
                          type="radio"
                          id="no"
                          value="no"
                          name="subsidyAvailed"
                          defaultChecked
                          // onChange={handleChange}
                          // checked={selected === "no"}
                          label="No"
                        />
                      </Col>
                    </Row>
                  </div>
                </Form.Group>
              </Col>
            </Row>
          </div>
        </Modal.Body>
      </Modal> */}
      {/* <Modal show={showModalFC} onHide={handleCloseModalFC} size="lg" contentClassName="sh-modal-content">
        <Modal.Header closeButton>
          <Modal.Title>{t("FC Details")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="d-flex flex-column justify-content-center">
            <tr>
              <td style={styles.ctstyle}>{t("Fitness Certificate")}:</td>
              <td>
                {selectedDocumentFile?.length > 0 &&
                  selectedDocumentFile.map((file) => (
                    <>
                      <img
                        style={{ height: "100px", width: "100px" }}
                        src={file}
                        alt="Selected File"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        className="ms-2"
                        onClick={() => downloadFile(pathList[0])}
                      >
                        {t("Download File")}
                      </Button>
                    </>
                  ))}
              </td>
            </tr>
          </div>
        </Modal.Body>
      </Modal> */}
      {/* <Modal show={showModalFC} onHide={handleCloseModalFC} size="lg" contentClassName="sh-modal-content">
  <Modal.Header closeButton>
    <Modal.Title>{t("FC Details")}</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <div className="d-flex flex-column justify-content-center">
      <table>
        <tbody>
          {prepareEggs?.length > 0 &&
            prepareEggs.map((data, index) => (
              <tr key={index}>
                <td style={styles.ctstyle}>{t("Fitness Certificate")}:</td>
                <td>
                  <img
                    style={{ height: "100px", width: "100px" }}
                    src={selectedDocumentFile[index]}
                    alt={`Fitness Certificate ${index + 1}`}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    className="ms-2"
                    onClick={() => downloadFile(data.fitnessCertificatePath)}
                  >
                    {t("Download File")}
                  </Button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  </Modal.Body>
</Modal> */}

{/* <Modal show={showModalFC} onHide={handleCloseModalFC} size="lg" contentClassName="sh-modal-content">
  <Modal.Header closeButton>
    <Modal.Title>{t("FC Details")}</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <div className="d-flex flex-column justify-content-center">
      <table>
        <tbody>
          {prepareEggs?.length > 0 &&
            prepareEggs.map((data, index) => (
              <tr key={index}>
                <td style={styles.ctstyle}>{t("Fitness Certificate")}:</td>
                <td>
                  <img
                    style={{ height: "100px", width: "100px" }}
                    src={data.previewUrl}
                    alt={`Fitness Certificate ${index + 1}`}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    className="ms-2"
                    onClick={() => downloadFile(data.fitnessCertificatePath)}
                  >
                    {t("Download File")}
                  </Button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  </Modal.Body>
</Modal> */}

<Modal show={showModalFC} onHide={handleCloseModalFC} size="lg" contentClassName="sh-modal-content">
  <Modal.Header closeButton style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", padding: "14px 20px" }}>
    <Modal.Title style={{ color: "#fff", fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
      <span style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>📄</span>
      {t("FC Details")}
    </Modal.Title>
  </Modal.Header>
  <Modal.Body style={{ padding: "20px 24px", background: "#f8fafd" }}>
    {prepareEggs?.length > 0 ? prepareEggs.map((data, index) => (
      <div key={index} style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: "12px", padding: "16px 20px", marginBottom: index < prepareEggs.length - 1 ? "12px" : 0 }}>
        {prepareEggs.length > 1 && (
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e67a8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px" }}>
            {t("Certificate")} #{index + 1}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
          {[
            { label: t("No of DFL's"), value: data.numbersOfDfls },
            { label: t("Lot Number"), value: data.lotNumberRsp },
            { label: t("Race"), value: data.raceName }, 
            { label: t("Source of Dfls"), value: data.grainageName },
            { label: t("Date of Brushing"), value: data.dateOfBrushing }, 
            { label: t("No of Chandies"), value: data.noOfChandies },
            { label: t("Estimated Qty of Cocoons (Kg's)"), value: data.expectedCocoon },
            { label: t("Spun on Date (From)"), value: data.spunFromDate },
            { label: t("Spun on Date (To)"), value: data.spunToDate },
            
          ].map((item) => (
            <div key={item.label} style={{ background: "#f8fafd", border: "1.5px solid #e2e8f0", borderRadius: "8px", padding: "8px 12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e67a8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "2px" }}>{item.label}</div>
              <div style={{ fontSize: "13px", color: "#2d3748", fontWeight: 500 }}>{item.value || "N/A"}</div>
            </div>
          ))}
        </div>
        {data.previewUrl && <img style={{ height: "90px", width: "90px", borderRadius: "8px", objectFit: "cover", border: "1.5px solid #e2e8f0", marginBottom: "10px" }} src={data.previewUrl} alt={`FC ${index + 1}`} />}
        <div>
          {(() => {
            const dl = isFcDownloading(data.fitnessCertificateId);
            return (
              <button
                type="button"
                disabled={dl}
                onClick={() => downloadFile(data.fitnessCertificateId, data.fruitsId)}
                style={{
                  background: dl ? "#94a3b8" : "linear-gradient(135deg,#1e67a8,#2d9cdb)",
                  border: "none", borderRadius: "8px", padding: "7px 18px",
                  fontWeight: 700, fontSize: "12px", color: "#fff",
                  cursor: dl ? "not-allowed" : "pointer",
                  boxShadow: dl ? "none" : "0 2px 8px rgba(30,103,168,0.25)",
                  display: "inline-flex", alignItems: "center", gap: "6px",
                }}
              >
                {dl ? (
                  <><span className="spinner-border spinner-border-sm" style={{ width: "12px", height: "12px", borderWidth: "2px" }} /> {t("Downloading…")}</>
                ) : (
                  <>⬇️ {t("Download File")}</>
                )}
              </button>
            );
          })()}
        </div>
      </div>
    )) : (
      <div style={{ textAlign: "center", color: "#a0aec0", padding: "24px 0", fontSize: "14px" }}>{t("No FC details available")}</div>
    )}
  </Modal.Body>
</Modal>



      {/* <Modal show={showModalCrop} onHide={handleCloseModalCrop} size="lg">
        <Modal.Header closeButton style={styles.modalHeader}>
          <Modal.Title style={styles.modalTitle}>{t("Crop Details")}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={styles.modalBody}>
          <div className="d-flex justify-content-center">
            <Row
              className="g-5 d-flex justify-content-center"
              style={{ width: "100%" }}
            >
              <Col lg="12">
                {" "}
                <table
                  className="table small table-bordered"
                  style={styles.table}
                >
                
                  <tbody>
                    <tr>
                      <td style={styles.ctstyle}>{t("No of DFL's")}:</td>
                      <td>{farmerDetails?.numbersOfDfls || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>{t("Lot No")}:</td>
                      <td>{farmerDetails?.lotNumberRsp || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>{t("Rate Per 100 Dfls")}:</td>
                      <td>{farmerDetails?.dflsSource || "N/A"}</td>
                    </tr>
                    <tr>
                      <td style={styles.ctstyle}>{t("Variety")}:</td>
                      <td>{farmerDetails?.raceName || "N/A"}</td>
                    </tr>
                  </tbody>
                </table>
              </Col>
            </Row>
          </div>
        </Modal.Body>
      </Modal> */}

      <Modal show={showModalCrop} onHide={handleCloseModalCrop} size="lg" contentClassName="sh-modal-content">
  <Modal.Header closeButton style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", padding: "14px 20px" }}>
    <Modal.Title style={{ color: "#fff", fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
      <span style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>🌿</span>
      {t("Crop Details")}
    </Modal.Title>
  </Modal.Header>
  <Modal.Body style={{ padding: "20px 24px", background: "#f8fafd" }}>
    <div>
      <Col lg="12">
          {prepareEggs && prepareEggs.length > 0 ? (
            prepareEggs.map((item, index) => (
              <div key={index} style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: "12px", padding: "16px 20px", marginBottom: index < prepareEggs.length - 1 ? "12px" : 0 }}>
                {prepareEggs.length > 1 && (
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e67a8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px" }}>
                    {t("Crop Details")} #{index + 1}
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  {[
                    { label: t("No of DFL's"), value: item.numbersOfDfls },
                    { label: t("Lot No"), value: item.lotNumberRsp },
                    { label: t("Rate per 100 Dfls"), value: item.dflsSource },
                    { label: t("Race"), value: item.raceName },
                     { label: t("Source of Dfls"), value: item.grainageName },
                   { label: t("Date of Brushing"), value: item.dateOfBrushing  }, 
                    { label: t("Spun on Date (From)"), value: item.spunFromDate },
                    { label: t("Spun on Date (To)"), value: item.spunToDate },
                  ].map((f) => (
                    <div key={f.label} style={{ background: "#f8fafd", border: "1.5px solid #e2e8f0", borderRadius: "8px", padding: "8px 12px" }}>
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#1e67a8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "2px" }}>{f.label}</div>
                      <div style={{ fontSize: "13px", color: "#2d3748", fontWeight: 500 }}>{f.value || "N/A"}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div style={{ textAlign: "center", color: "#a0aec0", padding: "24px 0", fontSize: "14px" }}>{t("No crop details available")}</div>
          )}
        </Col>
    </div>
  </Modal.Body>
</Modal>


      <Modal
        show={showModalWeighment}
        onHide={handleCloseModalWeighment}
        size="lg"
      >
        <Modal.Header closeButton style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", padding: "14px 20px" }}>
          <Modal.Title style={{ color: "#fff", fontWeight: 700, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>⚖️</span>
            {t("Initial Weighment")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: "20px 24px", background: "#f8fafd" }}>
          <Form
            noValidate
            validated={validatedInitialWeighment}
            onSubmit={handleinitialWeighment}
          >
            <Row className="g-3">
            {/* {fitnessLotOptions.length > 1 && (
              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="lotParentLevel">
                    {t("Parental Lot Number")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      id="lotParentalLevel"
                      name="lotParentalLevel"
                      type="text"
                      placeholder={t("Enter Parental Lot Number")}
                      value={selectedParentalLotNumber}
                      onChange={(e) => {
                        const enteredValue = e.target.value;
                        setSelectedParentalLotNumber(enteredValue);

                        const matchedLot = fitnessLotOptions.find(
                          (item) => item.lotNumberRsp  === enteredValue
                        );

                        if (matchedLot) {
                          setData((prev) => ({
                            ...prev,
                            lotParentalLevel: matchedLot.lotNumberRsp,
                            dflLotNumber: matchedLot.numbersOfDfls,
                            lotVariety: matchedLot.raceOfDfls,
                            spunFromDate: matchedLot.spunFromDate,
                            spunToDate: matchedLot.spunToDate,
                          }));
                        } else {
                          setData((prev) => ({
                            ...prev,
                            lotParentalLevel: enteredValue,
                            dflLotNumber: "",
                            lotVariety: "",
                            spunFromDate: "",
                            spunToDate: "",
                          }));
                        }
                      }}
                      required
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("Parental Lot Number is required")}
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>
            )} */}

            {fitnessLotOptions.length > 1 && (
              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="lotParentalLevel">
                    {t("Parental Lot Number")}
                    <span className="text-danger">*</span>
                  </Form.Label>

                  <div className="form-control-wrap">
                    <Form.Select
                      id="lotParentalLevel"
                      name="lotParentalLevel"
                      value={selectedParentalLotNumber}
                      onChange={(e) => {
                        const selectedValue = e.target.value;
                        setSelectedParentalLotNumber(selectedValue);

                        const matchedLot = fitnessLotOptions.find(
                          (item) => item.lotNumberRsp === selectedValue
                        );

                        if (matchedLot) {
                          setData((prev) => ({
                            ...prev,
                            lotParentalLevel: matchedLot.lotNumberRsp,
                            dflLotNumber: matchedLot.numbersOfDfls,
                            lotVariety: matchedLot.raceOfDfls,
                            spunFromDate: matchedLot.spunFromDate,
                            spunToDate: matchedLot.spunToDate,
                            saleAndDisposalId: matchedLot.saleAndDisposalId || "",
                          }));
                        } else {
                          setData((prev) => ({
                            ...prev,
                            lotParentalLevel: selectedValue,
                            dflLotNumber: "",
                            lotVariety: "",
                            spunFromDate: "",
                            spunToDate: "",
                            saleAndDisposalId: "",
                          }));
                        }
                      }}
                      required
                    >
                      <option value="">{t("Select Parental Lot Number")}</option>

                      {fitnessLotOptions.map((item, index) => (
                        <option key={index} value={item.lotNumberRsp}>
                          {item.lotNumberRsp}
                        </option>
                      ))}
                    </Form.Select>

                    <Form.Control.Feedback type="invalid">
                      {t("Parental Lot Number is required")}
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>
            )}


              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerFamilyName">
                    {t("Initial Weighment in Kg's")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      id="estimatedWeight"
                      name="estimatedWeight"
                      value={data.estimatedWeight}
                      onChange={handleInputs}
                      type="text"
                      placeholder={t("Enter Initial Weighment in Kg's")}
                      required
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("Initial Weight is required")}
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>

              <Col lg="6">
                <Form.Group className="form-group">
                  <Form.Label htmlFor="farmerFamilyName">
                    {t("No Of Lot")}
                    <span className="text-danger">*</span>
                  </Form.Label>
                  <div className="form-control-wrap">
                    <Form.Control
                      type="number"
                      name="numberOfLot"
                      min={0}
                      value={data.numberOfLot}
                      onChange={handleInputs}
                      placeholder={t("Enter No Of Lot")}
                      required
                    />
                    <Form.Control.Feedback type="invalid">
                      {t("No Of Lot is required")}
                    </Form.Control.Feedback>
                  </div>
                </Form.Group>
              </Col>

              <Col lg="12">
                <div className="d-flex gap g-2 justify-content-center">
                  <div className="gap-col">
                    <button type="submit" style={{ background: "linear-gradient(135deg,#1e67a8,#2d9cdb)", border: "none", borderRadius: "10px", padding: "10px 28px", fontWeight: 700, fontSize: "14px", color: "#fff", cursor: "pointer", boxShadow: "0 4px 14px rgba(30,103,168,0.35)" }}>
                      ✅ {t("Add")}
                    </button>
                  </div>
                  <div className="gap-col">
                    <button type="button" onClick={handleCloseModalWeighment} style={{ background: "#f1f5f9", border: "1.5px solid #d0d9e8", borderRadius: "10px", padding: "10px 24px", fontWeight: 600, fontSize: "14px", color: "#4a5568", cursor: "pointer" }}>
                      {t("Cancel")}
                    </button>
                  </div>
                </div>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
      </Modal>
    </Layout>
  );
}

export default SeedCocoonInward;
