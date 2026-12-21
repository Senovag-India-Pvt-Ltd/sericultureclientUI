import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import api from "../../services/auth/api";

// Login popup: "You have N DBT failed tickets assigned to you". Shown once per login (keyed on
// the login's JWT), on the first page that loads, only when the user is Action Owner of at least
// one open ticket. Users without DBT-ticket access get count 0 from the API and never see it.

const baseURLDBT = process.env.REACT_APP_API_BASE_URL_DBT;
const SEEN_KEY = "dbt-assigned-notice-seen";
let checkedLoginKey = null; // every page mounts its own layout: ask the API once per login

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmt = (v) => {
  if (!v) return "";
  try {
    return new Date(v).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
};

const failureLabel = (t) =>
  t === "PAYMENT_FAILED" ? "Payment failed" : t === "ACKNOWLEDGEMENT_FAILED" ? "Ack failed" : "";

const styles = `
.dban-pop.swal2-popup{border-radius:18px;padding:0 0 18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.22);width:34em;}
.dban-head{background:linear-gradient(120deg,#0d3b66 0%,#1a63a6 52%,#2f9bd8 100%);color:#fff;padding:20px 24px 18px;text-align:left;}
.dban-eyebrow{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.85;}
.dban-title{font-size:20px;font-weight:800;margin-top:4px;line-height:1.3;}
.dban-count{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 9px;border-radius:17px;background:#fff;color:#0d3b66;font-weight:800;margin-right:8px;}
.dban-body{padding:14px 22px 0;text-align:left;}
.dban-item{border:1px solid #e4eef8;background:#f7faff;border-radius:12px;padding:10px 13px;margin-bottom:8px;}
.dban-row{display:flex;justify-content:space-between;gap:10px;align-items:center;}
.dban-arn{font-weight:800;color:#0d3b66;font-size:13.5px;}
.dban-tag{font-size:11px;font-weight:700;border-radius:20px;padding:2px 9px;background:#ffe3e3;color:#c92a2a;white-space:nowrap;}
.dban-sub{font-size:12.5px;color:#5b6b7f;margin-top:2px;}
.dban-comment{font-size:12.5px;color:#2d3748;margin-top:5px;background:#fff;border-radius:8px;padding:5px 9px;border:1px solid #eef2f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.dban-more{font-size:12.5px;color:#7b899c;text-align:center;margin:4px 0 0;}
.dban-pop .swal2-actions{margin-top:14px;}
`;

function DbtAssignedTicketsNotice() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("jwtToken");
    if (!token || !baseURLDBT) return;
    const loginKey = token.slice(-24);
    if (checkedLoginKey === loginKey || localStorage.getItem(SEEN_KEY) === loginKey) return;
    checkedLoginKey = loginKey;

    api
      .get(baseURLDBT + `payment-failed-tickets/my-assigned-summary`, { params: { limit: 5 } })
      .then((res) => {
        localStorage.setItem(SEEN_KEY, loginKey); // once per login, whatever the answer
        const content = res?.data?.content || {};
        const count = Number(content.count) || 0;
        if (count <= 0) return;
        const tickets = content.tickets || [];

        const items = tickets
          .map(
            (t) => `
            <div class="dban-item">
              <div class="dban-row">
                <span class="dban-arn">${esc(t.ticketArn)}</span>
                ${failureLabel(t.failureType) ? `<span class="dban-tag">${failureLabel(t.failureType)}</span>` : ""}
              </div>
              <div class="dban-sub">${esc(t.farmerName || "-")}${t.applicationNumber ? ` · ${esc(t.applicationNumber)}` : ""}</div>
              <div class="dban-sub">Assigned ${esc(fmt(t.assignedDate))}${t.assignedBy ? ` by ${esc(t.assignedBy)}` : ""}</div>
              ${t.latestComment ? `<div class="dban-comment" title="${esc(t.latestComment)}">💬 ${esc(t.latestComment)}</div>` : ""}
            </div>`
          )
          .join("");
        const more = count > tickets.length ? `<div class="dban-more">+ ${count - tickets.length} more</div>` : "";

        Swal.fire({
          html: `
            <style>${styles}</style>
            <div class="dban-head">
              <div class="dban-eyebrow">DBT Failed Tickets</div>
              <div class="dban-title"><span class="dban-count">${count}</span>${
                count === 1 ? "ticket is" : "tickets are"
              } assigned to you</div>
            </div>
            <div class="dban-body">${items}${more}</div>`,
          customClass: { popup: "dban-pop" },
          showCancelButton: true,
          confirmButtonText: "View my tickets",
          cancelButtonText: "Later",
          confirmButtonColor: "#0d3b66",
          reverseButtons: true,
          focusConfirm: true,
        }).then((r) => {
          if (r.isConfirmed) navigate("/seriui/dbt-payment-failed-tickets?owner=me");
        });
      })
      .catch(() => {
        /* never block the page on this */
      });
  }, [navigate]);

  return null;
}

export default DbtAssignedTicketsNotice;
