import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationConversationsTab } from "@/app/admin/organizations/components/organization-conversations-tab";
import type {
  AdminOrganizationWorkerConversations,
  AdminOrganizationWorkerSummary,
} from "@/lib/types";

const selectedWorkerSummary = {
  worker: {
    id: 7,
    display_name: "Alex Worker",
  },
} as unknown as AdminOrganizationWorkerSummary;

const conversations = {
  coach_sessions: [],
  external_conversations: [],
} as unknown as AdminOrganizationWorkerConversations;

function renderConversations() {
  return render(
    <OrganizationConversationsTab
      selectedWorkerId={7}
      selectedWorkerSummary={selectedWorkerSummary}
      conversations={conversations}
      loading={false}
      saving={false}
      editingExternalConversation={null}
      onLoadConversations={vi.fn()}
      onCreateExternalConversation={vi.fn().mockResolvedValue(undefined)}
      onUpdateExternalConversation={vi.fn().mockResolvedValue(undefined)}
      onDeleteExternalConversation={vi.fn().mockResolvedValue(undefined)}
      onEditExternalConversation={vi.fn()}
      onCancelEditExternalConversation={vi.fn()}
    />,
  );
}

describe("OrganizationConversationsTab B2B hierarchy", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("leanworker.uiLanguage", "en");
  });

  it("exposes distinct worker context, activity, and capture zones", () => {
    renderConversations();

    expect(
      screen.getByTestId("organization-conversations-summary"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("organization-conversations-activity"),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("organization-conversations-capture"),
    ).toBeInTheDocument();
  });

  it("keeps worker identity and conversation controls in the executive summary", () => {
    renderConversations();

    const summary = screen.getByTestId(
      "organization-conversations-summary",
    );

    expect(
      within(summary).getByText("Worker conversations"),
    ).toBeInTheDocument();

    expect(
      within(summary).getByText("#7 — Alex Worker"),
    ).toBeInTheDocument();

    expect(
      within(summary).getByRole("button", {
        name: "Refresh conversations",
      }),
    ).toBeInTheDocument();
  });

  it("separates conversation history from manual capture", () => {
    renderConversations();

    const activity = screen.getByTestId(
      "organization-conversations-activity",
    );

    const capture = screen.getByTestId(
      "organization-conversations-capture",
    );

    expect(
      within(activity).getByText("Coach sessions"),
    ).toBeInTheDocument();

    expect(
      within(activity).getByText("External conversations"),
    ).toBeInTheDocument();

    expect(
      within(capture).getByText("Add external conversation"),
    ).toBeInTheDocument();

    expect(within(capture).getByText("Title")).toBeInTheDocument();

    expect(
      within(activity).queryByText("Add external conversation"),
    ).not.toBeInTheDocument();
  });

  it("does not restrict secret-code characters at the HTML input level", () => {
    renderConversations();

    const input = screen.getByPlaceholderText("Example: ABC123_XYZ");

    expect(input).not.toHaveAttribute("pattern");
    expect(input).toHaveAttribute("maxlength", "100");
  });

  it("accepts special characters in the optional secret code", async () => {
    const onCreateExternalConversation = vi.fn().mockResolvedValue(undefined);

    render(
      <OrganizationConversationsTab
        selectedWorkerId={7}
        selectedWorkerSummary={selectedWorkerSummary}
        conversations={conversations}
        loading={false}
        saving={false}
        editingExternalConversation={null}
        onLoadConversations={vi.fn()}
        onCreateExternalConversation={onCreateExternalConversation}
        onUpdateExternalConversation={vi.fn().mockResolvedValue(undefined)}
        onDeleteExternalConversation={vi.fn().mockResolvedValue(undefined)}
        onEditExternalConversation={vi.fn()}
        onCancelEditExternalConversation={vi.fn()}
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText("Example: Initial discovery call"),
      {
        target: { value: "Conversation test" },
      },
    );

    fireEvent.change(
      screen.getByPlaceholderText("Example: ABC123_XYZ"),
      {
        target: { value: "Réunion #42 / Client A" },
      },
    );

    fireEvent.change(
      screen.getByPlaceholderText("/uploads/conversation..."),
      {
        target: { value: "/uploads/conversation.mp4" },
      },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Add conversation" }),
    );

    await waitFor(() => {
      expect(onCreateExternalConversation).toHaveBeenCalledWith(
        expect.objectContaining({
          secret_code: "Réunion #42 / Client A",
        }),
      );
    });
  });

});
