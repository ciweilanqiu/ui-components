/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// An event of the layer's window has that window's class, so the page's instanceof misses it.
export class DomEvent {
  public static isKeyboard(event: Event): event is KeyboardEvent {
    return "key" in event;
  }

  public static isMouse(event: Event): event is MouseEvent {
    return "button" in event;
  }

  public static isPointer(event: Event): event is PointerEvent {
    return "pointerType" in event;
  }

  public static isInput(event: Event): event is InputEvent {
    return "inputType" in event;
  }
}
