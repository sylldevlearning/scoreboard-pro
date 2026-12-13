import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { render, fireEvent, act, waitFor } from "@testing-library/react-native";
import SportTutorial from "@/components/SportTutorial";
import InfoTip from "@/components/InfoTip";
import { tutorialSeenKey } from "@/hooks/useSportTutorial";
import { SPORT_TUTORIALS } from "@/utils/sportTutorials";
import { translations } from "@/i18n";
import FootballScore from "@/app/football/score";
import HockeyScore from "@/app/hockey/score";
import TennisScore from "@/app/tennis/score";
import VolleyballScore from "@/app/volleyball/score";
import CricketScore from "@/app/cricket/score";
import BaseballScore from "@/app/baseball/score";

jest.mock("expo-keep-awake", () => ({ useKeepAwake: jest.fn() }));

const SPORTS = Object.keys(SPORT_TUTORIALS) as (keyof typeof SPORT_TUTORIALS)[];
const CLOCK_SPORTS = ["football", "rugby", "basketball", "hockey"];

describe("tutorial content", () => {
  it("each sport explains scoring, zoom and rotation; the clock only for the 4 clock sports", () => {
    for (const sport of SPORTS) {
      const steps = SPORT_TUTORIALS[sport];
      expect(steps[0]).toBe(`score_${sport}`);
      expect(steps).toEqual(expect.arrayContaining(["zoom", "rotate"]));
      const hasClock = steps.some((s) => s.startsWith("clock"));
      expect(hasClock).toBe(CLOCK_SPORTS.includes(sport));
      // added time everywhere there is a clock, except rugby
      const hasStoppage = steps.some((s) => s.startsWith("stoppage"));
      expect(hasStoppage).toBe(CLOCK_SPORTS.includes(sport) && sport !== "rugby");
      expect(steps.length).toBeGreaterThan(3); // a sport-specific step too
    }
  });

  it("every step is translated in the 11 languages", () => {
    const ids = new Set(SPORTS.flatMap((s) => SPORT_TUTORIALS[s]));
    for (const [lang, dict] of Object.entries(translations)) {
      const steps = (dict as any).tutorial.steps;
      for (const id of ids) {
        expect([lang, id, typeof steps[id]?.title, typeof steps[id]?.text]).toEqual([lang, id, "string", "string"]);
      }
    }
  });
});

describe("<SportTutorial>", () => {
  it("goes through the steps with Next / Back, and the last one closes it", () => {
    const onClose = jest.fn();
    const { getByTestId, getByText, queryByTestId } = render(<SportTutorial sport="tennis" visible onClose={onClose} />);
    expect(getByText("Tennis : mode d'emploi")).toBeTruthy();
    expect(getByTestId("sport-tutorial-title")).toHaveTextContent("Compter les points");
    expect(queryByTestId("sport-tutorial-back")).toBeNull();

    fireEvent.press(getByTestId("sport-tutorial-next"));
    expect(getByTestId("sport-tutorial-title")).toHaveTextContent("Jeux et sets");
    fireEvent.press(getByTestId("sport-tutorial-back"));
    expect(getByTestId("sport-tutorial-title")).toHaveTextContent("Compter les points");

    for (let i = 1; i < SPORT_TUTORIALS.tennis.length; i++) fireEvent.press(getByTestId("sport-tutorial-next"));
    expect(getByTestId("sport-tutorial-title")).toHaveTextContent("Rotation et menu");
    expect(getByText("C'est parti !")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.press(getByTestId("sport-tutorial-next"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("« Passer » closes it at once", () => {
    const onClose = jest.fn();
    const { getByTestId } = render(<SportTutorial sport="hockey" visible onClose={onClose} />);
    fireEvent.press(getByTestId("sport-tutorial-skip"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("tutorial on the score screens", () => {
  beforeEach(() => AsyncStorage.clear());

  it("shows the first time a sport is opened, then never again (flag per sport)", async () => {
    const first = render(<FootballScore />);
    await act(async () => {});
    expect(first.getByTestId("sport-tutorial")).toBeTruthy();
    expect(first.getByTestId("sport-tutorial-title")).toHaveTextContent("Marquer un but");
    fireEvent.press(first.getByTestId("sport-tutorial-skip"));
    expect(first.queryByTestId("sport-tutorial")).toBeNull();
    await waitFor(async () => expect(await AsyncStorage.getItem(tutorialSeenKey("football"))).toBe("1"));
    first.unmount();

    const again = render(<FootballScore />);
    await act(async () => {});
    expect(again.queryByTestId("sport-tutorial")).toBeNull();
    again.unmount();

    // another sport still gets its own
    const hockey = render(<HockeyScore />);
    await act(async () => {});
    expect(hockey.getByTestId("sport-tutorial-title")).toHaveTextContent("Marquer un but");
    expect(hockey.getByText("Hockey : mode d'emploi")).toBeTruthy();
  });

  it("can be seen again from the ☰ menu", async () => {
    await AsyncStorage.setItem(tutorialSeenKey("volleyball"), "1");
    const screen = render(<VolleyballScore />);
    await act(async () => {});
    expect(screen.queryByTestId("sport-tutorial")).toBeNull();
    fireEvent.press(screen.getByLabelText("Paramètres"));
    fireEvent.press(screen.getByTestId("replay-sport-tutorial"));
    expect(screen.getByTestId("sport-tutorial-title")).toHaveTextContent("Marquer un point");
  });
});

describe("info tooltips", () => {
  it("a tap on ⓘ shows the explanation, a tap anywhere hides it", () => {
    const { getByTestId, queryByText } = render(<InfoTip text="Explication courte" testID="tip" />);
    expect(queryByText("Explication courte")).toBeNull();
    fireEvent.press(getByTestId("tip"));
    expect(getByTestId("tip-bubble")).toHaveTextContent("Explication courte");
    fireEvent.press(getByTestId("tip-backdrop"));
    expect(queryByText("Explication courte")).toBeNull();
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
    for (const s of SPORTS) await AsyncStorage.setItem(tutorialSeenKey(s), "1");
  });

  it("clock sports: next to the pause button and the added time", async () => {
    const screen = render(<FootballScore />);
    await act(async () => {});
    fireEvent.press(screen.getByTestId("info-clock"));
    expect(screen.getByTestId("info-clock-bubble")).toHaveTextContent(/de 0:00 à 45:00, puis de 45:00 à 90:00/);
    fireEvent.press(screen.getByTestId("info-clock-backdrop"));
    fireEvent.press(screen.getByTestId("info-stoppage"));
    expect(screen.getByTestId("info-stoppage-bubble")).toHaveTextContent(/il décompte tout seul/);
  });

  it("rugby: no added time, so no ⏱+ nor its ⓘ", async () => {
    const RugbyScore = require("@/app/rugby/score").default;
    const screen = render(<RugbyScore />);
    await act(async () => {});
    expect(screen.queryByTestId("stoppage-toggle")).toBeNull();
    expect(screen.queryByTestId("info-stoppage")).toBeNull();
    fireEvent.press(screen.getByTestId("info-clock"));
    expect(screen.getByTestId("info-clock-bubble")).toHaveTextContent(/arrête le chrono pendant les arrêts de jeu/);
  });

  it.each([
    ["hockey", HockeyScore, "info-period", /Période ▶/],
    ["volleyball", VolleyballScore, "info-sets", /Sets gagnés/],
    ["tennis", TennisScore, "info-games", /Jeux gagnés/],
    ["cricket", CricketScore, "info-innings", /Fin de manche/],
    ["baseball", BaseballScore, "info-innings", /Une colonne par manche/],
  ] as const)("%s: next to the period / set / inning control", async (_s, Screen, id, text) => {
    const screen = render(<Screen />);
    await act(async () => {});
    fireEvent.press(screen.getAllByTestId(id)[0]);
    expect(screen.getAllByTestId(`${id}-bubble`)[0]).toHaveTextContent(text);
  });
});
