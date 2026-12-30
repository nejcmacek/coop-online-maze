import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { DialogContent } from "@/components/DialogContent";
import { TextField } from "@/components/TextField";
import { type FormEvent, useMemo, useState } from "react";
import { LocalSavesList } from "@/components/LocalSavesList";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";

export interface SaveMapButtonProps {
  getMapData: () => null | object;
}

export function SaveMapButton({ getMapData }: SaveMapButtonProps) {
  const { saves, saveLocalSave } = useLocalSaves();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const curatedName = name.trim();
  const isNameValid = curatedName.length > 0;

  const showAlreadyExistsWarning = useMemo(() => {
    if (!name) return false;
    return saves.has(name);
  }, [name, saves]);

  const handleClick = () => {
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
  };

  const handleSave = (customName: string) => {
    const mapData = getMapData();
    if (!mapData) return false;

    try {
      saveLocalSave(customName, mapData);
    } catch {
      setError(
        "There's no space left in local storage. Delete some saves, or download the level instead."
      );
      return false;
    }
    setError(null);
    setIsDialogOpen(false);

    return true;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!isNameValid) return;

    const wasSuccessful = handleSave(curatedName);
    if (wasSuccessful) {
      setName("");
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={handleClick}>
        Save locally
      </Button>
      <Dialog isOpen={isDialogOpen} onClose={handleClose}>
        <DialogContent
          title="Save locally"
          onClose={handleClose}
          className="flex flex-col gap-4"
        >
          <form
            onSubmit={handleSubmit}
            className="flex gap-1.5 items-start"
            method="dialog"
          >
            <TextField
              data-autofocus
              label="Save as new level:"
              placeholder="Level name"
              className="flex-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              supportText={
                error ??
                (showAlreadyExistsWarning
                  ? "A save with this name already exists, it will be overridden."
                  : undefined)
              }
              supportTextType="error"
            />
            <Button
              variant="primary"
              type="submit"
              className="mt-[27px]"
              disabled={!isNameValid}
            >
              Save
            </Button>
          </form>
          <LocalSavesList
            label="Or overwrite existing saves:"
            onItemClick={(name) => setName(name)}
            onOverwriteItem={handleSave}
            showDeleteButton
            showOverwriteButton
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
