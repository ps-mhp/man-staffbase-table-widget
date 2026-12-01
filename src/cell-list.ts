/*!
 * Copyright 2026, Staffbase SE and contributors.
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

/**
 * Aufzählungen in Zellen umschalten, wenn keine Zelle bearbeitet wird: die
 * Zeilen der Zelle (getrennt durch `<br>`) werden Punkte, eine Aufzählung
 * wird wieder zu Zeilen. In der bearbeiteten Zelle schaltet der Browser die
 * Liste am Cursor (`insertUnorderedList`). Ein- und Ausgabe sind bereinigtes
 * Markup (`rich-text.ts`).
 */

import { sanitizeRichText } from "./rich-text";

/** Ohne DOM-Arbeit: steht eine Aufzählung in der Zelle? */
export const cellHasList = (html: string | null | undefined): boolean => !!html && html.includes("<ul>");

const escapeText = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Die Zeilen der obersten Ebene; jeder Punkt einer Liste ist eine eigene Zeile. */
function cellLines(html: string): string[] {
  const body = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html").body;
  const lines: string[] = [];
  let line = "";
  body.childNodes.forEach((child) => {
    const el = child.nodeType === 1 ? (child as Element) : null;
    if (el?.tagName === "BR" || el?.tagName === "UL") {
      lines.push(line);
      line = "";
      if (el.tagName === "UL") el.querySelectorAll("li").forEach((li) => lines.push(li.innerHTML));
    } else {
      line += el === null ? escapeText(child.textContent ?? "") : el.outerHTML;
    }
  });
  lines.push(line);
  return lines.filter((text) => text.trim() !== "");
}

/** Zeilen ↔ Punkte; eine Zelle ohne Text bleibt, wie sie ist. */
export function toggleCellList(html: string): string {
  const clean = sanitizeRichText(html);
  const lines = cellLines(clean);
  if (lines.length === 0) return clean;
  const next = cellHasList(clean) ? lines.join("<br>") : `<ul>${lines.map((line) => `<li>${line}</li>`).join("")}</ul>`;
  return sanitizeRichText(next);
}
