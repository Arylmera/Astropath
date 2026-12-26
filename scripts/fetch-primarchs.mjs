import { join } from "node:path";
import { assetsDir, folderFiles, completeArchive } from "./lib/archive.mjs";

// node scripts/fetch-primarchs.mjs [--refresh] [assets folder]

const ENTRIES = [
  { id: "emperor",       legionNumber: null, legion: null,              title: "The Emperor of Mankind", page: "The_Emperor_of_Mankind" },
  { id: "lion",          legionNumber: "I",  legion: "Dark Angels",     title: "Lion El'Jonson",         page: "Lion_El'Jonson" },
  { id: "primarch-ii",   legionNumber: "II", legion: "[Redacted]",      title: "Primarch II (Redacted)", page: null },
  { id: "fulgrim",       legionNumber: "III",legion: "Emperor's Children", title: "Fulgrim",             page: "Fulgrim" },
  { id: "perturabo",     legionNumber: "IV", legion: "Iron Warriors",   title: "Perturabo",              page: "Perturabo" },
  { id: "jaghatai-khan", legionNumber: "V",  legion: "White Scars",     title: "Jaghatai Khan",          page: "Jaghatai_Khan" },
  { id: "leman-russ",    legionNumber: "VI", legion: "Space Wolves",    title: "Leman Russ",             page: "Leman_Russ" },
  { id: "rogal-dorn",    legionNumber: "VII",legion: "Imperial Fists",  title: "Rogal Dorn",             page: "Rogal_Dorn" },
  { id: "konrad-curze",  legionNumber: "VIII",legion: "Night Lords",    title: "Konrad Curze",           page: "Konrad_Curze" },
  { id: "sanguinius",    legionNumber: "IX", legion: "Blood Angels",    title: "Sanguinius",             page: "Sanguinius" },
  { id: "ferrus-manus",  legionNumber: "X",  legion: "Iron Hands",      title: "Ferrus Manus",           page: "Ferrus_Manus" },
  { id: "primarch-xi",   legionNumber: "XI", legion: "[Redacted]",      title: "Primarch XI (Redacted)", page: null },
  { id: "angron",        legionNumber: "XII",legion: "World Eaters",    title: "Angron",                 page: "Angron" },
  { id: "guilliman",     legionNumber: "XIII",legion: "Ultramarines",   title: "Roboute Guilliman",      page: "Roboute_Guilliman" },
  { id: "mortarion",     legionNumber: "XIV",legion: "Death Guard",     title: "Mortarion",              page: "Mortarion" },
  { id: "magnus",        legionNumber: "XV", legion: "Thousand Sons",   title: "Magnus the Red",         page: "Magnus_the_Red" },
  { id: "horus",         legionNumber: "XVI",legion: "Sons of Horus / Luna Wolves", title: "Horus Lupercal", page: "Horus" },
  { id: "lorgar",        legionNumber: "XVII",legion: "Word Bearers",   title: "Lorgar Aurelian",        page: "Lorgar_Aurelian" },
  { id: "vulkan",        legionNumber: "XVIII",legion: "Salamanders",   title: "Vulkan",                 page: "Vulkan" },
  { id: "corax",         legionNumber: "XIX",legion: "Raven Guard",     title: "Corvus Corax",           page: "Corvus_Corax" },
  { id: "alpharius",     legionNumber: "XX", legion: "Alpha Legion",    title: "Alpharius Omegon",       page: "Alpharius_Omegon" },
];

const REDACTED_LORE = "All records of this primarch and his Legion have been struck from Imperial history. Their names, deeds, and the fate of their gene-sons are known only to the Emperor and a handful of loyal primarchs, who have sworn never to speak of them. Fan speculation and scattered in-universe hints exist, but canonical details remain deliberately absent.";

await completeArchive({
  dir: join(assetsDir(), "primarchs"),
  entries: ENTRIES.map((e) => (e.page ? e : { ...e, staticLore: REDACTED_LORE })),
  files: folderFiles,
});
