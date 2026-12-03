import type { MenuAction } from "@react-native-menu/menu";
import type { ReactNode } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vite-plus/test";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const menuCapture = vi.hoisted(() => ({
  actions: [] as readonly MenuAction[],
  onPressAction: undefined as ((event: { nativeEvent: { event: string } }) => void) | undefined,
  rendered: false,
}));

vi.mock("react-native", () => ({
  Pressable: ({ children }: { children?: ReactNode }) => <button type="button">{children}</button>,
}));
vi.mock("../../components/ui/useAndroidControlSizing", () => ({
  useAndroidControlSizing: () => ({ scale: 1 }),
}));
vi.mock("../../components/ui/AppSymbol", () => ({ SymbolView: () => null }));
vi.mock("../../components/ui/Menu", () => ({
  Menu: (props: {
    readonly actions: readonly MenuAction[];
    readonly onPressAction?: (event: { nativeEvent: { event: string } }) => void;
    readonly children?: ReactNode;
  }) => {
    menuCapture.rendered = true;
    menuCapture.actions = props.actions;
    menuCapture.onPressAction = props.onPressAction;
    return <div>{props.children}</div>;
  },
}));

import { ComposerAttachmentButton } from "./ComposerAttachmentButton";

function renderButton(
  props: Omit<
    Parameters<typeof ComposerAttachmentButton>[0],
    "onPickMedia" | "onCaptureCamera" | "onPickFiles"
  >,
) {
  menuCapture.rendered = false;
  menuCapture.actions = [];
  menuCapture.onPressAction = undefined;

  const handlers = {
    onPickMedia: vi.fn(async () => {}),
    onCaptureCamera: vi.fn(async () => {}),
    onPickFiles: vi.fn(async () => {}),
  };

  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => {
    root.render(<ComposerAttachmentButton {...props} {...handlers} />);
  });

  return {
    handlers,
    unmount: () => {
      act(() => {
        root.unmount();
      });
    },
  };
}

describe("ComposerAttachmentButton", () => {
  it("offers Photo Library, Take Photo, Record Video, and Choose Files when files and video are supported", () => {
    const view = renderButton({ supportsFiles: true, supportsVideo: true });
    try {
      expect(menuCapture.rendered).toBe(true);
      expect(menuCapture.actions).toEqual([
        { id: "photos", title: "Photo Library", image: "photo" },
        { id: "camera-photo", title: "Take Photo", image: "camera" },
        { id: "camera-video", title: "Record Video", image: "video" },
        { id: "files", title: "Choose Files", image: "folder" },
      ]);

      menuCapture.onPressAction?.({ nativeEvent: { event: "photos" } });
      menuCapture.onPressAction?.({ nativeEvent: { event: "camera-photo" } });
      menuCapture.onPressAction?.({ nativeEvent: { event: "camera-video" } });
      menuCapture.onPressAction?.({ nativeEvent: { event: "files" } });

      expect(view.handlers.onPickMedia).toHaveBeenCalledTimes(1);
      expect(view.handlers.onCaptureCamera.mock.calls).toEqual([["photo"], ["video"]]);
      expect(view.handlers.onPickFiles).toHaveBeenCalledTimes(1);
    } finally {
      view.unmount();
    }
  });

  it("keeps the menu open with Photo Library and Take Photo when file and video attachments are unavailable", () => {
    const view = renderButton({ supportsFiles: false, supportsVideo: false });
    try {
      expect(menuCapture.rendered).toBe(true);
      expect(menuCapture.actions).toEqual([
        { id: "photos", title: "Photo Library", image: "photo" },
        { id: "camera-photo", title: "Take Photo", image: "camera" },
      ]);
    } finally {
      view.unmount();
    }
  });

  it("hides the menu when disabled", () => {
    const view = renderButton({ disabled: true, supportsFiles: true, supportsVideo: true });
    try {
      expect(menuCapture.rendered).toBe(false);
    } finally {
      view.unmount();
    }
  });
});
