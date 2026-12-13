// Russian names for the breed codes that arrive in a caption.
const BREED_NAMES = new Map([
  ["corgi", "Корги"],
  ["husky", "Хаски"],
  ["labrador", "Лабрадор"],
  ["retriever", "Ретривер"],
  ["pug", "Мопс"],
  ["beagle", "Бигль"],
  ["bulldog", "Бульдог"],
  ["poodle", "Пудель"],
  ["chihuahua", "Чихуахуа"],
  ["dachshund", "Такса"],
  ["rottweiler", "Ротвейлер"],
  ["boxer", "Боксёр"],
  ["german", "Овчарка"],
  ["malamute", "Маламут"],
  ["dalmatian", "Далматин"],
  ["doberman", "Доберман"],
  ["collie", "Колли"],
]);

// The emoji is written as an escape so the source stays ASCII-safe.
const DOG_EMOJI = "\u{1F415}";

export const getDogPresenter = {
  // The service reports sub-breeds as "corgi-cardigan", so only the first part is used.
  breedName(breed) {
    const code = String(breed ?? "").split("-")[0];
    return BREED_NAMES.get(code) ?? (code || "Собака");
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