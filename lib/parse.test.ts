import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDictation, wordToNumber, priceTier } from "./parse.ts";
import { popularity } from "./score.ts";

test("numbers in words", () => {
  assert.equal(wordToNumber("sessanta"), 60);
  assert.equal(wordToNumber("trentacinque"), 35);
  assert.equal(wordToNumber("ventotto"), 28);
  assert.equal(wordToNumber("trentuno"), 31);
  assert.equal(wordToNumber("cinque"), 5);
  assert.equal(wordToNumber("120"), 120);
  assert.equal(wordToNumber("navigli"), null);
});

test("price tiers", () => {
  assert.equal(priceTier(20), 1);
  assert.equal(priceTier(45), 2);
  assert.equal(priceTier(60), 3);
  assert.equal(priceTier(100), 4);
});

test("full sentence from the design", () => {
  const p = parseDictation("La Rana Blu sui Navigli, pesce, sui sessanta euro, romantico, le do cinque stelle");
  assert.equal(p.name, "La Rana Blu");
  assert.equal(p.zone, "Navigli");
  assert.equal(p.price, 3);
  assert.deepEqual(p.types, ["Pesce"]);
  assert.deepEqual(p.moods, ["Romantico"]);
  assert.equal(p.rating, 5);
  assert.equal(p.status, "tried");
});

test("to try, digits", () => {
  const p = parseDictation("Bancone 12 in zona Isola, tapas, 30 euro, da provare");
  assert.equal(p.name, "Bancone 12");
  assert.equal(p.zone, "Isola");
  assert.equal(p.price, 2);
  assert.deepEqual(p.types, ["Tapas"]);
  assert.equal(p.status, "to_try");
  assert.equal(p.rating, null);
});

test("trattoria with mood words", () => {
  const p = parseDictation("aggiungi trattoria da Ottavio a Porta Romana, vecchia milano, gli do 4");
  assert.equal(p.name, "Trattoria da Ottavio");
  assert.equal(p.zone, "Porta Romana");
  assert.ok(p.types.includes("Trattoria"));
  assert.deepEqual(p.moods, ["D'altri tempi"]);
  assert.equal(p.rating, 4);
});

test("popularity weights the number of votes", () => {
  assert.equal(popularity([5], 3.5), 3.75);
  const twenty = popularity(Array(20).fill(4.5), 3.5)!;
  assert.equal(twenty.toFixed(2), "4.30");
  assert.equal(popularity([], 3.5), null);
});

test("tips from Zero", () => {
  const p = parseDictation("Burgez a Isola, smash burger, take away, aperto la domenica, 15 euro");
  assert.deepEqual(p.types, ["Hamburger"]);
  assert.ok(p.moods.includes("Take away"));
  assert.ok(p.moods.includes("Aperto la domenica"));
  assert.equal(p.price, 1);
});
