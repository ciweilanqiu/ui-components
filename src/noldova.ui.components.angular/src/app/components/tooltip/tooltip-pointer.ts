/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { PlacedBoxes } from "../../models/placed-boxes.js";
import { PointerGraceArea } from "../../models/pointer-grace-area.js";
import type { ITooltipPointerOwner } from "../../interfaces/i-tooltip-pointer-owner.js";
import { DomResources } from "../../../dom-resources.js";
import { TooltipDirectiveResources } from "./tooltip-directive.resources.js";

// Follows the pointer by its place while a tooltip shows. The tooltip takes no press, click or wheel turn, which go to what lies under it (#1070),
// so its own events can't tell that the pointer is on it. Only where it lies over a web page inside the page, which keeps the pointer's moves to
// itself, does a cover on that part take the pointer, as it would be lost there.
export class TooltipPointer {
  private readonly document: Document;
  private readonly host: HTMLElement;
  private readonly pane: HTMLElement;
  private readonly owner: ITooltipPointerOwner;
  private isInside: boolean = false;
  private covers: readonly HTMLElement[] = [];
  private covered: PlacedBoxes | null = null;
  private area: PointerGraceArea | null = null;
  private readonly move: (event: PointerEvent) => void = event => this.follow(event);
  private readonly out: (event: PointerEvent) => void = event => {
    if (Object.isNull(event.relatedTarget) && (this.isInside || !Object.isNull(this.area)))
      this.lose();
  };
  private readonly down: (event: PointerEvent) => void = event => {
    const boxes = this.owner.placedBoxes;
    if (!Object.isNull(boxes) && TooltipPointer.isIn(boxes.pane, event) && !TooltipPointer.isPartOf(this.pane, event.target))
      this.owner.press();
  };

  public constructor(document: Document, host: HTMLElement, pane: HTMLElement, owner: ITooltipPointerOwner) {
    this.document = document;
    this.host = host;
    this.pane = pane;
    this.owner = owner;
    this.cover(owner.placedBoxes);
    this.document.addEventListener(DomResources.pointerOverEvent, this.move, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointermoveEvent, this.move, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointerOutEvent, this.out, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointerDownEvent, this.down, { capture: true, passive: true });
  }

  public get isOnTooltip(): boolean {
    return this.isInside;
  }

  public leaveHost(event: PointerEvent, boxes: PlacedBoxes): void {
    if (TooltipPointer.isIn(boxes.pane, event))
      this.enter();
    else
      this.cross(event, boxes.origin, boxes.pane);
  }

  public stop(): void {
    this.uncover();
    this.document.removeEventListener(DomResources.pointerOverEvent, this.move, { capture: true });
    this.document.removeEventListener(DomResources.pointermoveEvent, this.move, { capture: true });
    this.document.removeEventListener(DomResources.pointerOutEvent, this.out, { capture: true });
    this.document.removeEventListener(DomResources.pointerDownEvent, this.down, { capture: true });
  }

  private follow(event: PointerEvent): void {
    const boxes = this.owner.placedBoxes;
    if (Object.isNull(boxes))
      return;
    if (boxes !== this.covered)
      this.cover(boxes);
    if (TooltipPointer.isPartOf(this.pane, event.target) && this.isOverControl(event))
      this.uncover();
    const isOnPage = event.target instanceof Element && event.target.matches(TooltipDirectiveResources.embeddedPageSelector);
    if (TooltipPointer.isPartOf(this.host, event.target)) {
      if (this.isInside || !Object.isNull(this.area))
        this.owner.keep();
      this.isInside = false;
      this.area = null;
    }
    else if (TooltipPointer.isIn(boxes.pane, event)) {
      if (isOnPage)
        this.cover(boxes);
      if (!this.isInside)
        this.enter();
    }
    else if (this.isInside) {
      this.isInside = false;
      this.cover(boxes);
      this.cross(event, boxes.pane, boxes.origin);
      this.limitCrossing(isOnPage);
      this.owner.release(event.target);
    }
    else if (!Object.isNull(this.area)) {
      if (this.area.contains(TooltipPointer.pointOf(event)))
        this.limitCrossing(isOnPage);
      else
        this.lose();
    }
  }

  // A web page inside the page tells one pointerover and nothing more until the pointer leaves it, so the way across it has a time instead of a place.
  private limitCrossing(isOnPage: boolean): void {
    if (Object.isNull(this.area))
      return;
    if (isOnPage)
      this.owner.loseUnlessBack();
    else
      this.owner.keep();
  }

  private enter(): void {
    this.isInside = true;
    this.area = null;
    this.owner.keep();
  }

  private cross(event: PointerEvent, from: DOMRectReadOnly, to: DOMRectReadOnly): void {
    const point = TooltipPointer.pointOf(event);
    const area = new PointerGraceArea(point, from, to);
    if (!area.contains(point)) {
      this.lose();
      return;
    }
    this.area = area;
    this.owner.keep();
  }

  private lose(): void {
    this.isInside = false;
    this.area = null;
    this.owner.lose();
  }

  // Something of the page, such as a menu, may lie over the web page inside it, and its controls take their presses under a tooltip too.
  private isOverControl(event: PointerEvent): boolean {
    const under = this.document.elementsFromPoint(event.clientX, event.clientY).find(t => !this.pane.contains(t));
    return under?.matches(TooltipDirectiveResources.embeddedPageSelector) !== true;
  }

  private cover(boxes: PlacedBoxes | null): void {
    this.uncover();
    this.covered = boxes;
    if (Object.isNull(boxes))
      return;
    const pages = [...this.document.querySelectorAll(TooltipDirectiveResources.embeddedPageSelector)].map(t => TooltipPointer.sharedPart(boxes.pane, t.getBoundingClientRect()));
    this.covers = pages.filter(t => t.width > 0 && t.height > 0).map(t => {
      const cover = this.document.createElement(TooltipDirectiveResources.coverElement);
      cover.style.cssText = TooltipDirectiveResources.formatCoverStyle(t);
      this.pane.append(cover);
      return cover;
    });
  }

  private uncover(): void {
    for (const cover of this.covers)
      cover.remove();
    this.covers = [];
  }

  private static sharedPart(one: DOMRectReadOnly, other: DOMRectReadOnly): DOMRectReadOnly {
    const left = Math.max(one.left, other.left);
    const top = Math.max(one.top, other.top);
    return new DOMRectReadOnly(left, top, Math.max(0, Math.min(one.right, other.right) - left), Math.max(0, Math.min(one.bottom, other.bottom) - top));
  }

  private static isPartOf(element: HTMLElement, target: EventTarget | null): boolean {
    return target instanceof Node && element.contains(target);
  }

  private static isIn(box: DOMRectReadOnly, event: PointerEvent): boolean {
    return event.clientX >= box.left && event.clientX < box.right && event.clientY >= box.top && event.clientY < box.bottom;
  }

  private static pointOf(event: PointerEvent): DOMPoint {
    return new DOMPoint(event.clientX, event.clientY);
  }
}
