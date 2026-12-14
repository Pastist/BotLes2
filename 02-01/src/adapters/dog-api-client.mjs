const DOG_API_URL = "https://dog.ceo/api";
// Dog CEO occasionally answers slower than five seconds, and a photo is downloaded here as well.
const REQUEST_TIMEOUT_MS = 15000;

const normalizeBreedName = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[-–—]/g, " ")
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// FR-2.4: Russian breed names → Dog CEO breed paths (popular breeds, synonyms and sub-breeds).
// A path is "breed" or "breed/sub-breed" (/breed/terrier/yorkshire/images/random).
// Unknown words fall back to a random photo (FR-2.5).
const BREED_CODES = new Map(
  `корги:corgi, вельш корги:corgi, корги кардиган:corgi/cardigan, кардиган:corgi/cardigan,
   вельш корги пемброк:pembroke, пемброк:pembroke, хаски:husky, сибирский хаски:husky,
   лабрадор:labrador, лабрадор ретривер:labrador, ретривер:retriever,
   золотистый ретривер:retriever/golden, голден ретривер:retriever/golden,
   лабрадудль:labradoodle, мопс:pug, бигль:beagle, бульдог:bulldog,
   английский бульдог:bulldog/english, французский бульдог:bulldog/french,
   бостон терьер:bulldog/boston, пудель:poodle, той пудель:poodle/toy,
   карликовый пудель:poodle/miniature, миниатюрный пудель:poodle/miniature,
   большой пудель:poodle/standard, стандартный пудель:poodle/standard, чихуахуа:chihuahua,
   чихуа хуа:chihuahua, такса:dachshund, ротвейлер:rottweiler, боксер:boxer,
   овчарка:german/shepherd, немецкая овчарка:german/shepherd, германская овчарка:german/shepherd,
   кавказская овчарка:ovcharka/caucasian, австралийская овчарка:australian/shepherd,
   маламут:malamute, аляскинский маламут:malamute, далматин:dalmatian, далматинец:dalmatian,
   доберман:doberman, колли:collie, бордер колли:collie/border, шелти:sheepdog/shetland,
   шпиц:pomeranian, померанский шпиц:pomeranian, померанский:pomeranian,
   японский шпиц:spitz/japanese, кеесхонд:keeshond, акита:akita, акита ину:akita,
   сиба:shiba, сиба ину:shiba, чау чау:chow, чау:chow, шарпей:sharpei, сенбернар:stbernard,
   ньюфаундленд:newfoundland, самоед:samoyed, самоедская собака:samoyed,
   леонбергер:leonberg, бернский зенненхунд:mountain/bernese,
   швейцарский зенненхунд:mountain/swiss, мастиф:mastiff, английский мастиф:mastiff/english,
   тибетский мастиф:mastiff/tibetan, бульмастиф:mastiff/bull, немецкий дог:dane/great,
   дог:dane/great, борзая:borzoi, русская борзая:borzoi, афганская борзая:hound/afghan,
   ирландский волкодав:wolfhound/irish, уиппет:whippet, левретка:greyhound/italian,
   итальянский грейхаунд:greyhound/italian, салюки:saluki, бассет:hound/basset,
   бассет хаунд:hound/basset, бладхаунд:hound/blood, оттерхаунд:otterhound,
   кунхаунд:coonhound, спаниель:spaniel, кокер спаниель:spaniel/cocker,
   спрингер спаниель:springer/english, английский спрингер спаниель:springer/english,
   папильон:papillon, мальтийская болонка:maltese, мальтезе:maltese, болонка:maltese,
   болоньезе:bolognese, пекинес:pekinese, ши тцу:shihtzu, шитцу:shihtzu, лхаса апсо:lhasa,
   йоркширский терьер:terrier/yorkshire, йоркшир терьер:terrier/yorkshire,
   йорк:terrier/yorkshire, джек рассел:terrier/russell, джек рассел терьер:terrier/russell,
   рассел терьер:terrier/russell, вест хайленд уайт терьер:terrier/westhighland,
   вести:terrier/westhighland, скотч терьер:terrier/scottish,
   шотландский терьер:terrier/scottish, ирландский терьер:terrier/irish,
   бордер терьер:terrier/border, фокстерьер:terrier/fox, фокс терьер:terrier/fox,
   керн терьер:terrier/cairn, керри блю терьер:terrier/kerryblue,
   лейкленд терьер:terrier/lakeland, норфолк терьер:terrier/norfolk,
   норвич терьер:terrier/norwich, паттердейл терьер:terrier/patterdale,
   силихем терьер:terrier/sealyham, тибетский терьер:terrier/tibetan,
   той терьер:terrier/toy, русский той:terrier/toy, русский той терьер:terrier/toy,
   австралийский терьер:terrier/australian, бедлингтон терьер:terrier/bedlington,
   денди динмонт терьер:terrier/dandie, вельш терьер:terrier/welsh,
   стаффордширский бультерьер:bullterrier/staffordshire, стаффорд:bullterrier/staffordshire,
   стафф:bullterrier/staffordshire, бультерьер:bullterrier, питбуль:pitbull,
   питбультерьер:pitbull, ризеншнауцер:schnauzer/giant, цвергшнауцер:schnauzer/miniature,
   миниатюрный шнауцер:schnauzer/miniature, шнауцер:schnauzer, пинчер:pinscher,
   миниатюрный пинчер:pinscher/miniature, эрдельтерьер:airedale, эрдель:airedale,
   бриар:briard, бувье:bouvier, аффенпинчер:affenpinscher, брабансон:brabancon,
   малинуа:malinois, грюнендаль:groenendael, тервюрен:tervuren, выжла:vizsla,
   венгерская выжла:vizsla, веймаранер:weimaraner, курцхаар:pointer/german,
   немецкий курцхаар:pointer/german, английский сеттер:setter/english,
   ирландский сеттер:setter/irish, шотландский сеттер:setter/gordon,
   гордон сеттер:setter/gordon, родезийский риджбек:ridgeback/rhodesian,
   риджбек:ridgeback/rhodesian, басенджи:basenji, комондор:komondor, командор:komondor,
   кувас:kuvasz, муди:mudi, келпи:kelpie, австралийский келпи:australian/kelpie,
   финский лаппхунд:finnish/lapphund, бишон фризе:frise/bichon, бишон:frise/bichon,
   гаванский бишон:havanese, гаванез:havanese, котон де тулеар:cotondetulear,
   кавапу:cavapoo, кокапу:cockapoo, дворняжка:mix, дворняга:mix, метис:mix, беспородная:mix,
   американский эскимос:eskimo, эскимос:eskimo, мексиканская голая собака:mexicanhairless,
   шипперке:schipperke, шотландский дирхаунд:deerhound/scottish,
   норвежский элкхаунд:elkhound/norwegian, норвежский бухунд:buhund/norwegian,
   испанская водяная собака:waterdog/spanish, паггль:puggle, блютик:bluetick,
   редбоун:redbone, динго:dingo, аппенцеллер:appenzeller, энтлебухер:entlebucher,
   чинук:chinook, кламбер спаниель:clumber, пиренейская горная собака:pyrenees`
    .replace(/\s+/g, " ")
    .split(", ")
    .map((entry) => {
      const [name, code] = entry.split(":");
      return [name, code];
    }),
);

// The image URL carries the breed: https://images.dog.ceo/breeds/<breed>/<file>.jpg
const breedFromUrl = (url) => String(url).match(/\/breeds\/([^/]+)\//)?.[1] ?? "";

// One retry hides a transient network or timeout failure; HTTP errors are answered, not thrown.
const requestWithRetry = async (url) => {
  const attempt = () => fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

  try {
    return await attempt();
  } catch {
    return attempt();
  }
};

export const dogApiClient = {
  baseUrl: DOG_API_URL,

  // Maps a Russian breed name (or a Latin service code) to the service's breed path.
  resolveBreed(text) {
    const normalized = normalizeBreedName(text);

    if (!normalized) {
      return undefined;
    }

    const known = BREED_CODES.get(normalized);

    if (known) {
      return known;
    }

    // Latin code, optionally with a sub-breed: corgi, terrier/yorkshire (FR-2.4).
    return /^[a-z]+(\/[a-z]+)?$/.test(normalized) ? normalized : undefined;
  },

  // Returns { imageUrl, breed }; throws code "BREED_NOT_FOUND" for an unknown breed.
  async getRandomDogPhoto(breed) {
    const path = breed
      ? `/breed/${breed.split("/").map(encodeURIComponent).join("/")}/images/random`
      : "/breeds/image/random";
    const response = await requestWithRetry(`${this.baseUrl}${path}`);
    const data = await response.json().catch(() => null);

    if (response.status === 404 || data?.status === "error") {
      const error = new Error(`Dog CEO does not know the breed: ${data?.message ?? "404"}`);
      error.code = "BREED_NOT_FOUND";
      throw error;
    }

    if (!response.ok || data?.status !== "success" || typeof data.message !== "string") {
      throw new Error(`Dog CEO responded with HTTP ${response.status}`);
    }

    return { imageUrl: data.message, breed: breedFromUrl(data.message) };
  },

  // Downloads the image here so Telegram receives a ready file instead of fetching the URL (NFR-3).
  async downloadPhoto(imageUrl) {
    const response = await requestWithRetry(imageUrl);

    if (!response.ok) {
      throw new Error(`Photo download failed with HTTP ${response.status}`);
    }

    return {
      bytes: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get("content-type") || "image/jpeg",
    };
  },
};