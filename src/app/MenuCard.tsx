import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import type { FC, PropsWithChildren } from "react";

export interface MenuCardProps {
  title: string;
  showBackButton?: boolean;
  isBackButtonDisabled?: boolean;
  onGoBack?: () => void;
}

export const MenuCard: FC<PropsWithChildren<MenuCardProps>> = ({
  children,
  title,
  showBackButton = false,
  isBackButtonDisabled = false,
  onGoBack,
}) => {
  return (
    <Card className="mx-auto w-lg max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-8rem)] overflow-y-auto flex flex-col gap-6">
      <div className="relative">
        {showBackButton && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute left-0 top-0"
            onClick={onGoBack}
            disabled={isBackButtonDisabled}
          >
            ← Back
          </Button>
        )}
        <h2 className="text-center text-xl font-semibold select-none">
          {title}
        </h2>
      </div>
      <div>{children}</div>
    </Card>
  );
};
