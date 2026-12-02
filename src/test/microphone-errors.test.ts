import { describe, expect, it } from "vitest";
import { microphoneError } from "@/lib/microphone-errors";

describe("microphone recovery", () => {
  it("keeps listening after silence", () => {
    expect(microphoneError("no-speech")).toBeNull();
  });
  it("does not treat a deliberate response-time abort as a failure", () => {
    expect(microphoneError("aborted")).toBeNull();
  });
  it.each(["network", "not-allowed", "service-not-allowed", "audio-capture", "language-not-supported", "unknown"])(
    "stops silent automatic retries for %s so another user tap is required",
    (error) => { expect(microphoneError(error)).not.toBeNull(); },
  );
});