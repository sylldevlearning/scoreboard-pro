import { Alert, BackHandler } from "react-native";
import { renderHook } from "@testing-library/react-native";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";

const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

type AlertButton = { text: string; onPress?: () => void };

describe("useConfirmLeave", () => {
  let onBack: (() => boolean) | undefined;
  const remove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
    onBack = undefined;
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
      onBack = handler as () => boolean;
      return { remove };
    });
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  const pressedButton = (text: string) => {
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as AlertButton[];
    return buttons.find((b) => b.text === text)!;
  };

  it("lets the default back behaviour run when no match is in progress", () => {
    renderHook(() => useConfirmLeave(false));
    expect(onBack?.()).toBe(false);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("asks for confirmation when a match is in progress", () => {
    renderHook(() => useConfirmLeave(true));
    expect(onBack?.()).toBe(true);
    expect(Alert.alert).toHaveBeenCalledWith(
      "Quitter le match ?",
      "Le match est en cours. Voulez-vous vraiment quitter ?",
      expect.any(Array),
      { cancelable: true },
    );
  });

  it("Annuler stays on the screen", () => {
    renderHook(() => useConfirmLeave(true));
    onBack?.();
    pressedButton("Annuler").onPress?.();
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("Quitter goes back to the home screen", () => {
    renderHook(() => useConfirmLeave(true));
    onBack?.();
    pressedButton("Quitter").onPress?.();
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it("Quitter replaces with the home screen when there is no history", () => {
    mockRouter.canGoBack.mockReturnValue(false);
    renderHook(() => useConfirmLeave(true));
    onBack?.();
    pressedButton("Quitter").onPress?.();
    expect(mockRouter.replace).toHaveBeenCalledWith("/");
  });

  it("uses the latest in-progress value without re-registering", () => {
    const { rerender } = renderHook(({ inProgress }: { inProgress: boolean }) => useConfirmLeave(inProgress), {
      initialProps: { inProgress: false },
    });
    rerender({ inProgress: true });
    expect(BackHandler.addEventListener).toHaveBeenCalledTimes(1);
    expect(onBack?.()).toBe(true);
  });

  it("removes the listener on unmount", () => {
    const { unmount } = renderHook(() => useConfirmLeave(true));
    unmount();
    expect(remove).toHaveBeenCalled();
  });
});
