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
import { iconFontStyle } from "@shared/icons/icon-css";

import { CellFormat, defaultAlign } from "./table-model";

/**
 * Translates a {@link CellFormat} into inline CSS. Only properties the author
 * actually set are emitted, so cells without formatting keep their default
 * look (and legacy tables render unchanged). Shared by both the rendered
 * widget and the editor so the editor is a true WYSIWYG preview.
 */
export function formatToStyle(format: CellFormat): React.CSSProperties {
  const style: React.CSSProperties = {};
  if (format.bold) style.fontWeight = "bold";
  if (format.italic) style.fontStyle = "italic";
  const decorations = [
    format.underline ? "underline" : "",
    format.strikethrough ? "line-through" : "",
  ]
    .filter(Boolean)
    .join(" ");
  if (decorations) style.textDecoration = decorations;
  if (format.align) style.textAlign = format.align;
  if (format.color) style.color = format.color;
  if (format.background) style.background = format.background;
  if (typeof format.fontSize === "number") style.fontSize = `${format.fontSize}px`;
  // Zeilenumbruch: bricht an Wortgrenzen, ein einzelnes überlanges Wort erst,
  // wenn es allein nicht in die Spalte passt.
  if (format.wrap) {
    style.whiteSpace = "normal";
    style.overflowWrap = "break-word";
  }
  // Icons im Text folgen Fett und Kursiv; Linien und Farbe übernehmen sie ohnehin.
  return { ...style, ...iconFontStyle(format) } as React.CSSProperties;
}

/**
 * The part of a {@link CellFormat} that has to sit on the cell *box*
 * (`<td>`/`<th>`) rather than on the text: `vertical-align` only has an
 * effect on the table cell itself. Kept separate from {@link formatToStyle}
 * because the editor renders the text inside a contenteditable child of the
 * cell, where the property would be a no-op.
 */
export function formatToCellStyle(format: CellFormat): React.CSSProperties {
  return format.valign ? { verticalAlign: format.valign } : {};
}

/**
 * Das Format einer Zelle mit der Ausrichtung, in der die Tabelle sie zeigt:
 * ohne eigene Angabe die Vorgabe der Spalte ({@link defaultAlign}). Der Editor
 * zeigt damit, was die Seite zeigt, und die Werkzeugleiste markiert sie.
 */
export const withDefaultAlign = (format: CellFormat, col: number): CellFormat =>
  format.align ? format : { ...format, align: defaultAlign(col) };
