import { Button } from "@/components/Button";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";
import { useQuickDialog } from "@/utils/useQuickDialog";
import { ReactNode, useMemo } from "react";

export interface LocalSavesListProps {
  label?: ReactNode;
  onItemClick: (name: string) => void;
  onOverwriteItem?: (name: string) => void;
  showOverwriteButton?: boolean;
  showDeleteButton?: boolean;
}

export function LocalSavesList({
  label,
  onItemClick,
  onOverwriteItem,
  showOverwriteButton = false,
  showDeleteButton = false,
}: LocalSavesListProps) {
  const { saves, deleteLocalSave } = useLocalSaves();
  const { quickDialog, showQuickDialog } = useQuickDialog();

  const savesList = useMemo(
    () =>
      [...saves.entries()]
        .map(([name, data]) => ({ name, data }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [saves]
  );

  const handleOverwrite = async (name: string) => {
    const result = await showQuickDialog({
      title: "Overwrite?",
      message: `Are you sure you want to overwrite the save "${name}"? This action cannot be undone.`,
      buttons: ["cancel", "confirm"],
    });
    if (result !== "confirm") return;
    onOverwriteItem?.(name);
  };

  const handleDelete = async (name: string) => {
    const result = await showQuickDialog({
      title: "Delete?",
      message: `Are you sure you want to delete the save "${name}"? This action cannot be undone.`,
      buttons: ["cancel", "confirm"],
    });
    if (result !== "confirm") return;
    deleteLocalSave(name);
  };

  if (saves.size === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <p className="text-sm text-foreground/80 select-none">{label}</p>
      )}
      <ul>
        {savesList.map(({ name }) => (
          <li
            key={name}
            className="flex gap-1.5 min-w-0 hover:bg-foreground/10 has-focus-visible:bg-foreground/10 active:bg-foreground/20 group rounded-sm"
          >
            <button
              onClick={() => onItemClick(name)}
              type="button"
              className="truncate flex-1 px-4 py-2 text-sm text-foreground text-left rounded-sm transition-colors focus:outline-none focus-visible:ring-2 ring-foreground/20 ring-offset-2 ring-offset-background select-none"
            >
              {name}
            </button>
            {showOverwriteButton && (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                onClick={() => handleOverwrite(name)}
              >
                Overwrite
              </Button>
            )}
            {showDeleteButton && (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                onClick={() => handleDelete(name)}
              >
                Delete
              </Button>
            )}
          </li>
        ))}
      </ul>
      {quickDialog}
    </div>
  );
}
