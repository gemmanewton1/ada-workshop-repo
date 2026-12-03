import { render, screen } from "@testing-library/react";
import Avatar from "./Avatar";

test("renders a self-hosted avatar with no external image", () => {
  render(<Avatar config={{ skin: "warm", hair: "short", accessory: "glasses" }} label="Ada avatar" />);
  const svg = screen.getByRole("img", { name: /ada avatar/i });
  expect(svg.tagName.toLowerCase()).toBe("svg");
  expect(svg.querySelector("image")).toBeNull();
});

test("has accessible label", () => {
  render(<Avatar config={{}} label="My avatar" />);
  expect(screen.getByLabelText(/my avatar/i)).toBeInTheDocument();
});
