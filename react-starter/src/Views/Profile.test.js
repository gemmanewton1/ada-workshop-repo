import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Profile from "./Profile";
import api from "../services/api";

const mockSetUser = jest.fn();
const mockUser = {
  id: "me-1",
  username: "ada",
  displayName: "Ada",
  area: { label: "London" },
  geo: { lat: 51.5, lon: -0.12, precision: "5km", hidden: false },
  needs: [],
  interests: [],
  joinedForums: [],
  avatar: {},
  contact: {
    mode: "direct_message",
    allowForums: true,
    allowDm: true,
    allowPalRequests: true,
    shareEmail: false,
    sharePostal: false,
    postal: "",
  },
};

jest.mock("../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock("../services/photon", () => ({
  searchPlaces: jest.fn(),
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: mockUser,
    setUser: mockSetUser,
    logout: jest.fn(),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockImplementation((url) => {
    if (url === "/forums?limit=30") return Promise.resolve({ data: [] });
    if (url === "/users/me") return Promise.resolve({ data: mockUser });
    return Promise.resolve({ data: [] });
  });
  api.patch.mockResolvedValue({ data: mockUser });
  api.post.mockResolvedValue({ data: mockUser });
});

test("forum-only choice disables pal requests and DMs on save", async () => {
  render(<Profile />);

  fireEvent.click(screen.getByRole("radio", { name: /forum only/i }));
  fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith(
      "/users/me",
      expect.objectContaining({
        contact: expect.objectContaining({
          mode: "forum_only",
          allowForums: true,
          allowPalRequests: false,
          allowDm: false,
        }),
      })
    );
  });
});

test("DM toggle can be turned off while pal requests stay enabled", async () => {
  render(<Profile />);

  const dmToggle = screen.getByRole("checkbox", { name: /allow in-app direct messages/i });
  expect(dmToggle).toBeChecked();
  fireEvent.click(dmToggle);
  fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith(
      "/users/me",
      expect.objectContaining({
        contact: expect.objectContaining({
          mode: "direct_message",
          allowPalRequests: true,
          allowDm: false,
        }),
      })
    );
  });
});

test("email sharing is saved only for the email-pal choice", async () => {
  render(<Profile />);

  fireEvent.click(screen.getByRole("radio", { name: /email pal/i }));
  fireEvent.click(screen.getByRole("checkbox", { name: /share my email/i }));
  fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

  await waitFor(() => {
    expect(api.patch).toHaveBeenCalledWith(
      "/users/me",
      expect.objectContaining({
        contact: expect.objectContaining({
          mode: "email_pal",
          allowPalRequests: true,
          shareEmail: true,
          sharePostal: false,
          postal: "",
        }),
      })
    );
  });
});
