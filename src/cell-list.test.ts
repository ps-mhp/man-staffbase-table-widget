/*!
 * Copyright 2026, MHP Management und IT-Beratung GmbH and contributors.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { cellHasList, toggleCellList } from "./cell-list";

describe("toggleCellList", () => {
  it.each([
    ["leise", "<ul><li>leise</li></ul>"],
    ["leise<br>sparsam", "<ul><li>leise</li><li>sparsam</li></ul>"],
    ["leise<br><br>m<sup>2</sup>", "<ul><li>leise</li><li>m<sup>2</sup></li></ul>"],
    ["", ""],
  ])("macht die Zeilen %p zu Punkten", (cell, expected) => {
    expect(toggleCellList(cell)).toBe(expected);
  });

  it.each([
    ["<ul><li>leise</li><li>sparsam</li></ul>", "leise<br>sparsam"],
    ["Vorteile<ul><li>leise</li></ul>Ende", "Vorteile<br>leise<br>Ende"],
  ])("macht aus %p wieder Zeilen", (cell, expected) => {
    expect(toggleCellList(cell)).toBe(expected);
  });
});

describe("cellHasList", () => {
  it("erkennt eine Aufzählung", () => {
    expect(cellHasList("a<ul><li>b</li></ul>")).toBe(true);
    expect(cellHasList("a<br>b")).toBe(false);
  });
});
