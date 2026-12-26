import { join } from "node:path";
import { assetsDir, completeArchive } from "./lib/archive.mjs";

// node scripts/fetch-sororitas.mjs [--refresh] [assets folder]

const ENTRIES = [
  { id: "overview",            category: "overview",  title: "Adepta Sororitas",           page: "Adepta_Sororitas" },
  { id: "ecclesiarchy",        category: "overview",  title: "Adeptus Ministorum",         page: "Adeptus_Ministorum" },
  { id: "order-ebon-chalice",  category: "order-militant", title: "Order of the Ebon Chalice",  page: "Order_of_the_Ebon_Chalice" },
  { id: "order-fiery-heart",   category: "order-militant", title: "Order of the Fiery Heart",   page: "Order_of_the_Fiery_Heart" },
  { id: "order-valorous-heart",category: "order-militant", title: "Order of the Valorous Heart",page: "Order_of_the_Valorous_Heart" },
  { id: "order-argent-shroud", category: "order-militant", title: "Order of the Argent Shroud", page: "Order_of_the_Argent_Shroud" },
  { id: "order-sacred-rose",   category: "order-militant", title: "Order of the Sacred Rose",   page: "Order_of_the_Sacred_Rose" },
  { id: "order-bloody-rose",   category: "order-militant", title: "Order of the Bloody Rose",   page: "Order_of_the_Bloody_Rose" },
  { id: "order-martyred-lady", category: "order-militant", title: "Order of Our Martyred Lady", page: "Order_of_Our_Martyred_Lady" },
  { id: "celestine",           category: "character", title: "Saint Celestine",            page: "Celestine" },
  { id: "katherine",           category: "character", title: "Saint Katherine",            page: "Katherine" },
  { id: "alicia-dominica",     category: "character", title: "Alicia Dominica",            page: "Alicia_Dominica" },
  { id: "silvana",             category: "character", title: "Saint Silvana",              page: "Silvana" },
  { id: "living-saint",        category: "concept",   title: "Living Saint",               page: "Living_Saint" },
  { id: "canoness",            category: "concept",   title: "Canoness",                   page: "Canoness" },
  { id: "sisters-silence",     category: "related",   title: "Sisters of Silence",         page: "Sisters_of_Silence" },
  { id: "sisters-battle",      category: "related",   title: "Sisters of Battle",          page: "Sisters_of_Battle" },
];

await completeArchive({ dir: join(assetsDir(), "sororitas"), entries: ENTRIES });
