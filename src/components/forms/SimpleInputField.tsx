"use client";
import { useId } from "react";
import { Control, Controller, FieldValues, Path } from "react-hook-form";

import FieldInfo from "./FieldInfo";
import style from "./index.module.css";
import { InputType } from "./types";

interface Props<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  infoMsg?: string;
  inputType?: InputType;
  onFocus?: (e: React.FocusEvent<HTMLElement>) => void;
}

export default function SimpleInputField<T extends FieldValues>({
  control,
  name,
  label,
  infoMsg,
  inputType = "text",
  onFocus,
}: Props<T>) {
  const errorId = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={style["simple-input-form-field"]}>
          {infoMsg && <i className={style["simple-input-form-info"]}>{infoMsg}</i>}
          <label htmlFor={name} className={style["form-form-field"]} onFocus={onFocus}>
            <span>{label}</span>
            <input
              ref={field.ref}
              id={name}
              name={name}
              type={inputType}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value)}
              value={field.value ?? ""}
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={fieldState.error?.message ? errorId : undefined}
            />
          </label>
          {fieldState.error?.message && (
            <FieldInfo id={errorId} className={style["simple-input-form-error"]} error={fieldState.error.message} />
          )}
        </div>
      )}
    />
  );
}
