import { deleteEntry, listPlacesByEntryId } from "./db";
import { listPhotosByEntryId } from "./lib-photo";

type DeleteEntryRet = {
  countImages: number;
  countPlaces: number;
  error?: string;
};
export const deleteEntryAndAllAssets = async (
  entryId: number,
): Promise<DeleteEntryRet> => {
  let report: DeleteEntryRet = {
    countImages: 0,
    countPlaces: 0,
  };

  try {
    const photos = await listPhotosByEntryId(entryId);
    const places = await listPlacesByEntryId(entryId);

    await deleteEntry(entryId);

    report.countImages = photos.length;
    report.countPlaces = places.length;
  } catch (error) {
    report.error = error instanceof Error ? error.message : "Delete Failed";
  }

  return report;
};
