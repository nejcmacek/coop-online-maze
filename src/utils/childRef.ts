import { type RefObject, useRef } from "react";

export type ChildRef<T> = RefObject<T | undefined>;

export function useCreateChildRef<T>() {
  const ref = useRef<T | undefined>(undefined);
  return ref;
}

export function useConsumeChildRef<T>(
  childRef: ChildRef<T> | undefined,
  value: T
) {
  if (childRef) {
    childRef.current = value;
  }
}

export function consumeChildRef<T>(
  childRef: ChildRef<T> | undefined,
  value: T
) {
  if (childRef) {
    childRef.current = value;
  }
}

export function clearChildRef<T>(childRef: ChildRef<T> | undefined) {
  if (childRef) {
    childRef.current = undefined;
  }
}

export function getChildRefValue<T>(childRef: ChildRef<T> | undefined) {
  return childRef?.current;
}
