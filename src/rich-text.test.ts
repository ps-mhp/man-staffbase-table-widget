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

import { sanitizeRichText, richTextToPlain, hasRichText } from "./rich-text";

describe("sanitizeRichText", () => {
  it("escapes ampersands in plain text", () => {
    expect(sanitizeRichText("Hello & Goodbye")).toBe("Hello &amp; Goodbye");
  });

  it("plain text without markup is returned unchanged", () => {
    expect(sanitizeRichText("279kW(380PS)")).toBe("279kW(380PS)");
  });

  it("keeps sup and sub tags", () => {
    expect(sanitizeRichText("m<sup>2</sup>")).toBe("m<sup>2</sup>");
    expect(sanitizeRichText("H<sub>2</sub>O")).toBe("H<sub>2</sub>O");
  });

  it("keeps <br> line breaks", () => {
    expect(sanitizeRichText("line1<br>line2")).toBe("line1<br>line2");
    expect(sanitizeRichText("line1<br/>line2")).toBe("line1<br>line2");
  });

  it("converts browser-inserted block elements into <br> breaks", () => {
    expect(sanitizeRichText("line1<div>line2</div>")).toBe("line1<br>line2");
    expect(sanitizeRichText("<p>line1</p><p>line2</p>")).toBe("line1<br>line2");
    expect(sanitizeRichText("a<div>b</div><div>c</div>")).toBe("a<br>b<br>c");
  });

  it("strips disallowed tags but keeps their text", () => {
    expect(sanitizeRichText('<script>alert(1)</script>')).toBe("alert(1)");
    expect(sanitizeRichText('<b onclick="x">bold</b>')).toBe("bold");
    expect(sanitizeRichText('<img src=x onerror=alert(1)>')).toBe("");
  });

  it("drops attributes on allowed tags", () => {
    expect(sanitizeRichText('<sup style="x" onclick="y">2</sup>')).toBe("<sup>2</sup>");
  });

  it("keeps images with an https src and re-emits safe sizing styles", () => {
    expect(sanitizeRichText('<img src="https://cdn.example.com/a.png">')).toBe(
      '<img src="https://cdn.example.com/a.png" alt="" style="height:auto">',
    );
  });

  it("keeps images with a root-relative src", () => {
    expect(sanitizeRichText('<img src="/api/media/secure/x.jpeg">')).toBe(
      '<img src="/api/media/secure/x.jpeg" alt="" style="height:auto">',
    );
  });

  it("preserves a pixel width from inline style and clamps it", () => {
    expect(sanitizeRichText('<img src="https://x.com/a.png" style="width:220px">')).toBe(
      '<img src="https://x.com/a.png" alt="" style="width:220px;height:auto">',
    );
    expect(sanitizeRichText('<img src="https://x.com/a.png" width="150">')).toBe(
      '<img src="https://x.com/a.png" alt="" style="width:150px;height:auto">',
    );
    expect(sanitizeRichText('<img src="https://x.com/a.png" style="width:99999px">')).toBe(
      '<img src="https://x.com/a.png" alt="" style="width:4000px;height:auto">',
    );
  });

  it("escapes alt text and keeps it", () => {
    expect(sanitizeRichText('<img src="https://x.com/a.png" alt="A &amp; B">')).toBe(
      '<img src="https://x.com/a.png" alt="A &amp; B" style="height:auto">',
    );
  });

  it("drops images with an unsafe or missing src", () => {
    expect(sanitizeRichText("<img src=x onerror=alert(1)>")).toBe("");
    expect(sanitizeRichText('<img src="javascript:alert(1)">')).toBe("");
    expect(sanitizeRichText('<img src="data:image/png;base64,AAAA">')).toBe("");
    expect(sanitizeRichText('<img src="http://insecure.example.com/a.png">')).toBe("");
    expect(sanitizeRichText("<img>")).toBe("");
  });

  it("ignores non-pixel widths on images", () => {
    expect(sanitizeRichText('<img src="https://x.com/a.png" style="width:50%">')).toBe(
      '<img src="https://x.com/a.png" alt="" style="height:auto">',
    );
  });

  it("keeps an image alongside text in the same cell", () => {
    expect(sanitizeRichText('Logo: <img src="https://x.com/a.png"> ok')).toBe(
      'Logo: <img src="https://x.com/a.png" alt="" style="height:auto"> ok',
    );
  });

  it("returns empty string for nullish input", () => {
    expect(sanitizeRichText(null)).toBe("");
    expect(sanitizeRichText(undefined)).toBe("");
    expect(sanitizeRichText("")).toBe("");
  });

  it("unwraps every span, keeping its text", () => {
    expect(sanitizeRichText("a<span>Bc</span>")).toBe("aBc");
    expect(sanitizeRichText('a<span class="evil">Bc</span>')).toBe("aBc");
  });

  it("drops every class from sup and sub", () => {
    expect(sanitizeRichText('<sup class="other">x</sup>')).toBe("<sup>x</sup>");
  });

  // The editor used to offer a lowercase mark (`text-lowercase`), and saved
  // tables still carry it. man-theme styles that class globally
  // (`.page .text-lowercase { text-transform: lowercase !important }`), so it
  // must never reach the page again: the text shows as it was typed.
  describe("retired lowercase mark in saved cells", () => {
    it("unwraps the marked span, keeping the text as typed", () => {
      expect(sanitizeRichText('a<span class="text-lowercase">Bc</span>')).toBe("aBc");
    });

    it("drops the span together with its other attributes", () => {
      expect(
        sanitizeRichText('<span class="text-lowercase" onclick="x()" style="color:red">MAN</span>'),
      ).toBe("MAN");
    });

    it("drops a span the mark leaves empty", () => {
      expect(sanitizeRichText('a<span class="text-lowercase"></span>b')).toBe("ab");
    });

    it("keeps sup and sub but drops the class from them", () => {
      expect(sanitizeRichText('m<sup class="text-lowercase">Xy</sup>')).toBe("m<sup>Xy</sup>");
      expect(sanitizeRichText('H<sub class="text-lowercase">2</sub>O')).toBe("H<sub>2</sub>O");
    });

    it("keeps line breaks and images around the old mark", () => {
      expect(
        sanitizeRichText('<span class="text-lowercase">a</span><br>b<img src="https://x/y.png">'),
      ).toBe('a<br>b<img src="https://x/y.png" alt="" style="height:auto">');
    });
  });
});

describe("richTextToPlain", () => {
  it("strips markup", () => {
    expect(richTextToPlain("m<sup>2</sup>")).toBe("m2");
    expect(richTextToPlain("plain")).toBe("plain");
  });
});

describe("hasRichText", () => {
  it("detects markup", () => {
    expect(hasRichText("m<sup>2</sup>")).toBe(true);
    expect(hasRichText("plain")).toBe(false);
    expect(hasRichText("")).toBe(false);
  });
});

describe("sanitizeRichText – Icons der Bibliothek", () => {
  const diesel = '<span data-man-icon="shape/kasten" role="img" aria-label="Diesel" contenteditable="false"></span>';

  it("behält ein gültiges Icon unverändert", () => {
    expect(sanitizeRichText(`TGL ${diesel}`)).toBe(`TGL ${diesel}`);
  });

  it("schreibt alte Elemente (bis 1.8.0-rc.7) als Icons der Bibliothek", () => {
    expect(sanitizeRichText('<span data-man-el="kasten" role="img" aria-label="Diesel" contenteditable="false"></span>')).toBe(diesel);
    expect(sanitizeRichText('<span data-man-el="diesel" data-man-unlabeled="" role="img" aria-label="Diesel" contenteditable="false"></span>')).toBe(
      '<span data-man-icon="craft/gaspump" data-man-unlabeled="" role="img" aria-label="Diesel" contenteditable="false"></span>',
    );
  });

  it("baut ein Element aus seinen Angaben neu, statt fremde Attribute mitzunehmen", () => {
    expect(sanitizeRichText('<span data-man-el="kasten" onclick="alert(1)" aria-label="Diesel" class="x">innen</span>')).toBe(diesel);
  });

  it("setzt die eigene Farbe eines Elements aus rc.5/rc.6 in eine Farbklammer", () => {
    expect(sanitizeRichText('<span data-man-el="kasten" style="color:#E40045" role="img" aria-label="Diesel"></span>')).toBe(
      `<span style="color:#e40045">${diesel}</span>`,
    );
  });

  it("verwirft Icons, die es nicht gibt", () => {
    expect(sanitizeRichText('a<span data-man-el="kreis"></span>b')).toBe("ab");
    expect(sanitizeRichText('a<span data-man-icon="craft/nix"></span>b')).toBe("ab");
  });

  it("ignoriert Elemente beim Sortiertext", () => {
    expect(richTextToPlain(`${diesel} Diesel`)).toBe(" Diesel");
  });
});

describe("sanitizeRichText – Farbe und Größe von Textteilen", () => {
  it("behält Schriftfarbe und -größe, sonst nichts", () => {
    expect(sanitizeRichText('<span style="color: rgb(228, 0, 69); font-size: 20px; background: url(x)">rot</span>')).toBe(
      '<span style="color:#e40045;font-size:20px">rot</span>',
    );
  });

  it("liest <font color> als Farbe", () => {
    expect(sanitizeRichText('<font color="#3875B2">blau</font>')).toBe('<span style="color:#3875b2">blau</span>');
  });

  it("löst Klammern ohne gültige Angabe auf und verwirft leere", () => {
    expect(sanitizeRichText('<span style="color:expression(1)">x</span><span style="font-size:500px">y</span>')).toBe("xy");
    expect(sanitizeRichText('a<span style="color:#e40045"></span>b')).toBe("ab");
  });

  it("färbt Elemente in einer Klammer mit", () => {
    const blank = '<span data-man-icon="craft/gaspump-electric" data-man-unlabeled="" role="img" aria-label="Ladesäule" contenteditable="false"></span>';
    expect(sanitizeRichText(`<span style="color:#e40045">(${blank})</span>`)).toBe(`<span style="color:#e40045">(${blank})</span>`);
  });
});

// Aufzählungen in Zellen (MAN-CI: rote Quadrate, siehe `table-widget.scss`).
describe("sanitizeRichText – Aufzählungen", () => {
  it.each([
    ["<ul><li>A</li><li>B</li></ul>", "<ul><li>A</li><li>B</li></ul>"],
    ["Text<ul><li>A</li></ul>Nach", "Text<ul><li>A</li></ul>Nach"],
    // Ein Umbruch vor der Liste trägt nichts: sie beginnt ohnehin eine Zeile.
    ["Text<br><ul><li>A</li></ul>", "Text<ul><li>A</li></ul>"],
    // So schreibt Chrome eine Zeile nach der Liste.
    ["Text<ul><li>A</li></ul><div>Nach</div>", "Text<ul><li>A</li></ul>Nach"],
    // Nummerierte Listen werden Aufzählungen, Unterlisten eigene Punkte.
    ["<ol><li>A</li></ol>", "<ul><li>A</li></ul>"],
    ["<ul><li>A<ul><li>A1</li></ul></li><li>B</li></ul>", "<ul><li>A</li><li>A1</li><li>B</li></ul>"],
    // Absätze im Punkt werden Umbrüche, Auszeichnung wie sonst auch.
    ["<ul><li><div>A</div><div>B</div></li></ul>", "<ul><li>A<br>B</li></ul>"],
    ["<ul><li>m<sup>2</sup> <b>fett</b></li></ul>", "<ul><li>m<sup>2</sup> fett</li></ul>"],
    // Leere Punkte und leere Listen fallen weg.
    ["<ul><li><br></li><li>A</li></ul>", "<ul><li>A</li></ul>"],
    ["<ul><li><br></li></ul>", ""],
    // Kein Attribut überlebt.
    ['<ul class="x" style="color:red"><li onclick="x()">A</li></ul>', "<ul><li>A</li></ul>"],
    // Ein Punkt ohne Liste ist eine Liste mit einem Punkt.
    ["<li>A</li>", "<ul><li>A</li></ul>"],
  ])("%p → %p", (input, expected) => {
    expect(sanitizeRichText(input)).toBe(expected);
  });
});
