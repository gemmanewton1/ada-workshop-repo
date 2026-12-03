import {
  allowsDm,
  allowsPalRequests,
  choiceFromContact,
  contactPayloadFromSettings,
  palRequestKind,
} from "./contactSettings";

test("DM permission falls back to contact mode when allowDm is absent", () => {
  expect(allowsDm({ mode: "direct_message" })).toBe(true);
  expect(allowsDm({ mode: "penpal" })).toBe(true);
  expect(allowsDm({ mode: "forum_only" })).toBe(false);
  expect(allowsDm({ mode: "direct_message", allowDm: false })).toBe(false);
});

test("pal request permission falls back to contact mode when absent", () => {
  expect(allowsPalRequests({ mode: "direct_message" })).toBe(true);
  expect(allowsPalRequests({ mode: "forum_only" })).toBe(false);
  expect(allowsPalRequests({ mode: "direct_message", allowPalRequests: false })).toBe(false);
});

test("legacy direct-message preferences map to the pal-requests choice", () => {
  expect(choiceFromContact({ mode: "direct_message", allowDm: true })).toBe("pal_requests");
  expect(choiceFromContact({ mode: "direct_message", allowDm: false })).toBe("pal_requests");
  expect(choiceFromContact({ mode: "forum_only" })).toBe("forum_only");
  expect(choiceFromContact({ mode: "penpal", allowDm: true })).toBe("penpal");
  expect(choiceFromContact({ mode: "email_pal", allowDm: true })).toBe("email_pal");
});

test("forum-only choice disables both pal requests and DMs", () => {
  const payload = contactPayloadFromSettings({
    contactChoice: "forum_only",
    allowDm: true,
    allowForums: true,
  });

  expect(payload).toEqual({
    mode: "forum_only",
    allowForums: true,
    allowDm: false,
    allowPalRequests: false,
    shareEmail: false,
    sharePostal: false,
    postal: "",
  });
});

test("pal requests and in-app DMs are configured independently", () => {
  const withoutDm = contactPayloadFromSettings({
    contactChoice: "pal_requests",
    allowDm: false,
    allowForums: true,
  });
  const withDm = contactPayloadFromSettings({
    contactChoice: "pal_requests",
    allowDm: true,
    allowForums: true,
  });

  expect(withoutDm).toMatchObject({
    mode: "direct_message",
    allowPalRequests: true,
    allowDm: false,
  });
  expect(withDm).toMatchObject({
    mode: "direct_message",
    allowPalRequests: true,
    allowDm: true,
  });
});

test("share details are kept only for the matching contact choice", () => {
  const emailPayload = contactPayloadFromSettings({
    contactChoice: "email_pal",
    allowDm: false,
    allowForums: true,
    shareEmail: true,
    sharePostal: true,
    postal: "123 Main St",
  });
  const penPalPayload = contactPayloadFromSettings({
    contactChoice: "penpal",
    allowDm: false,
    allowForums: true,
    shareEmail: true,
    sharePostal: true,
    postal: "123 Main St",
  });

  expect(emailPayload).toMatchObject({ shareEmail: true, sharePostal: false, postal: "" });
  expect(penPalPayload).toMatchObject({ shareEmail: false, sharePostal: true, postal: "123 Main St" });
});

test("pal requests use a kind the target's preferences accept", () => {
  expect(palRequestKind({ mode: "direct_message", allowDm: true })).toBe("direct_message");
  expect(palRequestKind({ mode: "penpal", allowDm: true })).toBe("penpal");
  expect(palRequestKind({ mode: "email_pal", allowDm: true })).toBe("email_pal");
  expect(palRequestKind({ mode: "direct_message", allowDm: false })).toBe("penpal");
});
