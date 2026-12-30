import homepage from "../data/homepage.json";

export const siteConfig = {
  name: "Revolt Otomotif",
  tagline: "Dead Press Society",
  description:
    "Bagian detail editorial dari unggahan Instagram Revolt Otomotif.",
  instagramUrl: "https://www.instagram.com/revoltomotif.id/",
  instagramHandle: "@revoltomotif.id",
  tiktokUrl: "https://www.tiktok.com/@revoltomotif.id",
  tiktokHandle: "@revoltomotif.id",
  locale: "id",
  homepage,
} as const;

export const legacyNumericIds: Record<string, string> = {
  "0": "skyline-r34",
  "1": "livina",
  "2": "omoda-o4",
  "3": "honda-diler",
  "4": "fuso",
  "5": "chery-byd",
  "6": "mg-malang",
  "7": "dashcam",
};

export const legacyCategoryNames: Record<string, string> = {
  Berita: "breaking-industry-shift",
  berita: "breaking-industry-shift",
  Analisis: "revolt-debate",
  analisis: "revolt-debate",
  Elektrik: "deep-dive-edukasi",
  elektrik: "deep-dive-edukasi",
  Ulasan: "on-ground-first-look",
  ulasan: "on-ground-first-look",
  Budaya: "revolt-debate",
  budaya: "revolt-debate",
  "Drive Safely": "deep-dive-edukasi",
  "drive-safely": "deep-dive-edukasi",
  "Breaking & Industry Shift": "breaking-industry-shift",
  "Deep-Dive & Edukasi Konsumen": "deep-dive-edukasi",
  "The Revolt Debate": "revolt-debate",
  "On-Ground & First Look": "on-ground-first-look",
  "breaking-industry-shift": "breaking-industry-shift",
  "deep-dive-edukasi": "deep-dive-edukasi",
  "revolt-debate": "revolt-debate",
  "on-ground-first-look": "on-ground-first-look",
};

export const legacyTopicLabels: Record<string, string> = {
  "Skyline R34": "skyline-r34",
  Honda: "honda",
  Livina: "livina",
  Omoda: "omoda",
  BYD: "byd",
  Fuso: "fuso",
};
