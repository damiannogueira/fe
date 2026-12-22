import classNames from "classnames";

import style from "./index.module.css";
import { IncludeClassName } from "./types";

interface Props extends IncludeClassName {
  error?: string;
  id?: string;
}

export default function FieldInfo({ error, className, id }: Props) {
  return (
    <div id={id} className={classNames(style["form-error"], className)}>
      {error ? <em>{error}</em> : null}
    </div>
  );
}
