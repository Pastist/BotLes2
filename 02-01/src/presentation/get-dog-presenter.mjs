// Russian names for the breed codes that arrive in a caption (sub-breeds use the "breed-sub" code).
const BREED_NAMES = new Map(
  `corgi:Корги, corgi-cardigan:Корги-кардиган, pembroke:Вельш-корги пемброк, husky:Хаски,
   labrador:Лабрадор, retriever:Ретривер, retriever-golden:Золотистый ретривер,
   retriever-flatcoated:Прямошёрстный ретривер, retriever-curly:Кудрявый ретривер,
   retriever-chesapeake:Чесапикский ретривер, labradoodle:Лабрадудль, pug:Мопс, beagle:Бигль,
   bulldog:Бульдог, bulldog-english:Английский бульдог, bulldog-french:Французский бульдог,
   bulldog-boston:Бостон-терьер, poodle:Пудель, poodle-standard:Большой пудель,
   poodle-medium:Пудель, poodle-miniature:Карликовый пудель, poodle-toy:Той-пудель,
   chihuahua:Чихуахуа, dachshund:Такса, rottweiler:Ротвейлер, boxer:Боксёр,
   german:Овчарка, german-shepherd:Немецкая овчарка, ovcharka-caucasian:Кавказская овчарка,
   australian-shepherd:Австралийская овчарка, malamute:Маламут, dalmatian:Далматин,
   doberman:Доберман, collie:Колли, collie-border:Бордер-колли, sheepdog-shetland:Шелти,
   pomeranian:Померанский шпиц, spitz-japanese:Японский шпиц, keeshond:Кеесхонд, akita:Акита,
   shiba:Сиба-ину, chow:Чау-чау, sharpei:Шарпей, stbernard:Сенбернар,
   newfoundland:Ньюфаундленд, samoyed:Самоед, leonberg:Леонбергер,
   mountain-bernese:Бернский зенненхунд, mountain-swiss:Большой швейцарский зенненхунд,
   mastiff:Мастиф, mastiff-english:Английский мастиф, mastiff-tibetan:Тибетский мастиф,
   mastiff-bull:Бульмастиф, dane-great:Немецкий дог, borzoi:Русская борзая,
   hound-afghan:Афганская борзая, wolfhound-irish:Ирландский волкодав, whippet:Уиппет,
   greyhound-italian:Левретка, saluki:Салюки, hound-basset:Бассет-хаунд,
   hound-blood:Бладхаунд, otterhound:Оттерхаунд, coonhound:Кунхаунд, spaniel:Спаниель, spaniel-cocker:Кокер-спаниель,
   springer-english:Спрингер-спаниель, papillon:Папильон, maltese:Мальтийская болонка,
   bolognese:Болоньезе, pekinese:Пекинес, shihtzu:Ши-тцу, lhasa:Лхаса-апсо,
   terrier-yorkshire:Йоркширский терьер, terrier-russell:Джек-рассел-терьер,
   terrier-westhighland:Вест-хайленд-уайт-терьер, terrier-scottish:Шотландский терьер,
   terrier-irish:Ирландский терьер, terrier-border:Бордер-терьер, terrier-fox:Фокстерьер,
   terrier-cairn:Керн-терьер, terrier-kerryblue:Керри-блю-терьер,
   terrier-lakeland:Лейкленд-терьер, terrier-norfolk:Норфолк-терьер,
   terrier-norwich:Норвич-терьер, terrier-patterdale:Паттердейл-терьер,
   terrier-sealyham:Силихем-терьер, terrier-tibetan:Тибетский терьер, terrier-toy:Той-терьер,
   terrier-australian:Австралийский терьер, terrier-bedlington:Бедлингтон-терьер,
   terrier-dandie:Денди-динмонт-терьер, terrier-welsh:Вельш-терьер,
   bullterrier-staffordshire:Стаффордширский бультерьер, bullterrier:Бультерьер,
   pitbull:Питбуль, schnauzer:Шнауцер, schnauzer-giant:Ризеншнауцер,
   schnauzer-miniature:Цвергшнауцер, pinscher:Пинчер, pinscher-miniature:Миниатюрный пинчер,
   airedale:Эрдельтерьер, briard:Бриар, bouvier:Бувье, affenpinscher:Аффенпинчер,
   brabancon:Брабансон, malinois:Малинуа, groenendael:Грюнендаль, tervuren:Тервюрен,
   vizsla:Выжла, weimaraner:Веймаранер, pointer-german:Курцхаар,
   setter-english:Английский сеттер, setter-irish:Ирландский сеттер,
   setter-gordon:Шотландский сеттер, ridgeback-rhodesian:Родезийский риджбек,
   basenji:Басенджи, komondor:Комондор, kuvasz:Кувас, mudi:Муди, kelpie:Келпи,
   australian-kelpie:Австралийский келпи, finnish-lapphund:Финский лаппхунд,
   frise-bichon:Бишон-фризе, havanese:Гаванез, cotondetulear:Котон-де-тулеар, cavapoo:Кавапу,
   cockapoo:Кокапу, mix:Дворняжка, eskimo:Американский эскимос,
   mexicanhairless:Мексиканская голая собака, schipperke:Шипперке,
   deerhound-scottish:Шотландский дирхаунд, elkhound-norwegian:Норвежский элкхаунд,
   buhund-norwegian:Норвежский бухунд, waterdog-spanish:Испанская водяная собака,
   puggle:Паггль, bluetick:Блютик, redbone:Редбоун, dingo:Динго, appenzeller:Аппенцеллер,
   entlebucher:Энтлебухер, chinook:Чинук, clumber:Кламбер-спаниель,
   pyrenees:Пиренейская горная собака, african-wild:Африканская дикая собака`
    .replace(/\s+/g, " ")
    .split(", ")
    .map((entry) => entry.split(":")),
);

// The emoji is written as an escape so the source stays ASCII-safe.
const DOG_EMOJI = "\u{1F415}";

export const getDogPresenter = {
  // The image URL carries codes like "corgi-cardigan": the full sub-breed name wins over the breed.
  breedName(breed) {
    const code = String(breed ?? "");
    const full = BREED_NAMES.get(code);

    if (full) {
      return full;
    }

    const first = code.split("-")[0];
    return BREED_NAMES.get(first) ?? (first || "Собака");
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