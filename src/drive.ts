import { google, drive_v3 } from "googleapis";
import { createGoogleAuth } from "./googleAuth.js";

const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type DriveImageFile = {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
};

export type DriveProductItem = {
  itemId: string;
  imageFiles: DriveImageFile[];
  driveUrls: string[];
};

function isFolder(file: drive_v3.Schema$File) {
  return file.mimeType === "application/vnd.google-apps.folder";
}

function isSupportedImage(file: drive_v3.Schema$File) {
  const mimeType = file.mimeType ?? "";
  const name = file.name?.toLowerCase() ?? "";
  return (
    IMAGE_MIME_TYPES.has(mimeType) ||
    [".jpg", ".jpeg", ".png", ".webp"].some((extension) => name.endsWith(extension))
  );
}

function toDriveImageFile(file: drive_v3.Schema$File): DriveImageFile {
  if (!file.id || !file.name || !file.mimeType) {
    throw new Error(`Drive file is missing required metadata: ${JSON.stringify(file)}`);
  }

  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    webViewLink: file.webViewLink ?? `https://drive.google.com/file/d/${file.id}/view`
  };
}

export function createDriveClient() {
  return google.drive({ version: "v3", auth: createGoogleAuth() });
}

export async function listFolderChildren(folderId: string) {
  const drive = createDriveClient();
  const files: drive_v3.Schema$File[] = [];
  let pageToken: string | undefined;

  do {
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken, files(id, name, mimeType, webViewLink)",
      pageSize: 1000,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    });

    files.push(...(response.data.files ?? []));
    pageToken = response.data.nextPageToken ?? undefined;
  } while (pageToken);

  return files;
}

export async function listProductItems(folderId: string): Promise<DriveProductItem[]> {
  const children = await listFolderChildren(folderId);
  const subfolders = children.filter(isFolder);

  if (subfolders.length > 0) {
    const items = await Promise.all(
      subfolders.map(async (folder) => {
        if (!folder.id || !folder.name) {
          throw new Error(`Subfolder is missing id or name: ${JSON.stringify(folder)}`);
        }

        const imageFiles = (await listFolderChildren(folder.id))
          .filter(isSupportedImage)
          .map(toDriveImageFile)
          .sort((a, b) => a.name.localeCompare(b.name));

        return {
          itemId: folder.id,
          imageFiles,
          driveUrls: imageFiles.map((file) => file.webViewLink)
        };
      })
    );

    return items.filter((item) => item.imageFiles.length > 0);
  }

  return children
    .filter(isSupportedImage)
    .map(toDriveImageFile)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((file) => ({
      itemId: file.id,
      imageFiles: [file],
      driveUrls: [file.webViewLink]
    }));
}

export async function downloadImageAsDataUrl(file: DriveImageFile): Promise<string> {
  const drive = createDriveClient();
  const response = await drive.files.get(
    { fileId: file.id, alt: "media", supportsAllDrives: true },
    { responseType: "arraybuffer" }
  );

  const buffer = Buffer.from(response.data as ArrayBuffer);
  return `data:${file.mimeType};base64,${buffer.toString("base64")}`;
}
