import type { MenuAction } from "@react-native-menu/menu";
import { msg, useGT, useMessages } from "gt-react-native";
import { Pressable } from "react-native";

import { useAndroidControlSizing } from "../../components/ui/useAndroidControlSizing";
import { SymbolView } from "../../components/ui/AppSymbol";
import { Menu } from "../../components/ui/Menu";
import type { ComposerCameraCaptureMode } from "../../lib/composerImages";

const ATTACHMENT_MENU_ACTIONS = [
  { id: "photos", title: msg("Photo Library"), image: "photo", requirement: "none" },
  { id: "camera-photo", title: msg("Take Photo"), image: "camera", requirement: "none" },
  { id: "camera-video", title: msg("Record Video"), image: "video", requirement: "video" },
  { id: "files", title: msg("Choose Files"), image: "folder", requirement: "files" },
] as const;

export function ComposerAttachmentButton(props: {
  readonly disabled?: boolean;
  readonly size?: "regular" | "large";
  readonly supportsFiles: boolean;
  readonly supportsVideo?: boolean;
  readonly onPickMedia: () => Promise<void>;
  readonly onCaptureCamera: (mode: ComposerCameraCaptureMode) => Promise<void>;
  readonly onPickFiles: () => Promise<void>;
}) {
  const gt = useGT();
  const m = useMessages();
  const { scale } = useAndroidControlSizing();
  const supportsVideo = props.supportsVideo ?? props.supportsFiles;
  const button = (
    <Pressable
      accessibilityLabel={gt`Add attachment`}
      accessibilityRole="button"
      accessibilityState={{ disabled: props.disabled }}
      className="size-[44px] shrink-0 items-center justify-center rounded-full active:opacity-70 disabled:opacity-50"
      disabled={props.disabled}
    >
      <SymbolView
        name="plus"
        size={Math.round((props.size === "large" ? 26 : 20) * scale)}
        weight="regular"
        tintColorClassName="accent-icon"
        type="monochrome"
      />
    </Pressable>
  );

  if (props.disabled) {
    return button;
  }

  const actions: MenuAction[] = ATTACHMENT_MENU_ACTIONS.filter(
    (action) =>
      action.requirement === "none" ||
      (action.requirement === "files" && props.supportsFiles) ||
      (action.requirement === "video" && supportsVideo),
  ).map(({ id, title, image }) => ({ id, title: m(title), image }));

  return (
    <Menu
      accessible
      accessibilityLabel={gt`Add attachment`}
      accessibilityRole="button"
      actions={actions}
      onPressAction={({ nativeEvent }) => {
        if (nativeEvent.event === "photos") {
          void props.onPickMedia();
        } else if (nativeEvent.event === "camera-photo") {
          void props.onCaptureCamera("photo");
        } else if (nativeEvent.event === "camera-video") {
          void props.onCaptureCamera("video");
        } else if (nativeEvent.event === "files") {
          void props.onPickFiles();
        }
      }}
    >
      {button}
    </Menu>
  );
}
