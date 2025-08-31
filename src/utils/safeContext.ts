import { createContext, useContext } from "react";

export const createSafeContext = <T>() =>
  createContext<T | undefined>(undefined);

export const useSafeContext = <T>(context: React.Context<T | undefined>) => {
  const ctx = useContext(context);
  if (ctx === undefined) {
    throw new Error(
      "useSafeContext must be used within a Provider with a value"
    );
  }
  return ctx;
};
