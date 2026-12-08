const USER_AGENT = "Mozilla/5.0 (compatible; telegram-bot-02-01/1.0)";
const REQUEST_TIMEOUT_MS = 5000;

const readTag = (block, tagName) => {
  const match = block.match(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`));
  return match ? match[1].trim() : "";
};

const toIsoDate = (value) => value.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, "$3-$2-$1");

export const cbrApiClient = {
  baseUrl: "https://www.cbr.ru",
  ratesPath: "/scripts/XML_daily.asp",

  // Returns {date, rate}; throws an error with code "UNKNOWN_CURRENCY" when the service does not list a currency
  async getRate(from, to) {
    const fromCode = from.toUpperCase();
    const toCode = to.toUpperCase();
    const response = await fetch(`${this.baseUrl}${this.ratesPath}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`CBR responded with HTTP ${response.status}`);
    }

    const xml = new TextDecoder("windows-1251").decode(await response.arrayBuffer());
    const valCurs = xml.match(/<ValCurs\b[^>]*Date="([^"]+)"[^>]*>/);

    if (!valCurs) {
      throw new Error(`CBR responded with HTTP ${response.status} but without a valid ValCurs list`);
    }

    const rates = new Map();

    for (const block of xml.match(/<Valute\b[\s\S]*?<\/Valute>/g) ?? []) {
      const charCode = readTag(block, "CharCode").toUpperCase();
      const nominal = Number(readTag(block, "Nominal").replace(",", "."));
      const value = Number(readTag(block, "Value").replace(",", "."));

      if (/^[A-Z]{3}$/.test(charCode) && nominal > 0 && Number.isFinite(value)) {
        rates.set(charCode, value / nominal);
      }
    }

    if (rates.size === 0) {
      throw new Error(`CBR responded with HTTP ${response.status} but without currencies`);
    }

    const fromRate = fromCode === "RUB" ? 1 : rates.get(fromCode);
    const toRate = toCode === "RUB" ? 1 : rates.get(toCode);

    if (fromRate === undefined || toRate === undefined) {
      const currency = fromRate === undefined ? fromCode : toCode;
      const error = new Error(`CBR does not list currency: ${currency}`);
      error.code = "UNKNOWN_CURRENCY";
      error.currency = currency;
      throw error;
    }

    return { date: toIsoDate(valCurs[1]), rate: fromRate / toRate };
  },
};

