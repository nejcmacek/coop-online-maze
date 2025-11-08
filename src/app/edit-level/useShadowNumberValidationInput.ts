import { type ChangeEvent, useState } from "react";

export interface ShadowNumberCoercionParams {
  valueAsNumber: number;
  valueAsString: string;
  previousExternalValue: number;
}

/**
 * In cases where we have an number input where the number needs to be validated
 * before updating the external state, this hook helps manage an internal state.
 *
 * @param externalValue The value from external state
 * @param setExternalValue Function to update the external state
 * @param isNumberValid Function to validate the value
 * @param coerce Function to coerce the value on blur (e.g., clamp to valid range)
 * @returns  A tuple containing:
 *   - The value to display in the input (either external or internal)
 *   - An onChange handler to update the internal state and possibly the external state
 *   - A reset function to sync the internal state with the external state
 */
export const useShadowNumberValidationInput = (
  externalValue: number,
  setExternalValue: (value: number) => void,
  isNumberValid: (value: number) => boolean,
  coerce: (params: ShadowNumberCoercionParams) => number
) => {
  const externalValueAsString = externalValue.toString();
  const [internalValue, setInternalValue] = useState(externalValueAsString);
  const [isSynced, setIsSynced] = useState(true);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const valueAsNumber = event.target.valueAsNumber;
    const value = event.target.value;
    const isValid = isNumberValid(valueAsNumber);

    setIsSynced(isValid);
    setInternalValue(value);

    if (isValid) {
      setExternalValue(valueAsNumber);
    }
  };

  const displayValue = isSynced ? externalValueAsString : internalValue;

  const onBlur = () => {
    if (isSynced) return;
    const valueAsNumber = parseFloat(internalValue);
    const coercedValue = coerce({
      valueAsNumber,
      valueAsString: internalValue,
      previousExternalValue: externalValue,
    });
    setExternalValue(coercedValue);
    setIsSynced(true);
  };

  return [displayValue, onChange, onBlur] as const;
};
