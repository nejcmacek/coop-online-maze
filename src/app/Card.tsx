import { Button } from "@/components/Button";
import type { FC, PropsWithChildren } from "react";

export interface CardProps {
  title: string;
  showBackButton?: boolean;
  onGoBack?: () => void;
}

export const Card: FC<PropsWithChildren<CardProps>> = ({
  children,
  title,
  showBackButton = false,
  onGoBack,
}) => {
  return (
    <div className="mx-auto w-lg rounded-2xl border border-foreground/10 bg-background/60 p-8 shadow-xl backdrop-blur flex flex-col gap-6">
      <div className="relative">
        {showBackButton && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute left-0 top-0"
            onClick={onGoBack}
          >
            ← Back
          </Button>
        )}
        <h2 className="text-center text-xl font-semibold">{title}</h2>
      </div>
      <div>{children}</div>
    </div>
  );
};
