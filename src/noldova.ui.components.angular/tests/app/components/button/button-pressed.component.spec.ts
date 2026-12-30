/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ButtonComponent } from "../../../../src/app/components/button/button.component";
import { ButtonVariant } from "../../../../src/app/enums/button-variant";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [ButtonComponent],
  template: `
    <button type="button" class="primary" nol-button aria-pressed="true">Monday</button>
    <button type="button" class="outlined" nol-button [variant]="outlined" aria-pressed="true">Tuesday</button>
    <button type="button" class="disabled" nol-button aria-pressed="true" disabled>Wednesday</button>
    <button type="button" class="unpressed" nol-button aria-pressed="false">Thursday</button>
  `
})
class PressedButtonHostComponent {
  protected readonly outlined = ButtonVariant.Outlined;
}

describe("ButtonComponent pressed state under forced colors", () => {
  let fixture: ComponentFixture<PressedButtonHostComponent>;

  function render(theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light): void {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(PressedButtonHostComponent);
    fixture.detectChanges();
  }

  function button(name: string): HTMLButtonElement {
    return DomFixture.oneOf(DomFixture.host(fixture), `button.${name}`, HTMLButtonElement);
  }

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws a pressed button in the Highlight face, a disabled pressed one in GrayText on Canvas, and leaves the unpressed button to its own look, under forced colors in ${mode} mode`, async () => {
      render(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();

      const highlight = ForcedColorsFixture.resolve("Highlight");
      const highlightText = ForcedColorsFixture.resolve("HighlightText");
      const gray = ForcedColorsFixture.resolve("GrayText");
      const canvas = ForcedColorsFixture.resolve("Canvas");
      const look = (name: string): readonly string[] => [getComputedStyle(button(name)).backgroundColor, getComputedStyle(button(name)).color];

      expect([look("primary"), look("outlined")]).toEqual([
        [highlight, highlightText],
        [highlight, highlightText],
      ]);
      expect(look("disabled")).toEqual([canvas, gray]);
      expect(getComputedStyle(button("unpressed")).backgroundColor).not.toBe(highlight);
    });
});
