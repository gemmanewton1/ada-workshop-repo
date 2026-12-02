import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DirectMessagePanel from "./DirectMessagePanel";
import api from "../services/api";

jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

jest.mock("../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

const PEER = {
  id: "u2",
  username: "maya",
  displayName: "Maya",
  avatar: { skin: "warm", hair: "long" },
};

const CURRENT = { id: "u1", displayName: "Ada" };

test("loads 7-day rolling messages and sends a new message", async () => {
  const futureIso = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString();
  api.get.mockResolvedValue({
    data: [
      {
        id: "m1",
        senderId: "u2",
        recipientId: "u1",
        body: "Hi Ada!",
        createdAt: new Date().toISOString(),
        expiresAt: futureIso,
      },
    ],
  });
  api.post.mockResolvedValue({
    data: {
      id: "m2",
      senderId: "u1",
      recipientId: "u2",
      body: "Lovely to meet you",
      createdAt: new Date().toISOString(),
      expiresAt: futureIso,
    },
  });

  render(<DirectMessagePanel peer={PEER} currentUser={CURRENT} canMessage />);

  expect(await screen.findByText("Hi Ada!")).toBeInTheDocument();
  expect(screen.getByText(/7-day rolling/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/message maya/i), {
    target: { value: "Lovely to meet you" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^send$/i }));

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith("/messages/u2", {
      body: "Lovely to meet you",
    });
  });
  expect(await screen.findByText("Lovely to meet you")).toBeInTheDocument();
});

test("hides composer when direct messaging is disabled", async () => {
  api.get.mockResolvedValue({ data: [] });

  render(<DirectMessagePanel peer={PEER} currentUser={CURRENT} canMessage={false} />);

  expect(await screen.findByText(/direct messaging is turned off/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^send$/i })).not.toBeInTheDocument();
});
