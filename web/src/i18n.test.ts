import { expect, test } from "vitest";
import { dict, lang, pick, setLang, tr } from "./i18n";

test("French by default; tr, pick and dict follow the chosen language", () => {
  expect(lang()).toBe("fr");
  const d = dict({ a: ["Comptes", "Accounts"] });
  expect(tr("lu", "read")).toBe("lu");
  expect(d.a).toBe("Comptes");
  setLang("en");
  try {
    expect(tr("lu", "read")).toBe("read");
    expect(d.a).toBe("Accounts");
    expect(pick("Titre", "Title")).toBe("Title");
    // No English text in the data: the French one is shown, never nothing.
    expect(pick("Titre", undefined)).toBe("Titre");
    expect(pick("Titre", "")).toBe("Titre");
  } finally {
    setLang("fr");
  }
});

test("French punctuation never starts a line alone; English is left as is", () => {
  expect(tr("Quel « message » ? 5 % : oui ; non !", "")).toBe("Quel «\u00a0message\u00a0»\u00a0? 5\u00a0%\u00a0: oui\u00a0; non\u00a0!");
  expect(pick("Pourquoi ?", undefined)).toBe("Pourquoi\u00a0?");
  setLang("en");
  try {
    expect(tr("", "a : b")).toBe("a : b");
  } finally {
    setLang("fr");
  }
});
