/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { DomEvent } from "../../../src/app/models/dom-event";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";

describe("DomEvent", () => {
  it("knows the kind of an event of any window", () => {
    const layer = new FrameOverlayLayerFixture().document.defaultView as Window & typeof globalThis;
    const events = [window, layer].flatMap(t => [new t.Event("scroll"), new t.KeyboardEvent("keydown"), new t.MouseEvent("mousedown"), new t.PointerEvent("click"), new t.InputEvent("input")]);
    const kinds = events.map(t => [DomEvent.isKeyboard(t), DomEvent.isMouse(t), DomEvent.isPointer(t), DomEvent.isInput(t)]);

    const expected = [[false, false, false, false], [true, false, false, false], [false, true, false, false], [false, true, true, false], [false, false, false, true]];
    expect(kinds).toEqual([...expected, ...expected]);
  });
});
