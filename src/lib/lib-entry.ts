import { deleteEntry, deletePlace, listPlacesByEntryId } from "./db";
import { deletePhoto, listPhotosByEntryId } from "./lib-photo";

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

  // Prep async functions
  const deleteEntryPromise = deleteEntry(entryId);

  const photos = await listPhotosByEntryId(entryId);
  const places = await listPlacesByEntryId(entryId);

  const photoPromises = photos.map((photo) => {
    return deletePhoto(photo.id);
  });

  const placePromises = places.map((place) => {
    return deletePlace(place.id);
  });

  await deleteEntryPromise;
  // Promise.all will reject as soon as one of the Promises in the array rejects.
  // Promise.allSettled will resolve with an object of
  // { status: 'rejected', reason: <error> } at that place in the array.
  const photoResults = await Promise.allSettled(photoPromises);
  const photoErrors = photoResults
    .filter((result) => result.status === "rejected")
    .map((result) => result.reason);
  if (photoErrors.length > 0) {
    report.error = "Failed to delete photos" + photoErrors.join("\n");
    return report;
  }
  report.countImages = photos.length;
  const placeResults = await Promise.allSettled(placePromises);
  const placeErrors = placeResults
    .filter((result) => result.status === "rejected")
    .map((result) => result.reason);
  if (placeErrors.length > 0) {
    report.error = "Failed to delete places" + placeErrors.join("\n");
    return report;
  }
  report.countPlaces = places.length;

  return report;
};
