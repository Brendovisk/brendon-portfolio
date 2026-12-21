import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { media } from "@/test/media";
import { FINE_POINTER, MOTION_OK } from "./media";
import { useMediaQuery } from "./use-media-query";

describe("useMediaQuery", () => {
  it("reflects the current match", () => {
    expect(renderHook(() => useMediaQuery(MOTION_OK)).result.current).toBe(true);

    media.reducedMotion = true;
    expect(renderHook(() => useMediaQuery(MOTION_OK)).result.current).toBe(false);
  });

  it("unsubscribes from the media query list on unmount", () => {
    vi.mocked(window.matchMedia).mockClear();
    const { unmount } = renderHook(() => useMediaQuery(FINE_POINTER));
    unmount();

    const lists = vi.mocked(window.matchMedia).mock.results.map((r) => r.value as MediaQueryList);
    const subscribed = lists.find((list) => vi.mocked(list.addEventListener).mock.calls.length > 0);
    expect(subscribed?.removeEventListener).toHaveBeenCalledWith(
      "change",
      vi.mocked(subscribed!.addEventListener).mock.calls[0][1],
    );
  });
});
