import { Button } from "@/components/Button";

export interface DownloadMapButtonProps {
  getMapData: () => null | object;
}

export function DownloadMapButton({ getMapData }: DownloadMapButtonProps) {
  const handleDownload = () => {
    const mapData = getMapData();
    if (!mapData) return;

    const jsonString = JSON.stringify(mapData);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "coop-online-maze-level.savefile";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="secondary" onClick={handleDownload}>
      Download
    </Button>
  );
}
