import type { FC, ReactNode } from "react";

export interface FullScreenMessageProps {
  message: ReactNode;
  button?: ReactNode;
}

export const FullScreenMessage: FC<FullScreenMessageProps> = ({
  message,
  button,
}) => (
  <div className="h-full flex flex-col items-center justify-center gap-4 p-12">
    <div>{message}</div>
    {button}
  </div>
);
