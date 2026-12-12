import React from "react";
import { Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import TeamColorPicker from "@/components/TeamColorPicker";
import TeamPanel from "@/components/TeamPanel";
import { resetTeamColorsCache, teamColorsStorageKey, useTeamColors } from "@/hooks/useTeamColors";
import { TEAM_COLOR_KEYS, TEAM_COLORS, teamPanelStyle } from "@/theme/teamColors";
import { THEMES } from "@/theme";

function Colors({ sport }: { sport: string }) {
  const { colors } = useTeamColors(sport);
  return <Text testID="colors">{`${colors.A}/${colors.B}`}</Text>;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  resetTeamColorsCache();
});

describe("team colours", () => {
  it("offers at least the 10 required colours", () => {
    expect(TEAM_COLOR_KEYS).toEqual(
      expect.arrayContaining(["red", "blue", "green", "yellow", "white", "black", "orange", "purple", "pink", "cyan"]),
    );
  });

  it("defaults to blue / red", async () => {
    const { getByTestId } = render(<Colors sport="football" />);
    await waitFor(() => expect(getByTestId("colors")).toHaveTextContent("blue/red"));
  });

  it("a tap on a circle colours the team on the screen and saves it per sport", async () => {
    const { getByLabelText, getByTestId } = render(
      <>
        <Colors sport="football" />
        <TeamColorPicker sport="football" teamA="Lyon" teamB="Paris" />
      </>,
    );
    await act(async () => {});
    fireEvent.press(getByLabelText("Lyon : Vert"));
    fireEvent.press(getByLabelText("Paris : Jaune"));
    expect(getByTestId("colors")).toHaveTextContent("green/yellow");
    expect(getByLabelText("Lyon : Vert").props.accessibilityState).toEqual({ checked: true });

    await waitFor(async () =>
      expect(JSON.parse((await AsyncStorage.getItem(teamColorsStorageKey("football")))!)).toEqual({ A: "green", B: "yellow" }),
    );
    // other sports keep their own colours
    expect(await AsyncStorage.getItem(teamColorsStorageKey("rugby"))).toBeNull();
  });

  it("restores the saved colours, ignoring unknown values", async () => {
    await AsyncStorage.setItem(teamColorsStorageKey("hockey"), JSON.stringify({ A: "purple", B: "gold" }));
    const { getByTestId } = render(<Colors sport="hockey" />);
    await waitFor(() => expect(getByTestId("colors")).toHaveTextContent("purple/red"));
  });

  it("colours the team panel (tint + border)", () => {
    const { getByTestId } = render(
      <TeamPanel side="A" isLandscape={false} title={<Text>A</Text>} score={<Text>0</Text>} color="green" />,
    );
    expect(getByTestId("team-panel-A")).toHaveStyle({ borderColor: TEAM_COLORS.green, borderWidth: 3 });
  });

  it("stays readable in every theme", () => {
    // outdoor: no tint, the white background stays, thicker border
    expect(teamPanelStyle("red", THEMES.outdoor)).toMatchObject({ backgroundColor: "transparent", borderWidth: 6 });
    // a colour that would vanish gets a contrasting outline
    expect(teamPanelStyle("white", THEMES.light).borderColor).toBe("#000");
    expect(teamPanelStyle("black", THEMES.dark).borderColor).not.toBe(TEAM_COLORS.black);
    // otherwise a light tint of the colour
    expect(teamPanelStyle("blue", THEMES.dark).backgroundColor).toBe(`${TEAM_COLORS.blue}40`);
  });
});
