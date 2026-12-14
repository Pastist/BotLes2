import { dogApiClient } from "../adapters/dog-api-client.mjs";
import { telegramApiClient } from "../adapters/telegram-api-client.mjs";
import { getDogPresenter } from "../presentation/get-dog-presenter.mjs";

export const getDogUseCase = {
  async execute({ chatId, breed }) {
    const breedCode = dogApiClient.resolveBreed(breed);
    let photo;
    let caption;

    try {
      photo = await dogApiClient.getRandomDogPhoto(breedCode);
      caption = getDogPresenter.dogPhoto(photo.breed);
    } catch (error) {
      if (error.code !== "BREED_NOT_FOUND") {
        console.error("getDogUseCase: photo request failed:", error.message);
        await telegramApiClient.sendMessage(chatId, getDogPresenter.dogUnavailable());
        return;
      }

      // An unknown breed is not an error: the user gets a random photo (FR-2.5).
      try {
        photo = await dogApiClient.getRandomDogPhoto();
        caption = getDogPresenter.breedUnknown(photo.breed);
      } catch (retryError) {
        console.error("getDogUseCase: photo request failed:", retryError.message);
        await telegramApiClient.sendMessage(chatId, getDogPresenter.dogUnavailable());
        return;
      }
    }

    try {
      // The image is downloaded here and sent as a file, so Telegram does not fetch the URL (NFR-3).
      const image = await dogApiClient.downloadPhoto(photo.imageUrl);
      await telegramApiClient.sendPhoto(chatId, image, caption);
    } catch (error) {
      console.error("getDogUseCase: sendPhoto failed:", error.message);
      await telegramApiClient.sendMessage(chatId, getDogPresenter.sendPhotoFailed());
    }
  },
};