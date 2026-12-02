import { render, screen } from "@testing-library/react";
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
