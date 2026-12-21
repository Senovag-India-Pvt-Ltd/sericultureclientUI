import React, { useEffect, useState } from "react";
import { Button, Form, Spinner } from "react-bootstrap";
import Swal from "sweetalert2";
import { Icon } from "../../components";
import SearchableSelect from "../../components/SearchableSelect/SearchableSelect";
import api from "../../services/auth/api";

// Comments + Action Owner for one DBT payment-failed ticket. Used inside the Edit popup on the
// ticket list and as a section of the ticket details page. Helpdesk users comment as they work
// a ticket; when they cannot solve it they hand it to someone else (e.g. a developer) by
// changing the Action Owner. Every comment / owner change is kept in the history below the form.

const baseURLDBT = process.env.REACT_APP_API_BASE_URL_DBT;
const MAX_COMMENT = 2000;
const SwalStyled = Swal.mixin({ customClass: { popup: "dpft-swal" } });

export const dtapStyles = `
.dtap-form{background:#f7faff;border:1px solid #e4eef8;border-radius:14px;padding:16px 18px;}
.dtap-owner-now{display:flex;align-items:center;gap:12px;margin-bottom:14px;}
.dtap-av{width:38px;height:38px;flex:0 0 38px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:15px;background:linear-gradient(135deg,#0d3b66,#2f9bd8);}
.dtap-av.sm{width:32px;height:32px;flex:0 0 32px;font-size:13px;}
.dtap-av.none{background:#cfd8e3;}
.dtap-label{font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:#7b899c;font-weight:700;margin-bottom:4px;display:block;}
.dtap-owner-name{font-weight:700;color:#1f2d3d;font-size:15px;line-height:1.2;}
.dtap-owner-sub{font-size:12px;color:#7b899c;}
.dtap-form textarea{border-radius:10px;border-color:#d0d9e8;resize:vertical;min-height:92px;}
.dtap-form textarea:focus{border-color:#2f80ed;box-shadow:0 0 0 3px rgba(47,128,237,.12);}
.dtap-count{font-size:11.5px;color:#93a0b3;}
.dtap-linkbtn{background:none;border:none;padding:0;color:#1a63a6;font-weight:600;font-size:12.5px;}
.dtap-linkbtn:hover{text-decoration:underline;}
.dtap-history{margin-top:18px;}
.dtap-history-title{font-weight:700;color:#1f2d3d;font-size:14px;margin-bottom:10px;display:flex;align-items:center;gap:8px;}
.dtap-item{display:flex;gap:12px;padding:12px 0;border-bottom:1px dashed #e6ecf4;}
.dtap-item:last-child{border-bottom:none;}
.dtap-item-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;}
.dtap-item-who{font-weight:700;color:#1f2d3d;font-size:13.5px;}
.dtap-item-when{font-size:12px;color:#93a0b3;}
.dtap-tag{font-size:11.5px;font-weight:700;border-radius:20px;padding:2px 10px;display:inline-flex;align-items:center;gap:4px;}
.dtap-tag.assign{background:#e7f0ff;color:#1257c9;}
.dtap-tag.unassign{background:#f1f3f5;color:#5b6b7f;}
.dtap-item-text{margin-top:5px;color:#2d3748;font-size:13.5px;white-space:pre-wrap;word-break:break-word;background:#fff;border:1px solid #eef2f7;border-radius:10px;padding:8px 12px;}
.dtap-empty{text-align:center;color:#93a0b3;padding:18px 0;font-size:13px;}
`;

const initialOf = (name) => (name || "?").trim().charAt(0).toUpperCase();

const formatDateTime = (value) => {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch (e) {
    return String(value);
  }
};

const extractError = (err) => {
  try {
    return err.response.data.errorMessages[0].message[0].message;
  } catch (e) { /* ignore */ }
  try {
    return err.response.data.extra.message;
  } catch (e) { /* ignore */ }
  return "Something went wrong. Please try again.";
};

/** What an owner change looked like, as a small tag. */
const ownerChangeTag = (c) => {
  if (c.actionType === "ASSIGNED")
    return <span className="dtap-tag assign"><Icon name="user-check" /> Assigned to {c.toOwnerName || c.toOwner}</span>;
  if (c.actionType === "REASSIGNED")
    return (
      <span className="dtap-tag assign">
        <Icon name="user-check" /> Reassigned {c.fromOwnerName || c.fromOwner} → {c.toOwnerName || c.toOwner}
      </span>
    );
  if (c.actionType === "UNASSIGNED")
    return <span className="dtap-tag unassign">Unassigned from {c.fromOwnerName || c.fromOwner}</span>;
  return null;
};

/**
 * @param {object} props
 * @param {object} props.ticket     the ticket (needs dbtPaymentFailedTicketId, actionOwner, actionOwnerName,
 *                                  actionOwnerAssignedBy, actionOwnerAssignedDate, ticketStatus)
 * @param {Array}  props.owners     [{ username, name, mobile }] from /payment-failed-tickets/action-owners
 * @param {string} props.myUsername the signed-in user's username (for "Assign to me")
 * @param {Function} props.onSaved  called with the updated ticket after a successful save
 */
function DbtTicketActivityPanel({ ticket, owners = [], myUsername, onSaved }) {
  const ticketId = ticket?.dbtPaymentFailedTicketId;
  const currentOwner = ticket?.actionOwner || "";
  const closed = ticket?.ticketStatus === "Closed";

  const [owner, setOwner] = useState(currentOwner);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setOwner(currentOwner);
  }, [currentOwner]);

  useEffect(() => {
    if (!ticketId) return;
    setLoadingHistory(true);
    api
      .get(baseURLDBT + `payment-failed-tickets/${ticketId}/comments`)
      .then((res) => setComments(res?.data?.content || []))
      .catch(() => setComments([]))
      .finally(() => setLoadingHistory(false));
  }, [ticketId]);

  const ownerOptions = owners.map((o) => ({
    value: o.username,
    label: o.name && o.name !== o.username ? `${o.name} (${o.username})` : o.username,
  }));
  const meIsOwnerCandidate = myUsername && owners.some((o) => o.username.toLowerCase() === myUsername.toLowerCase());

  const ownerChanged = (owner || "").toLowerCase() !== currentOwner.toLowerCase();
  const text = comment.trim();
  const canSave = !saving && (ownerChanged || text.length > 0) && comment.length <= MAX_COMMENT;

  const save = () => {
    if (!canSave) return;
    setSaving(true);
    api
      .post(baseURLDBT + `payment-failed-tickets/${ticketId}/comments`, {
        comment: text || null,
        changeOwner: ownerChanged,
        actionOwner: owner || null,
      })
      .then((res) => {
        const content = res?.data?.content || {};
        setComments(content.comments || []);
        setComment("");
        const updated = content.ticket;
        if (updated) setOwner(updated.actionOwner || "");
        SwalStyled.fire({
          icon: "success",
          title: ownerChanged ? (owner ? "Action Owner updated" : "Ticket unassigned") : "Comment added",
          timer: 1600,
          showConfirmButton: false,
        });
        if (onSaved && updated) onSaved(updated);
      })
      .catch((err) => SwalStyled.fire({ icon: "error", title: "Could not save", text: extractError(err) }))
      .finally(() => setSaving(false));
  };

  return (
    <div>
      <style>{dtapStyles}</style>
      <div className="dtap-form">
        <div className="dtap-owner-now">
          <div className={`dtap-av${currentOwner ? "" : " none"}`}>
            {currentOwner ? initialOf(ticket.actionOwnerName || currentOwner) : <Icon name="user" />}
          </div>
          <div>
            <span className="dtap-label mb-0">Current Action Owner</span>
            <div className="dtap-owner-name">
              {currentOwner ? ticket.actionOwnerName || currentOwner : "Unassigned"}
            </div>
            {currentOwner && (
              <div className="dtap-owner-sub">
                {ticket.actionOwnerMobile ? `${ticket.actionOwnerMobile} · ` : ""}
                assigned {formatDateTime(ticket.actionOwnerAssignedDate)}
                {ticket.actionOwnerAssignedBy ? ` by ${ticket.actionOwnerAssignedBy}` : ""}
              </div>
            )}
          </div>
        </div>

        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-end">
            <label className="dtap-label" htmlFor={`dtap-owner-${ticketId}`}>
              {closed ? "Action Owner (locked — ticket closed)" : "Assign / change Action Owner"}
            </label>
            {!closed && meIsOwnerCandidate && (owner || "").toLowerCase() !== myUsername.toLowerCase() && (
              <button type="button" className="dtap-linkbtn mb-1" onClick={() => setOwner(myUsername)}>
                Assign to me
              </button>
            )}
          </div>
          <SearchableSelect
            inputId={`dtap-owner-${ticketId}`}
            options={ownerOptions}
            value={owner}
            onChange={(v) => setOwner(v || "")}
            placeholder="Unassigned — choose who should act on this ticket"
            isDisabled={closed || saving}
          />
          {ownerChanged && (
            <div className="small mt-1" style={{ color: "#1257c9" }}>
              <Icon name="info" className="me-1" />
              {owner
                ? `Will be assigned to ${ownerOptions.find((o) => o.value === owner)?.label || owner} when you save.`
                : "The ticket will become unassigned when you save."}
            </div>
          )}
        </div>

        <div className="mb-2">
          <label className="dtap-label" htmlFor={`dtap-comment-${ticketId}`}>
            Comment {ownerChanged ? "(recommended: say why you are handing it over)" : ""}
          </label>
          <Form.Control
            as="textarea"
            id={`dtap-comment-${ticketId}`}
            value={comment}
            maxLength={MAX_COMMENT}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What was checked, what was done, or what the next person should do…"
            disabled={saving}
          />
          <div className="d-flex justify-content-between mt-1">
            <span className="dtap-count">
              {ownerChanged || text ? "" : "Write a comment or change the Action Owner to save."}
            </span>
            <span className="dtap-count">{comment.length}/{MAX_COMMENT}</span>
          </div>
        </div>

        <div className="d-flex justify-content-end gap-2">
          {(ownerChanged || comment) && (
            <Button
              variant="outline-secondary"
              size="sm"
              disabled={saving}
              onClick={() => { setOwner(currentOwner); setComment(""); }}
            >
              Clear
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={save} disabled={!canSave}>
            {saving ? <Spinner animation="border" size="sm" className="me-1" /> : <Icon name="send" className="me-1" />}
            {ownerChanged && text ? "Save comment & assign" : ownerChanged ? (owner ? "Assign" : "Unassign") : "Add comment"}
          </Button>
        </div>
      </div>

      <div className="dtap-history">
        <div className="dtap-history-title">
          <Icon name="chat" /> History {comments.length ? <span className="text-muted fw-normal">({comments.length})</span> : null}
        </div>
        {loadingHistory ? (
          <div className="dtap-empty"><Spinner animation="border" size="sm" /></div>
        ) : comments.length === 0 ? (
          <div className="dtap-empty">No comments yet. The first comment or assignment will appear here.</div>
        ) : (
          comments.map((c) => (
            <div className="dtap-item" key={c.commentId}>
              <div className="dtap-av sm">{initialOf(c.createdByName || c.createdBy)}</div>
              <div className="flex-grow-1">
                <div className="dtap-item-head">
                  <span className="dtap-item-who">{c.createdByName || c.createdBy || "SYSTEM"}</span>
                  <span className="dtap-item-when">{formatDateTime(c.createdDate)}</span>
                  {ownerChangeTag(c)}
                </div>
                {c.comment ? <div className="dtap-item-text">{c.comment}</div> : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default DbtTicketActivityPanel;
