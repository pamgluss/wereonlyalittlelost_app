import { act, renderHook } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { ReactNode } from "react";
import { Alert } from "react-native";

import {
  EntryDraftProvider,
  useEntryDraft,
  userEntryReducer,
} from "@/hooks/use-entry-draft";
import { getCredential } from "@/lib/credentials";
import { createEntry, Trip } from "@/lib/db";
import { createCommitWithFiles } from "@/lib/github";
import { addPhoto } from "@/lib/lib-photo";
import { imageFileToMarkdownImage } from "@/lib/markdown-helpers";
import { PlaceInputT, PlaceSearchResult } from "@/lib/places";
import { uploadToR2 } from "@/lib/r2";

// --- Mocks: everything that touches native modules or the network ---
jest.mock("@/lib/db");
jest.mock("@/lib/credentials");
jest.mock("@/lib/github");
jest.mock("@/lib/lib-photo");
jest.mock("@/lib/r2", () => ({
  ...jest.requireActual("@/lib/r2"),
  uploadToR2: jest.fn(),
}));
jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock("expo-file-system", () => ({
  File: jest.fn().mockImplementation(() => ({
    arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)),
  })),
}));

const mockGetCredential = jest.mocked(getCredential);
const mockCreateEntry = jest.mocked(createEntry);
const mockAddPhoto = jest.mocked(addPhoto);
const mockUploadToR2 = jest.mocked(uploadToR2);
const mockCreateCommitWithFiles = jest.mocked(createCommitWithFiles);
const mockRequestPermissions = jest.mocked(
  ImagePicker.requestMediaLibraryPermissionsAsync,
);
const mockLaunchImageLibrary = jest.mocked(ImagePicker.launchImageLibraryAsync);

// --- Fixtures & helpers ---
const TRIP_ID = 1;

const trip: Trip = {
  id: TRIP_ID,
  slug: "japan",
  display_name: "Japan",
  created_at: 0,
  last_sync_date: null,
};

const imageAsset = {
  fileName: "DSC_3077.png",
  uri: "file:///tmp/DSC_3077.png",
  width: 400,
  height: 300,
} as ImagePicker.ImagePickerAsset;

const mockPlaceResult: PlaceSearchResult = {
  name: "Java on Ocean",
  address: "123 Ocean Avenue, San Francisco CA 94127",
  website: "www.example.com",
  googleMapsUrl: "https://www.google.com/maps",
};

const mockPlaceInput: PlaceInputT = {
  entry_id: 1,
  name: mockPlaceResult.name,
  url: mockPlaceResult.website!,
  position: 0,
};

type State = Parameters<typeof userEntryReducer>[0];

const wrapper = ({ children }: { children: ReactNode }) => (
  <EntryDraftProvider tripId={TRIP_ID}>{children}</EntryDraftProvider>
);

// Renders the hook inside its provider; read the latest value from result.current
const renderEntryDraft = () => renderHook(() => useEntryDraft(), { wrapper });

// Grabs a real initial state to feed the reducer directly
const getInitialState = async (): Promise<State> => {
  const { result } = await renderEntryDraft();
  return result.current.state;
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

describe("useEntryDraft", () => {
  test("throws when used outside the provider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useEntryDraft())).rejects.toThrow(
      "useEntryDraft must be used inside <EntryDraftProvider>",
    );
  });

  test("starts with an empty draft for the given trip", async () => {
    const { result } = await renderEntryDraft();

    expect(result.current.state.entry.trip_id).toBe(TRIP_ID);
    expect(result.current.state.entry.draft).toBe(true);
    expect(result.current.state.images).toEqual([]);
    expect(result.current.state.loading).toBe(true);
  });

  test("dispatch updates state through the provider", async () => {
    const { result } = await renderEntryDraft();

    await act(async () => {
      result.current.dispatch({ type: "edit_title", value: "Kyoto" });
    });

    expect(result.current.state.entry.title).toBe("Kyoto");
  });
});

describe("pickImageFromGallery", () => {
  test("inserts the image into the markdown and saves its metadata", async () => {
    mockRequestPermissions.mockResolvedValue({
      granted: true,
    } as ImagePicker.MediaLibraryPermissionResponse);
    mockLaunchImageLibrary.mockResolvedValue({
      canceled: false,
      assets: [imageAsset],
    });

    const expectedMarkdown = imageFileToMarkdownImage(imageAsset.fileName!);

    const { result } = await renderEntryDraft();

    await act(async () => {
      await result.current.pickImageFromGallery();
    });

    expect(result.current.state.entry.body_markdown).toContain(
      expectedMarkdown,
    );
    expect(result.current.state.images.length).toBe(1);
    expect(result.current.state.images).toStrictEqual([
      {
        path: `images/${imageAsset.fileName}`,
        uri: imageAsset.uri,
        width: imageAsset.width,
        height: imageAsset.height,
        caption: "",
      },
    ]);
  });
});

describe("userEntryReducer", () => {
  describe("entry fields", () => {
    test("edit_body_markdown replaces the body", async () => {
      const { result } = await renderEntryDraft();

      const value = "Testing new contents";

      await act(async () => {
        result.current.dispatch({
          type: "edit_body_markdown",
          value,
        });
      });

      expect(result.current.state.entry.body_markdown).toBe(value);
    });

    test("editing one field leaves the others untouched", async () => {
      const { result } = await renderEntryDraft();
      const value = "Testing new contents";

      await act(async () => {
        result.current.dispatch({
          type: "edit_body_markdown",
          value,
        });
      });

      await act(async () => {
        result.current.dispatch({
          type: "edit_difficulty",
          value: "moderate",
        });
      });

      expect(result.current.state.entry.body_markdown).toBe(value);
      expect(result.current.state.entry.difficulty).toBe("moderate");
    });
  });

  describe("images", () => {
    test("insert_asset_in_body_markdown appends a markdown image tag to the body", async () => {
      const { result } = await renderEntryDraft();
      const value = "Testing new contents";
      const markdownForImage = `\n${imageFileToMarkdownImage(imageAsset.fileName!)}\n`;

      await act(async () => {
        result.current.dispatch({
          type: "edit_body_markdown",
          value,
        });

        result.current.dispatch({
          type: "update_cursor_selection_index",
          value: value.length,
        });

        result.current.dispatch({
          type: "insert_asset_in_body_markdown",
          value: markdownForImage,
        });
      });

      expect(result.current.state.entry.body_markdown).toBe(
        `${value}${markdownForImage}`,
      );
    });

    test("insert_image_in_body_markdown can insert an image", async () => {
      const { result } = await renderEntryDraft();
      const segmentOne = "Monday:";
      const segmentTwo = "Tuesday:";
      const value = segmentOne + segmentTwo;
      const markdownForImage = `\n${imageFileToMarkdownImage(imageAsset.fileName!)}\n`;

      await act(async () => {
        result.current.dispatch({
          type: "edit_body_markdown",
          value,
        });

        result.current.dispatch({
          type: "update_cursor_selection_index",
          value: 7,
        });

        result.current.dispatch({
          type: "insert_asset_in_body_markdown",
          value: markdownForImage,
        });
      });

      expect(result.current.state.entry.body_markdown).toBe(
        `${segmentOne}${markdownForImage}${segmentTwo}`,
      );
      expect(result.current.state.cursorPosition).toBe(
        7 + markdownForImage.length,
      );
    });

    test("add_image_metadata adds image metadata to the state", async () => {
      const { result } = await renderEntryDraft();
      await act(async () => {
        result.current.dispatch({
          type: "add_image_metadata",
          value: imageAsset,
        });
      });

      expect(result.current.state.images.length).toBe(1);
      expect(result.current.state.images[0]).toBe(imageAsset);
    });
  });

  describe("places", () => {
    test("insert_asset_in_body_markdown appends a markdown place to the body", async () => {
      const { result } = await renderEntryDraft();
      const placeMarkdown = `[${mockPlaceResult.name}](${mockPlaceResult.website ? mockPlaceResult.website : mockPlaceResult.googleMapsUrl})`;
      await act(async () => {
        result.current.dispatch({
          type: "insert_asset_in_body_markdown",
          value: placeMarkdown,
        });
      });

      expect(result.current.state.entry.body_markdown).toBe(placeMarkdown);
    });
  });
});

// Referenced so the fixtures/mocks above stay "used" until the todos are filled in
void [
  trip,
  getInitialState,
  mockGetCredential,
  mockCreateEntry,
  mockAddPhoto,
  mockUploadToR2,
  mockCreateCommitWithFiles,
  mockLaunchImageLibrary,
];
