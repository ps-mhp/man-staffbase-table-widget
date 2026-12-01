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

import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import { EditableCell } from "./editable-cell";

const execCommand = jest.fn();

beforeEach(() => {
  execCommand.mockReset();
  Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
});

function renderCell(html: string): { cell: HTMLElement; onInput: jest.Mock } {
  const onInput = jest.fn();
  render(
    <EditableCell
      html={html}
      ariaLabel="Zelle"
      editing
      format={{}}
      onInput={onInput}
      onPaste={jest.fn()}
      onStopEdit={jest.fn()}
      onEscape={jest.fn()}
      onCommit={jest.fn()}
    />,
  );
  return { cell: screen.getByRole("textbox", { name: "Zelle" }), onInput };
}

/** Setzt den Cursor in `node` an `offset`. */
function caret(node: Node, offset: number): void {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  document.getSelection()!.removeAllRanges();
  document.getSelection()!.addRange(range);
}

describe("EditableCell – Aufzählung", () => {
  it("„- “ am Zeilenanfang beginnt eine Aufzählung", () => {
    const { cell, onInput } = renderCell("Vorteile<br>-");
    caret(cell.lastChild!, 1);
    fireEvent.keyDown(cell, { key: " " });
    expect(execCommand.mock.calls.map(([command]) => command)).toEqual(["delete", "insertUnorderedList"]);
    expect(onInput).toHaveBeenCalled();
  });

  it("tippt mitten im Text ein gewöhnliches Leerzeichen", () => {
    const { cell } = renderCell("a-");
    caret(cell.firstChild!, 2);
    fireEvent.keyDown(cell, { key: " " });
    expect(execCommand).not.toHaveBeenCalled();
  });

  it("Alt+Enter in einem Punkt beginnt den nächsten Punkt", () => {
    const { cell } = renderCell("<ul><li>A</li></ul>");
    caret(cell.querySelector("li")!.firstChild!, 1);
    fireEvent.keyDown(cell, { key: "Enter", altKey: true });
    expect(execCommand).toHaveBeenCalledWith("insertParagraph");
  });

  it("Alt+Enter außerhalb einer Aufzählung bricht die Zeile um", () => {
    const { cell } = renderCell("A");
    caret(cell.firstChild!, 1);
    fireEvent.keyDown(cell, { key: "Enter", altKey: true });
    expect(execCommand).toHaveBeenCalledWith("insertLineBreak");
  });
});
