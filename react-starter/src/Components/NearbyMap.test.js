import { render, screen, fireEvent } from "@testing-library/react";
import NearbyMap from "./NearbyMap";

const mockNavigate = jest.fn();
const mockAddLayer = jest.fn();
const mockEaseTo = jest.fn();
const mockFitBounds = jest.fn();
const mockMarkers = [];

jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

jest.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}), { virtual: true });
jest.mock("maplibre-gl", () => {
  class MockMap {
    constructor(opts) {
      this.container = opts.container;
      this.handlers = {};
      this.layers = [{ id: "building", type: "fill" }, { id: "place_label", type: "symbol" }];
    }
    addControl() {}
    on(event, fn) {
      this.handlers[event] = this.handlers[event] || [];
      this.handlers[event].push(fn);
      if (event === "style.load") fn();
    }
    off() {}
    getStyle() {
      return {
        sources: { openmaptiles: { type: "vector" } },
        layers: this.layers,
      };
    }
    getLayer(id) {
      return this.layers.find((l) => l.id === id);
    }
    setLayoutProperty() {}
    setPaintProperty() {}
    addLayer(layer, beforeId) {
      mockAddLayer(layer, beforeId);
      this.layers.push(layer);
    }
    project() {
      return { x: 200, y: 220 };
    }
    easeTo(args) {
      mockEaseTo(args);
    }
    fitBounds(bounds, args) {
      mockFitBounds(bounds, args);
    }
    setCenter() {}
    setZoom() {}
    loaded() {
      return true;
    }
    remove() {}
  }

  class MockMarker {
    constructor({ element }) {
      this.element = element;
      mockMarkers.push(element);
    }
    setLngLat() {
      return this;
    }
    addTo(map) {
      map.container.appendChild(this.element);
      return this;
    }
    remove() {
      this.element.remove();
    }
  }

  class MockLngLatBounds {
    extend() {}
    getCenter() {
      return { lng: -0.1278, lat: 51.5074 };
    }
  }

  return {
    __esModule: true,
    Map: MockMap,
    Marker: MockMarker,
    LngLatBounds: MockLngLatBounds,
    NavigationControl: function NavigationControl() {},
  };
}, { virtual: true });

beforeEach(() => {
  mockNavigate.mockClear();
  mockAddLayer.mockClear();
  mockEaseTo.mockClear();
  mockFitBounds.mockClear();
  mockMarkers.length = 0;

  window.WebGLRenderingContext = window.WebGLRenderingContext || function WebGLRenderingContext() {};
  HTMLCanvasElement.prototype.getContext = jest.fn(() => ({}));
});

const SAMPLE_USERS = [
  {
    id: "user-1",
    username: "maya",
    displayName: "Maya",
    avatar: { skin: "warm", hair: "long", background: "blue" },
    area: { label: "London" },
    geo: { cell: "-1:515:0.05", lat: 51.5074, lon: -0.1278, hidden: false },
    needs: ["listening"],
    interests: ["reading"],
    contact: { mode: "email_pal" },
  },
];

test("renders SVG avatars on the 3D map, adds 3D buildings layer, supports hover actions and click-to-profile", () => {
  const onConnect = jest.fn().mockResolvedValue(true);
  render(<NearbyMap users={SAMPLE_USERS} onConnect={onConnect} />);

  // Client-side 3D buildings fill-extrusion layer was registered
  expect(mockAddLayer).toHaveBeenCalledWith(
    expect.objectContaining({
      id: "building-3d",
      type: "fill-extrusion",
      "source-layer": "building",
    }),
    "place_label"
  );

  // User's SVG avatar appears on the map marker
  const markerBtn = screen.getByRole("button", { name: /view maya's profile/i });
  expect(markerBtn.querySelector("svg.avatar")).not.toBeNull();

  // Hovering reveals Connect and Expand buttons
  fireEvent.mouseEnter(markerBtn);
  expect(screen.getByRole("dialog", { name: /maya preview/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^connect$/i })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /expand/i })).toHaveAttribute("href", "/users/user-1");

  // Clicking the avatar marker navigates to their profile
  fireEvent.click(markerBtn);
  expect(mockNavigate).toHaveBeenCalledWith("/users/user-1");
});
