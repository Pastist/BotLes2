import { dogBreeds } from "./dog-breeds.mjs";

const normalizeBreedName = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[-–—]/g, " ")
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Built once per process from the breed dictionary (FR-2.2, FR-2.4).
const breedPaths = new Map(
  dogBreeds.flatMap(([path, , aliases]) => aliases.map((alias) => [alias, path])),
);
const breedNames = new Map(dogBreeds.map(([path, name]) => [path, name]));

// The image URL carries the breed with dashes: https://images.dog.ceo/breeds/terrier-yorkshire/<file>.jpg
const pathFromImageCode = (code) => code.replace("-", "/");

// The emoji is written as an escape so the source stays ASCII-safe.
const DOG_EMOJI = "\u{1F415}";

export const getDogPresenter = {
  // FR-2.4: a Russian breed name/synonym or a Latin code (optionally with a sub-breed) → service path.
  breedPath(text) {
    const normalized = normalizeBreedName(text);

    if (!normalized) {
      return undefined;
    }

    const known = breedPaths.get(normalized);

    if (known) {
      return known;
    }

    return /^[a-z]+(\/[a-z]+)?$/.test(normalized) ? normalized : undefined;
  },

  // FR-2.2: Russian name from the dictionary; an unknown breed keeps the service code.
  breedName(breed) {
    const code = String(breed ?? "");

    if (!code) {
      return "Собака";
    }

    const full = breedNames.get(pathFromImageCode(code));

    if (full) {
      return full;
    }

    const first = code.split("-")[0];
    return breedNames.get(first) ?? first;
  },

  dogPhoto(breed) {
    return `${DOG_EMOJI} ${this.breedName(breed)}`;
  },

  // The requested breed was not recognised: the photo is random, the caption names its real breed.
  breedUnknown(breed) {
    return this.dogPhoto(breed);
  },

  dogUnavailable() {
    return "⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.";
  },

  sendPhotoFailed() {
    return "⚠️ Не получилось отправить фото, попробуй ещё раз.";
  },
};
