import React from "react";
import { render } from "@testing-library/react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import ScoreScreen from "@/components/ScoreScreen";
import { SAFE_MARGIN } from "@/hooks/useSafePadding";
import { computeScoreLayout, useScoreLayout } from "@/hooks/useScoreLayout";
import { renderHook } from "@testing-library/react-native";

const notch = { top: 0, right: 0, bottom: 24, left: 48 }; // landscape, camera on the left

describe("safe areas", () => {
  it("score screens keep 16 dp beyond the safe area on every side", () => {
    expect(SAFE_MARGIN).toBeGreaterThanOrEqual(16);
    const { getByTestId } = render(
      <SafeAreaInsetsContext.Provider value={notch}>
        <ScoreScreen>{null}</ScoreScreen>
      </SafeAreaInsetsContext.Provider>,
    );
    expect(getByTestId("score-screen")).toHaveStyle({
      paddingTop: SAFE_MARGIN,
      paddingRight: SAFE_MARGIN,
      paddingBottom: 24 + SAFE_MARGIN,
      paddingLeft: 48 + SAFE_MARGIN,
    });
  });

  it("score fonts are sized for the area left inside that padding", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SafeAreaInsetsContext.Provider value={notch}>{children}</SafeAreaInsetsContext.Provider>
    );
    const { result } = renderHook(() => useScoreLayout(), { wrapper });
    const expected = computeScoreLayout(
      result.current.width,
      result.current.height,
    );
    expect(result.current.scoreFont).toBe(expected.scoreFont);
    // smaller than the whole window
    const { Dimensions } = require("react-native");
    const win = Dimensions.get("window");
    expect(result.current.width).toBe(win.width - 48 - 2 * SAFE_MARGIN);
    expect(result.current.height).toBe(win.height - 24 - 2 * SAFE_MARGIN);
  });
});
