import { Platform } from "react-native";
import { renderHook, act } from "@testing-library/react-native";
import * as ScreenOrientation from "expo-screen-orientation";
import { useFlippedLayout, FLIP_DEBOUNCE_MS, FLIP_POLL_MS } from "@/hooks/useFlippedLayout";

const LEFT = 3;
const RIGHT = 4;
const PORTRAIT_UP = 1;

let mockCurrent = LEFT;
let mockListener: ((e: { orientationInfo: { orientation: number } }) => void) | undefined;
const mockRemove = jest.fn();

jest.mock("expo-screen-orientation", () => ({
  Orientation: { UNKNOWN: 0, PORTRAIT_UP: 1, PORTRAIT_DOWN: 2, LANDSCAPE_LEFT: 3, LANDSCAPE_RIGHT: 4 },
  getOrientationAsync: jest.fn(() => Promise.resolve(mockCurrent)),
  addOrientationChangeListener: jest.fn((cb) => {
    mockListener = cb;
    return { remove: mockRemove };
  }),
}));

/** Lets the getOrientationAsync promises resolve, then advances the clock. */
async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
    await Promise.resolve();
  });
}

const emit = (orientation: number) =>
  act(() => mockListener?.({ orientationInfo: { orientation } }));

describe("useFlippedLayout", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockCurrent = LEFT;
    mockListener = undefined;
  });

  afterEach(() => {
    Object.defineProperty(Platform, "OS", { value: originalOS, configurable: true });
    jest.useRealTimers();
  });

  it("is never flipped in portrait and doesn't watch the orientation", async () => {
    mockCurrent = RIGHT;
    const { result } = renderHook(() => useFlippedLayout(false));
    await advance(1000);
    expect(result.current).toBe(false);
    expect(ScreenOrientation.addOrientationChangeListener).not.toHaveBeenCalled();
  });

  it("takes the first landscape orientation as the reference (not flipped)", async () => {
    mockCurrent = RIGHT;
    const { result } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    expect(result.current).toBe(false);
  });

  it("flips after the debounce when the phone is turned 180°", async () => {
    const { result } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    emit(RIGHT);
    await advance(FLIP_DEBOUNCE_MS - 1);
    expect(result.current).toBe(false);
    await advance(1);
    expect(result.current).toBe(true);

    emit(LEFT);
    await advance(FLIP_DEBOUNCE_MS);
    expect(result.current).toBe(false);
  });

  it("ignores quick back-and-forth changes (phone lying flat)", async () => {
    const { result } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    emit(RIGHT);
    await advance(100);
    emit(LEFT);
    await advance(100);
    emit(RIGHT);
    await advance(100);
    emit(LEFT);
    await advance(FLIP_DEBOUNCE_MS * 2);
    expect(result.current).toBe(false);
  });

  it("ignores portrait readings", async () => {
    const { result } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    emit(PORTRAIT_UP);
    await advance(FLIP_DEBOUNCE_MS);
    expect(result.current).toBe(false);
  });

  it("Android: detects the 180° turn by polling (no event is emitted)", async () => {
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
    const { result } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    mockCurrent = RIGHT;
    await advance(FLIP_POLL_MS);
    await advance(FLIP_DEBOUNCE_MS);
    expect(result.current).toBe(true);
  });

  it("stops watching on unmount", async () => {
    Object.defineProperty(Platform, "OS", { value: "android", configurable: true });
    const { unmount } = renderHook(() => useFlippedLayout(true));
    await advance(0);
    unmount();
    expect(mockRemove).toHaveBeenCalled();
    const calls = (ScreenOrientation.getOrientationAsync as jest.Mock).mock.calls.length;
    await advance(FLIP_POLL_MS * 4);
    expect((ScreenOrientation.getOrientationAsync as jest.Mock).mock.calls.length).toBe(calls);
  });
});
