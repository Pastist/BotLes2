
export const cbrApiClient = {
  baseUrl: "https://www.cbr.ru",

  // Returns {date, rate}; throws an error with code "UNKNOWN_CURRENCY" when the service rejects a currency
  async getRate(from, to) {
    const response = await fetch(`${this.baseUrl}/rate/${from.toLowerCase()}/${to.toLowerCase()}`);
    const data = await response.json().catch(() => null);

    if (response.status === 422) {
      const error = new Error(data?.message ?? "invalid currency");
      error.code = "UNKNOWN_CURRENCY";
      error.currency = data?.message?.split(": ")[1];
      throw error;
    }
    if (!response.ok) {
      throw new Error(`CBR responded with HTTP ${response.status}`);
    }
    if (typeof data?.rate !== "number") {
      throw new Error(`CBR responded with HTTP ${response.status} but without a numeric "rate" in the body`);
    }

    return { date: data.date, rate: data.rate };
  },
};
