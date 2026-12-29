/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";
import { type Injector, untracked } from "@angular/core";

import type { OverlayLayerUse } from "../enums/overlay-layer-use.js";
import { DomResources } from "../../dom-resources.js";
import type { LayeredPane } from "./layered-pane.js";
import type { OverlayLayers } from "./overlay-layers.js";

// An open dialog that the app's layer may show. With its ground it takes the whole window, so any covered part of the window is under it.
export class LayeredDialog {
  private readonly pane: LayeredPane;
  private readonly place: () => void = () => untracked(() => this.pane.place(new DOMRectReadOnly(0, 0, window.innerWidth, window.innerHeight), null));
  private readonly stopAreas: () => void;

  public constructor(layers: OverlayLayers, overlay: OverlayRef, layerUse: OverlayLayerUse, origin: Element | null, injector: Injector) {
    this.pane = layers.paneOf(overlay, layerUse, () => undefined);
    this.pane.open(origin);
    this.place();
    window.addEventListener(DomResources.resizeEvent, this.place);
    this.stopAreas = layers.followAreas(injector, this.place);
  }

  // The layer's document while the layer shows the dialog.
  public get layer(): Document | null {
    return this.pane.root?.ownerDocument ?? null;
  }

  public close(): void {
    window.removeEventListener(DomResources.resizeEvent, this.place);
    this.stopAreas();
    this.pane.close();
  }
}
