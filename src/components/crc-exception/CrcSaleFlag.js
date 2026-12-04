import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "../Icon/Icon";
import api from "../../services/auth/api";
import { CRC_EXCEPTION_BASE, crcStyles, ruleLabel } from "./crcExceptionUi";

// SV-019: flag on the existing Chawki Management (sale) screens. The backend only returns flags to officials
// (TSC / ADS / DD / JD / state level); for anyone else the map is empty and nothing is shown.

/** {chowkiId: {count, high, rules[]}} for the given CRC sale ids. */
export function useCrcSaleFlags(chowkiIds) {
  const [flags, setFlags] = useState({});
  const key = (chowkiIds || []).filter((x) => x !== null && x !== undefined).join(",");
  useEffect(() => {
    if (!key || !process.env.REACT_APP_API_BASE_URL_CHAWKI_MANAGEMENT) { setFlags({}); return undefined; }
    let alive = true;
    api.post(`${CRC_EXCEPTION_BASE}live-by-sale`, key.split(",").map(Number))
      .then((r) => { if (alive) setFlags(r.data?.content && !r.data.content.error ? r.data.content : {}); })
      .catch(() => { if (alive) setFlags({}); });
    return () => { alive = false; };
  }, [key]);
  return flags;
}

/** Small badge linking to the exceptions of one sale. */
export function CrcSaleFlag({ chowkiId, info }) {
  const { t } = useTranslation();
  if (!info || !info.count) return null;
  const title = (info.rules || []).map((r) => t(ruleLabel(r))).join(", ");
  return (
    <Link to={`/seriui/crc-sale-exceptions?chowkiId=${chowkiId}`} className={`crx-flag ms-2 ${info.high ? "" : "medium"}`} title={title}>
      <Icon name="alert-fill" />{info.count} {t(info.count === 1 ? "exception" : "exceptions")}
    </Link>
  );
}

/** Banner for the sale view page. */
export function CrcSaleBanner({ chowkiId }) {
  const { t } = useTranslation();
  const flags = useCrcSaleFlags(chowkiId ? [chowkiId] : []);
  const info = flags[String(chowkiId)];
  if (!info || !info.count) return null;
  return (
    <div className="crx-banner">
      <style>{crcStyles}</style>
      <span className="ic"><Icon name="alert-fill" /></span>
      <div className="flex-grow-1">
        <b>{t("This CRC sale is flagged as inconsistent")}</b> ({info.count} {t("open exception(s)")})
        <ul>{(info.rules || []).map((r) => <li key={r}>{t(ruleLabel(r))}</li>)}</ul>
      </div>
      <Link to={`/seriui/crc-sale-exceptions?chowkiId=${chowkiId}`} className="crx-flag">
        <Icon name="eye" />{t("Review")}
      </Link>
    </div>
  );
}
