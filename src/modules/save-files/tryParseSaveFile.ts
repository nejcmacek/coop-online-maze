import type { SaveFileType } from "./schemas/latest";
import { SaveFileV1Schema } from "./schemas/v1.0";

export interface SaveFileParsingError {
  isSuccess: false;
  message: string;
  details: string;
}

export interface SaveFileParsingSuccess {
  isSuccess: true;
  data: SaveFileType;
}

export type SaveFileParsingResult =
  | SaveFileParsingError
  | SaveFileParsingSuccess;

export function tryParseSaveFile(data: unknown): SaveFileParsingResult {
  let dataObject = data;

  if (typeof dataObject === "string") {
    try {
      dataObject = JSON.parse(dataObject);
    } catch {
      return {
        isSuccess: false,
        message: "Malformed save file.",
        details: "Invalid JSON format.",
      };
    }
  }

  if (typeof dataObject !== "object" || dataObject === null) {
    return {
      isSuccess: false,
      message: "Malformed save file.",
      details: "Data is not an object.",
    };
  }

  const version = extractLocalSaveVersionFromDataObject(dataObject);

  if (!version) {
    return {
      isSuccess: false,
      message: "Invalid save file.",
      details: "Missing or invalid version field.",
    };
  }

  if (version !== "1.0") {
    return {
      isSuccess: false,
      message: "Invalid save file.",
      details: `Unsupported version: ${version}.`,
    };
  }

  const parseResult = SaveFileV1Schema.safeParse(data);

  if (!parseResult.success) {
    console.error(parseResult.error);
    return {
      isSuccess: false,
      message: "Invalid save file.",
      details: "See console for details.",
    };
  }

  return { isSuccess: true, data: parseResult.data };
}

function extractLocalSaveVersionFromDataObject(data: object): string | null {
  if (!("version" in data)) return null;
  if (typeof data.version !== "string") return null;
  return data.version;
}
