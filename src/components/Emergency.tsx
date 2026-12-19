import { useI18n } from "../i18n";
import { Icon } from "./Icon";

/** Not ember red: that colour is reserved for the report button. Inverted colours make it stand out instead. */
export function Emergency() {
  const { t } = useI18n();
  return (
    <a className="btn btn--emergency btn--block" href="tel:112">
      <Icon name="phone" />
      {t("emergency")}
    </a>
  );
}
