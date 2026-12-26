import { join } from "node:path";
import { assetsDir, completeArchive } from "./lib/archive.mjs";

// node scripts/fetch-admech.mjs [--refresh] [assets folder]

const ENTRIES = [
  { id: "adeptus-mechanicus", category: "Organisation", title: "Adeptus Mechanicus",      page: "Adeptus_Mechanicus" },
  { id: "mechanicum",         category: "Organisation", title: "Mechanicum (pre-Heresy)",  page: "Mechanicum" },
  { id: "cult-mechanicus",    category: "Organisation", title: "Cult Mechanicus",          page: "Cult_Mechanicus" },
  { id: "omnissiah",          category: "Theology",     title: "Omnissiah",                page: "Omnissiah" },
  { id: "machine-god",        category: "Theology",     title: "Machine God",              page: "Machine_God" },
  { id: "machine-spirit",     category: "Theology",     title: "Machine Spirit",           page: "Machine_Spirit" },
  { id: "mars",               category: "Forge World",  title: "Mars",                     page: "Mars" },
  { id: "ryza",               category: "Forge World",  title: "Ryza",                     page: "Ryza" },
  { id: "metalica",           category: "Forge World",  title: "Metalica",                 page: "Metalica" },
  { id: "stygies-viii",       category: "Forge World",  title: "Stygies VIII",             page: "Stygies_VIII" },
  { id: "lucius",             category: "Forge World",  title: "Lucius",                   page: "Lucius" },
  { id: "agripinaa",          category: "Forge World",  title: "Agripinaa",                page: "Agripinaa" },
  { id: "graia",              category: "Forge World",  title: "Graia",                    page: "Graia" },
  { id: "fabricator-general", category: "Rank",         title: "Fabricator-General",       page: "Fabricator-General" },
  { id: "tech-priest",        category: "Rank",         title: "Tech-Priest",              page: "Tech-Priest" },
  { id: "magos",              category: "Rank",         title: "Magos",                    page: "Magos" },
  { id: "archmagos",          category: "Rank",         title: "Archmagos",                page: "Archmagos" },
  { id: "belisarius-cawl",    category: "Character",    title: "Belisarius Cawl",          page: "Belisarius_Cawl" },
  { id: "kelbor-hal",         category: "Character",    title: "Kelbor-Hal",               page: "Kelbor-Hal" },
  { id: "skitarii",           category: "Military",     title: "Skitarii",                 page: "Skitarii" },
  { id: "kataphron",          category: "Military",     title: "Kataphron",                page: "Kataphron" },
  { id: "electro-priest",     category: "Military",     title: "Electro-Priest",           page: "Electro-Priest" },
  { id: "sicarian",           category: "Military",     title: "Sicarian Infiltrator",     page: "Sicarian_Infiltrator" },
  { id: "ironstrider",        category: "Military",     title: "Ironstrider",              page: "Ironstrider" },
  { id: "kastelan-robot",     category: "Military",     title: "Kastelan Robot",           page: "Kastelan_Robot" },
  { id: "legio-cybernetica",  category: "Military",     title: "Legio Cybernetica",        page: "Legio_Cybernetica" },
  { id: "titan",              category: "Military",     title: "Titan",                    page: "Titan" },
  { id: "collegia-titanica",  category: "Military",     title: "Collegia Titanica",        page: "Collegia_Titanica" },
  { id: "imperial-knights",   category: "Military",     title: "Imperial Knights",         page: "Imperial_Knights" },
  { id: "standard-template-construct", category: "Technology", title: "Standard Template Construct", page: "Standard_Template_Construct" },
  { id: "dark-age-of-technology",      category: "History",    title: "Dark Age of Technology",      page: "Dark_Age_of_Technology" },
  { id: "schism-of-mars",     category: "History",      title: "Schism of Mars",           page: "Schism_of_Mars" },
];

await completeArchive({ dir: join(assetsDir(), "admech"), entries: ENTRIES });
