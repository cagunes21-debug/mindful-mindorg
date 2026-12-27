import { describe, expect, it } from "vitest";
import { parseTrainerOverview } from "@/components/admin/TrainerOverview";

describe("parseTrainerOverview", () => {
  it("leest een opgeslagen traineroverzicht met doel, stappen en aandachtspunt", () => {
    const value = JSON.stringify({
      doel: "Deelnemers verkennen hun reactie op moeilijkheden.",
      stappen: ["Neem een houding aan.", "Volg de geleide oefening.", "Rond af in de ruimte."],
      aandacht: "Laat pauzes stil vallen.",
    });

    expect(parseTrainerOverview(value)).toEqual({
      doel: "Deelnemers verkennen hun reactie op moeilijkheden.",
      stappen: ["Neem een houding aan.", "Volg de geleide oefening.", "Rond af in de ruimte."],
      aandacht: "Laat pauzes stil vallen.",
    });
  });

  it("toont geen overzicht bij ongeldige of incomplete metadata", () => {
    expect(parseTrainerOverview("not-json")).toBeNull();
    expect(parseTrainerOverview(JSON.stringify({ doel: "Alleen een doel", stappen: [] }))).toBeNull();
    expect(parseTrainerOverview(null)).toBeNull();
  });
});
