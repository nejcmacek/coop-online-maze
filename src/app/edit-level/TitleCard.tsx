"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import Link from "next/link";
import classNames from "classnames";
import { useQuickDialog } from "@/utils/useQuickDialog";
import { usePreventAccidentalClose } from "@/utils/usePreventAccidentalClose";
import type { MouseEvent } from "react";
import { useRouter } from "next/navigation";

export interface TitleCardProps {
  className?: string;
}

export function TitleCard({ className }: TitleCardProps) {
  const { quickDialog, showQuickDialog } = useQuickDialog();
  const router = useRouter();

  usePreventAccidentalClose();

  const handleGoBack = async (e: MouseEvent) => {
    e.preventDefault();

    const result = await showQuickDialog({
      title: "Go back to main menu",
      message:
        "Are you sure you want to go back to the main menu? Unsaved changes will be lost.",
      buttons: ["no", "yes"],
    });

    if (result !== "yes") return;

    router.push("/");
  };

  return (
    <Card
      className={classNames("flex gap-3 items-center", className)}
      size="sm"
    >
      <Link href="/" onClick={handleGoBack}>
        <Button
          variant="ghost"
          size="sm"
          title="Back to main menu"
          layout="icon"
        >
          ←
        </Button>
      </Link>
      <h1 className="text-xl text-foreground mr-4">Level editor</h1>
      {quickDialog}
    </Card>
  );
}
