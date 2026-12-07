import { deleteEntry, listPlacesByEntryId } from "@/lib/db";
import { deleteEntryAndAllAssets } from "@/lib/lib-entry";
import { listPhotosByEntryId, Photo } from "@/lib/lib-photo";
import { PlaceT } from "@/lib/places";

//Automock
jest.mock("@/lib/db");
jest.mock("@/lib/lib-photo");

const mockDeleteEntry = jest.mocked(deleteEntry);
const mockListPlaces = jest.mocked(listPlacesByEntryId);
const mockListPhotos = jest.mocked(listPhotosByEntryId);

beforeEach(() => {
  jest.resetAllMocks();
});

describe("deleteEntryAndAllAssets", () => {
  test("Initiates entry deletion and all assets", async () => {
    // Mock function calls as they happen in the lib
    mockListPhotos.mockResolvedValue([{ id: 1 }, { id: 2 }] as Photo[]);
    mockListPlaces.mockResolvedValue([{ id: 9 }] as PlaceT[]);
    mockDeleteEntry.mockResolvedValue();

    const result = await deleteEntryAndAllAssets(1);
    expect(result.countImages).toBe(2);
    expect(result.countPlaces).toBe(1);
  });
});
