import classNames from "classnames";

export interface ButtonGroupOption<T> {
  label: string;
  value: T;
}

export interface ButtonGroupProps<T> {
  /** Describes the choice to screen readers. */
  label: string;
  options: readonly ButtonGroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Buttons joined together, of which exactly one is selected. */
export function ButtonGroup<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: ButtonGroupProps<T>) {
  const selectedIndex = options.findIndex((option) => option.value === value);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be a grid in all browsers
    <div
      role="group"
      aria-label={label}
      className="relative grid auto-cols-fr grid-flow-col rounded-lg bg-foreground/5 outline outline-foreground/20"
    >
      {selectedIndex !== -1 && (
        <div
          className="absolute inset-y-0 left-0 rounded-lg bg-foreground shadow-sm transition-transform duration-200 ease-out"
          style={{
            width: `${100 / options.length}%`,
            transform: `translateX(${selectedIndex * 100}%)`,
          }}
        />
      )}
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={classNames([
            "relative rounded-lg px-4 py-1.5 text-sm font-medium transition-colors duration-200 select-none",
            "ring-foreground/20 ring-offset-2 ring-offset-background focus:outline-none focus-visible:ring-2",
            option.value === value
              ? "text-background"
              : "text-foreground hover:bg-foreground/5",
          ])}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
