import type { FC, InputHTMLAttributes, ReactNode } from "react";

export interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
}

export const Checkbox: FC<CheckboxProps> = ({ label, ...props }) => {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-foreground/80 select-none has-disabled:opacity-50">
      <input type="checkbox" className="size-4 accent-foreground" {...props} />
      {label}
    </label>
  );
};
