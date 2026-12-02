import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import PostList from "./PostList";

test("shows icon, display name, username, and body", () => {
  render(
    <PostList
      posts={[
        {
          id: "p1",
          body: "Hello forum",
          authorName: "Ada Lovelace",
          authorUsername: "ada",
          authorAvatar: { skin: "warm", hair: "short" },
        },
      ]}
    />
  );

  expect(screen.getByRole("img", { name: /ada lovelace/i })).toBeInTheDocument();
  expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
  expect(screen.getByText("@ada")).toBeInTheDocument();
  expect(screen.getByText("Hello forum")).toBeInTheDocument();
});

test("renders replies under their parent with author identity", () => {
  render(
    <PostList
      posts={[
        {
          id: "p1",
          body: "Parent post",
          authorName: "Ada Lovelace",
          authorUsername: "ada",
          createdAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "r1",
          parentId: "p1",
          body: "A reply",
          authorName: "Grace Hopper",
          authorUsername: "grace",
          createdAt: "2026-01-02T00:00:00Z",
        },
      ]}
    />
  );

  const parent = screen.getByText("Parent post").closest("li");
  expect(parent).toHaveTextContent("A reply");
  expect(screen.getByText("Grace Hopper")).toBeInTheDocument();
  expect(screen.getByText("@grace")).toBeInTheDocument();
});

test("can reply from under a post", async () => {
  const onReply = jest.fn().mockResolvedValue(undefined);
  render(
    <PostList
      posts={[
        { id: "p1", body: "Parent post", authorName: "Ada Lovelace", authorUsername: "ada" },
      ]}
      onReply={onReply}
    />
  );

  fireEvent.click(screen.getByRole("button", { name: /^reply$/i }));

  const textarea = screen.getByLabelText(/reply to ada lovelace/i);
  fireEvent.change(textarea, { target: { value: "Nice one" } });
  fireEvent.click(screen.getByRole("button", { name: /^reply$/i }));

  await waitFor(() => expect(onReply).toHaveBeenCalledWith("p1", "Nice one"));
  await waitFor(() => expect(screen.queryByLabelText(/reply to ada lovelace/i)).not.toBeInTheDocument());
});
