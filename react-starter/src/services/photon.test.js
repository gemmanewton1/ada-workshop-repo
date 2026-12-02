import { normalizePhotonFeature, searchPlaces, reversePlace } from "./photon";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test("normalizePhotonFeature formats deduplicated label and coordinates", () => {
  const place = normalizePhotonFeature({
    type: "Feature",
    properties: {
      osm_type: "R",
      osm_id: 175342,
      type: "city",
      name: "London",
      city: "London",
      state: "England",
      country: "United Kingdom",
    },
    geometry: {
      type: "Point",
      coordinates: [-0.1278, 51.5074],
    },
  });

  expect(place).toMatchObject({
    primary: "London",
    label: "London, England, United Kingdom",
    city: "London",
    region: "England",
    country: "United Kingdom",
    lat: 51.5074,
    lon: -0.1278,
  });
});

test("searchPlaces queries photon.komoot.io and deduplicates identical labels", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      features: [
        {
          properties: { osm_type: "R", osm_id: 1, type: "city", name: "London", state: "England", country: "United Kingdom" },
          geometry: { coordinates: [-0.1278, 51.5074] },
        },
        {
          properties: { osm_type: "R", osm_id: 2, type: "other", name: "London", state: "England", country: "United Kingdom" },
          geometry: { coordinates: [-0.144, 51.489] },
        },
      ],
    }),
  });

  const results = await searchPlaces("london");
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining("https://photon.komoot.io/api/?q=london"),
    expect.any(Object)
  );
  expect(results).toHaveLength(1);
  expect(results[0].label).toBe("London, England, United Kingdom");
});

test("reversePlace queries photon reverse endpoint", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      features: [
        {
          properties: { osm_type: "N", osm_id: 10, name: "Camden Town", city: "London", country: "United Kingdom" },
          geometry: { coordinates: [-0.1426, 51.539] },
        },
      ],
    }),
  });

  const place = await reversePlace(51.539, -0.1426);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining("https://photon.komoot.io/reverse?lat=51.539&lon=-0.1426"),
    expect.any(Object)
  );
  expect(place.label).toBe("Camden Town, London, United Kingdom");
});
