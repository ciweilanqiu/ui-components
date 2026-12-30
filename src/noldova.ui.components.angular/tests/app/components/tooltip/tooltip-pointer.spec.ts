/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TooltipPointer } from "../../../../src/app/components/tooltip/tooltip-pointer";
import { PlacedBoxes } from "../../../../src/app/models/placed-boxes";

describe("TooltipPointer", () => {
  it("follows no pointer while its tooltip has no place, follows it once it has one, and nothing after it stopped", () => {
    const host = document.body.appendChild(document.createElement("button"));
    const pane = document.body.appendChild(document.createElement("div"));
    const told: string[] = [];
    const owner: { placedBoxes: PlacedBoxes | null; keep(): void; lose(): void; pass(): void; release(): void; press(): void } = {
      placedBoxes: null,
      keep: () => told.push("keep"),
      lose: () => told.push("lose"),
      pass: () => told.push("pass"),
      release: () => told.push("release"),
      press: () => told.push("press")
    };
    const pointer = new TooltipPointer(document, host, pane, owner);
    const pressAsWell = (): void => {
      for (const type of ["pointermove", "pointerdown"])
        document.body.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 15, clientY: 45 }));
    };
    try {
      pressAsWell();
      const unplaced = [...told, pointer.isOnTooltip];
      owner.placedBoxes = new PlacedBoxes(new DOMRect(0, 0, 30, 30), new DOMRect(0, 38, 30, 20));
      pressAsWell();
      const placed = [...told, pointer.isOnTooltip];
      pointer.stop();
      pressAsWell();

      expect([unplaced, placed, told]).toEqual([[false], ["keep", "press", true], ["keep", "press"]]);
    } finally {
      pointer.stop();
      host.remove();
      pane.remove();
    }
  });
});
