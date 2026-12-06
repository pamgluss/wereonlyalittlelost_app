import {
  addPlace,
  createEntry,
  CreateEntryInput,
  getEntryByTripAndSlug,
  Trip,
  updateEntry,
} from "@/lib/db";
import {
  createContext,
  Dispatch,
  ReactNode,
  useContext,
  useReducer,
} from "react";

import {
  BLOG_BASE_BRANCH,
  BLOG_OWNER,
  BLOG_REPO,
  TRIPS_LIST_PATH,
} from "@/constants/blog";
import { getCredential } from "@/lib/credentials";
import { createCommitWithFiles, GitHubFile } from "@/lib/github";
import { addPhoto, ImageMetadata } from "@/lib/lib-photo";
import {
  generateHeaderKeys,
  generateMarkdownHeading,
  getLocalImagePathsFromMarkdown,
  imageFileToMarkdownImage,
  titleToSlug,
} from "@/lib/markdown-helpers";
import { PlaceSearchResult } from "@/lib/places";
import {
  contentTypeFor,
  formatR2KeyFromPath,
  R2_ACCOUNT_ID,
  R2_BUCKET,
  R2_PUBLIC_URL_BASE,
  uploadToR2,
} from "@/lib/r2";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
// import ImageCropPicker from "react-native-image-crop-picker";

// Reducer function
type Actions =
  | "edit_title"
  | "edit_slug"
  | "pick_date"
  | "edit_tags"
  | "edit_difficulty"
  | "edit_rating"
  | "change_draft_status"
  | "edit_body_markdown"
  | "insert_asset_in_body_markdown"
  | "add_image_metadata"
  | "add_place_to_post"
  | "update_image_metadata"
  | "update_cursor_selection_index"
  | "set_trip_details"
  | "set_is_post_creating"
  | "set_last_save_date"
  | "set_is_branch_creating"
  | "set_branch"
  | "set_is_loading"
  | "set_is_places_modal_open";

type FormAction = {
  type: Actions;
  value: any;
};

type SavePostReturn = {
  editedMarkdown: string;
  entrySlug: string;
  error?: string;
};

type EntryDraftState = {
  entry: CreateEntryInput;
  loading: boolean;
  trip: Trip | null;
  branchName: string;
  branchUrl: string;
  lastSaveTS: string;
  creatingPost: boolean;
  creatingBranch: boolean;
  images: ImageMetadata[];
  cursorPosition: number;
  showPlaceModal: boolean;
  places: PlaceSearchResult[];
};

// What consumers get back from useEntryDraft()
type EntryDraftContextT = {
  state: EntryDraftState;
  dispatch: Dispatch<FormAction>;
  pickImageFromGallery: () => void;
  savePost: () => Promise<SavePostReturn>;
  submitPost: () => void;
};

export function userEntryReducer(
  state: EntryDraftState,
  action: FormAction,
): EntryDraftState {
  switch (action.type) {
    case "edit_title": {
      return {
        ...state,
        entry: {
          ...state.entry,
          title: action.value,
        },
      };
    }
    case "pick_date": {
      return {
        ...state,
        entry: {
          ...state.entry,
          date: action.value,
        },
      };
    }
    case "edit_difficulty": {
      return {
        ...state,
        entry: {
          ...state.entry,
          difficulty: action.value,
        },
      };
    }
    case "edit_rating": {
      return {
        ...state,
        entry: {
          ...state.entry,
          rating: action.value,
        },
      };
    }
    case "edit_slug": {
      return {
        ...state,
        entry: {
          ...state.entry,
          slug: action.value,
        },
      };
    }
    case "edit_tags": {
      return {
        ...state,
        entry: {
          ...state.entry,
          tags: action.value,
        },
      };
    }
    case "change_draft_status": {
      return {
        ...state,
        entry: {
          ...state.entry,
          draft: action.value,
        },
      };
    }
    case "edit_body_markdown": {
      return {
        ...state,
        entry: {
          ...state.entry,
          body_markdown: action.value,
        },
      };
    }
    case "insert_asset_in_body_markdown": {
      let bodyMarkdownCopy = state.entry.body_markdown ?? "";
      bodyMarkdownCopy =
        bodyMarkdownCopy.slice(0, state.cursorPosition) +
        action.value +
        bodyMarkdownCopy.slice(state.cursorPosition);

      return {
        ...state,
        entry: {
          ...state.entry,
          body_markdown: bodyMarkdownCopy,
        },
        cursorPosition: (state.cursorPosition += action.value.length),
      };
    }
    case "add_place_to_post": {
      return {
        ...state,
        places: [...state.places, action.value],
      };
    }
    case "set_trip_details": {
      return {
        ...state,
        trip: action.value,
      };
    }
    case "set_is_loading": {
      return {
        ...state,
        loading: action.value,
      };
    }
    case "set_is_post_creating": {
      return {
        ...state,
        creatingPost: action.value,
      };
    }
    case "set_last_save_date": {
      return {
        ...state,
        lastSaveTS: action.value,
      };
    }
    case "set_is_branch_creating": {
      return {
        ...state,
        creatingBranch: action.value,
      };
    }
    case "set_branch": {
      return {
        ...state,
        branchName: action.value.name,
        branchUrl: action.value.url,
      };
    }
    case "add_image_metadata": {
      return {
        ...state,
        images: [...state.images, action.value],
      };
    }
    case "update_image_metadata": {
      return {
        ...state,
        images: action.value,
      };
    }
    case "update_cursor_selection_index": {
      return {
        ...state,
        cursorPosition: Number(action.value),
      };
    }
    case "set_is_places_modal_open": {
      return {
        ...state,
        showPlaceModal: action.value,
      };
    }
  }
}

// Initial state
function initState(trip_id: number): EntryDraftState {
  const date = new Date().toISOString();
  return {
    entry: {
      trip_id,
      slug: "",
      title: "",
      date,
      tags: [],
      difficulty: null,
      rating: null,
      draft: true,
      body_markdown: "",
      writer_source: "app",
    },
    loading: true,
    lastSaveTS: "",
    trip: null,
    branchName: "",
    branchUrl: "", // technically could derive this from branchName but eh
    creatingPost: false,
    creatingBranch: false,
    images: [],
    showPlaceModal: false,
    places: [],
    cursorPosition: 0,
  };
}

// Starts as null so useEntryDraft can tell when there is no provider above it
const EntryDraftContext = createContext<EntryDraftContextT | null>(null);

// The provider is a component: it owns the state and shares it with everything inside it
export function EntryDraftProvider({
  tripId,
  children,
}: {
  tripId: number;
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(userEntryReducer, initState(tripId));

  const dispatchNewImageData = async (
    assets: ImagePicker.ImagePickerAsset[],
  ): Promise<void> => {
    assets.forEach(async (asset) => {
      if (!asset.fileName) return;

      let croppedAsset = asset;

      // TODO: Re-enable this when we have a proper dev build
      // and aren't using expo go
      // try {
      //   ImageCropPicker.openCropper({
      //     path: asset.uri,
      //     mediaType: "photo",
      //     freeStyleCropEnabled: true,
      //     width: asset.width,
      //     height: asset.height,
      //   }).then((image) => {
      //     console.log(image);
      //     croppedAsset.uri = image.path;
      //     croppedAsset.width = image.width;
      //     croppedAsset.height = image.height;
      //   });
      // } catch (error) {}

      const markdownForImage = `\n${imageFileToMarkdownImage(String(croppedAsset.fileName))}\n`;
      dispatch({
        type: "insert_asset_in_body_markdown",
        value: markdownForImage,
      });

      const path = `images/${croppedAsset.fileName}`;

      //TODO: grab the returned URI (asset.uri) and copy or move it to a new path with your custom filename using expo-file-system
      const newImage: ImageMetadata = {
        path,
        uri: croppedAsset.uri,
        width: croppedAsset.width,
        height: croppedAsset.height,
        caption: "", // todo
      };

      dispatch({ type: "add_image_metadata", value: newImage });
    });
  };

  const dispatchSaveR2UploadURL = (path: string, url: string): void => {
    // Copy the state
    const stateImagesCopy = state.images;

    // find the existing image
    const existingImage = stateImagesCopy.find((image) => {
      return image.path === path;
    });

    if (!existingImage) return; // nothing to do

    existingImage.remote_url = url;

    dispatch({ type: "update_image_metadata", value: stateImagesCopy });
  };

  // Copied wholesale from the expo docs
  const pickImageFromGallery = async () => {
    // No permissions request is necessary for launching the image library.
    // Manually request permissions for videos on iOS when `allowsEditing` is set to `false`
    // and `videoExportPreset` is `'Passthrough'` (the default), ideally before launching the picker
    // so the app users aren't surprised by a system dialog after picking a video.
    // See "Invoke permissions for videos" sub section for more details.
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(
        "Permission required",
        "Permission to access the media library is required.",
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      // TODO: Not compatible with allowsEditing, needs a follow up to allow
      // selecting multiple + editing assets after
      // allowsMultipleSelection: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (result.canceled) return;

    const assets = result.assets;
    if (assets.length < 1) {
      Alert.alert(
        "You need to pick an image",
        "Result did not have any assets.",
      );
      return;
    }

    //Save a map of image paths (for the markdown) to image URIs (for the upload) so that we know what to upload when the post is submitted
    dispatchNewImageData(assets);
  };

  const savePost = async (): Promise<SavePostReturn> => {
    let returnShape: SavePostReturn = {
      editedMarkdown: "",
      entrySlug: "",
    };
    if (!state.trip) {
      Alert.alert("Trip is null", "Cannot submit without an associated trip.");
      return {
        ...returnShape,
        error: "Trip is null",
      };
    }

    dispatch({ type: "set_is_post_creating", value: true });

    const trip = state.trip;

    // Generate a slug from the title
    const entrySlug = titleToSlug(state.entry.title);
    returnShape.entrySlug = entrySlug;
    dispatch({ type: "edit_slug", value: entrySlug });

    // First construct the markdown header
    const headerKeys = generateHeaderKeys(state.entry, trip);
    const headerMarkdown = generateMarkdownHeading(headerKeys);

    // Second, append the input markdown
    const newMarkdown = headerMarkdown + "\n" + state.entry.body_markdown;

    // Third, search our map for the images to make sure we have the URI - if we don't, error
    // It's possible there are no matches, in which case we can skip this step
    const matches = getLocalImagePathsFromMarkdown(newMarkdown);
    let editedMarkdown = newMarkdown;
    if (matches) {
      const accessKeyId = await getCredential("r2_access_key_id");
      const secretAccessKey = await getCredential("r2_secret_access_key");
      if (!accessKeyId || !secretAccessKey) {
        Alert.alert(
          "Missing R2 Creds",
          "You need to set up R2 key and/or secret access key.",
        );
        dispatch({ type: "set_is_post_creating", value: false });
        return {
          ...returnShape,
          error: "Missing R2 Creds",
        };
      }

      // Fourth, upload the images to r2 and get the r2 URLs
      const uploadPromises = matches.map(async (match) => {
        const key = formatR2KeyFromPath(match, trip.slug);
        // Match is the path, search the state
        const matchedImage = state.images.find((image) => {
          return image.path === match;
        });
        const buffer = new Uint8Array(
          await new File(matchedImage?.uri ?? "").arrayBuffer(),
        );
        return uploadToR2({
          accessKeyId,
          secretAccessKey,
          accountId: R2_ACCOUNT_ID,
          bucket: R2_BUCKET,
          key,
          body: buffer,
          contentType: contentTypeFor(key),
          publicUrlBase: R2_PUBLIC_URL_BASE,
        });
      });

      const r2PublicUrls = await Promise.all(uploadPromises).then(
        (uploadResults) => {
          return uploadResults.map((upload) => {
            return upload.publicUrl;
          });
        },
      );

      matches.forEach((path, index) => {
        dispatchSaveR2UploadURL(path, r2PublicUrls[index]);

        editedMarkdown = editedMarkdown.replace(
          `/${path}`,
          r2PublicUrls[index],
        );
      });
    }

    // Fifth, encode and save the markdown to the DB
    let encodedMarkdown = "";
    try {
      encodedMarkdown = btoa(editedMarkdown);
    } catch (err) {
      Alert.alert("Error encoding markdown", JSON.stringify(err));
      dispatch({ type: "set_is_post_creating", value: false });
      return {
        ...returnShape,
        error: "Error encoding markdown",
      };
    }

    try {
      // Does Entry exist, are we creating anew or updating?
      const existingEntry = await getEntryByTripAndSlug(trip.id, entrySlug);
      const params: CreateEntryInput = {
        trip_id: trip.id,
        slug: entrySlug,
        title: headerKeys.title,
        date: headerKeys.date,
        tags: headerKeys.tags,
        difficulty: state.entry.difficulty,
        rating: state.entry.rating,
        draft: state.entry.draft,
        body_markdown: encodedMarkdown,
        writer_source: "app",
      };

      let entry_id: number;
      if (existingEntry) {
        await updateEntry(existingEntry.id, params);
        entry_id = existingEntry.id;
      } else {
        const entryResult = await createEntry(params);
        entry_id = entryResult.id;
      }

      dispatch({ type: "set_last_save_date", value: new Date().toISOString() });

      const createImagesPromises = state.images.map((image, index) => {
        return addPhoto({
          entry_id,
          local_uri: image.uri,
          remote_url: image.remote_url,
          position: index,
        });
      });

      const createPlacesPromises = state.places.map((place, index) => {
        const url = place.website
          ? place.website
          : place.googleMapsUrl
            ? place.googleMapsUrl
            : "";

        return addPlace({
          entry_id,
          name: place.name,
          url,
          position: index,
        });
      });

      await Promise.all([...createImagesPromises, ...createPlacesPromises]);
    } catch (err) {
      Alert.alert("Error saving to DB", JSON.stringify(err));
      dispatch({ type: "set_is_post_creating", value: false });
      return {
        ...returnShape,
        error: "Error saving to DB",
      };
    }

    dispatch({ type: "set_is_post_creating", value: false });

    return {
      ...returnShape,
      editedMarkdown,
    };
  };

  const submitPost = async () => {
    if (!state.trip) {
      Alert.alert("Trip is null", "Cannot submit without an associated trip.");
      return;
    }

    const trip = state.trip;

    // Error on missing GH creds
    const pat = await getCredential("github_pat");
    if (!pat) {
      Alert.alert("Empty PAT", "Configure PAT token in settings.");
      return;
    }

    const { editedMarkdown, entrySlug, error } = await savePost();
    if (error) {
      return;
    }

    // Finally, make the commit on github
    try {
      const timestamp = Date.now();
      // TODO: be able to push new commits on an existing branch
      const newBranch = `app-${trip.slug}-${entrySlug}-${timestamp}`;

      const files: GitHubFile[] = [
        {
          path: `${TRIPS_LIST_PATH}/${trip.slug}/${entrySlug}.md`,
          content: editedMarkdown,
          encoding: "utf-8",
        },
      ];
      const commitResult = await createCommitWithFiles({
        pat,
        owner: BLOG_OWNER,
        repo: BLOG_REPO,
        baseBranch: BLOG_BASE_BRANCH,
        newBranch,
        commitMessage: `New post for ${state.entry.title} from the app`,
        files,
      });

      dispatch({
        type: "set_branch",
        value: { url: commitResult.branchUrl, name: newBranch },
      });
    } catch (err) {
      Alert.alert("Error making branch", JSON.stringify(err));
      dispatch({ type: "set_is_post_creating", value: false });
      return;
    }

    dispatch({ type: "set_is_post_creating", value: false });
  };

  return (
    <EntryDraftContext
      value={{ state, dispatch, pickImageFromGallery, savePost, submitPost }}
    >
      {children}
    </EntryDraftContext>
  );
}

// The hook is how screens inside the provider read that state
export function useEntryDraft(): EntryDraftContextT {
  const context = useContext(EntryDraftContext);
  if (!context) {
    throw new Error("useEntryDraft must be used inside <EntryDraftProvider>");
  }
  return context;
}
