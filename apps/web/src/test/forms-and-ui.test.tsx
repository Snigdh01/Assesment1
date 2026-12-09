import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/forms/LoginForm";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { RoleShell } from "@/components/layout/RoleShell";
import { MemberDashboardView } from "@/components/dashboards/MemberDashboardView";
import type { SessionUser, TaskItem } from "@/types/domain";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  usePathname: () => "/workspace/manager",
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 15_000 },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("LoginForm validation, success, and failure paths", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    pushMock.mockReset();
    refreshMock.mockReset();
  });

  it("shows accessible field validation errors for invalid input", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText(/work email/i), "not-an-email");
    await user.type(screen.getByLabelText(/password/i), "short");
    await user.click(
      screen.getByRole("button", { name: /sign in to worksphere/i }),
    );

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
  });

  it("navigates to role home on valid login and handles server 401 safely", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "INVALID_CREDENTIALS",
              message: "Invalid email address or password.",
              requestId: "req-1",
            },
          }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: {
              id: "usr_pm_01",
              email: "manager@acme.dev",
              fullName: "Marcus Chen",
              role: "project_manager",
              organizationId: "org_acme",
              organizationName: "Acme Cloud Corp",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText(/work email/i), "manager@acme.dev");
    await user.type(
      screen.getByLabelText(/password/i),
      "WrongPassword123",
    );
    await user.click(
      screen.getByRole("button", { name: /sign in to worksphere/i }),
    );

    expect(
      await screen.findByText(/invalid email address or password/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /project manager/i }),
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/workspace/manager");
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("ProjectForm validation and submission", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates inputs and submits a new project successfully", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          project: {
            id: "prj_new",
            organizationId: "org_acme",
            name: "Audit Export",
            key: "AUDT",
            description: "Automated quarterly audit export pipeline.",
            status: "planning",
            ownerName: "Marcus Chen",
            dueDate: "2026-12-30",
            progressPercent: 0,
            version: 1,
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );

    renderWithQuery(<ProjectForm />);

    await user.type(screen.getByLabelText(/project name/i), "Audit Export");
    await user.type(screen.getByLabelText(/project key/i), "AUDT");
    await user.type(
      screen.getByLabelText(/scope & deliverables/i),
      "Automated quarterly audit export pipeline.",
    );
    await user.click(screen.getByRole("button", { name: /create project/i }));

    expect(
      await screen.findByText(/project "audit export" \(audt\) created/i),
    ).toBeInTheDocument();
  });
});

describe("RoleShell accessibility and MemberDashboardView failure path", () => {
  const pmSession: SessionUser = {
    id: "usr_pm_01",
    email: "manager@acme.dev",
    fullName: "Marcus Chen",
    role: "project_manager",
    organizationId: "org_acme",
    organizationName: "Acme Cloud Corp",
  };

  it("renders accessible skip link, role nav, and opens/closes mobile menu", async () => {
    const user = userEvent.setup();
    renderWithQuery(
      <RoleShell
        user={pmSession}
        layoutTitle="Project Delivery Hub"
        layoutSubtitle="Manage sprints"
      >
        <p>Dashboard body</p>
      </RoleShell>,
    );

    expect(
      screen.getByRole("link", { name: /skip to main content/i }),
    ).toHaveAttribute("href", "#main-content");

    const openBtn = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    await user.click(openBtn);
    expect(
      screen.getByRole("dialog", { name: /mobile workspace navigation/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: /mobile workspace navigation/i }),
    ).not.toBeInTheDocument();
  });

  it("surfaces a safe error banner with retry when task update fails", async () => {
    const user = userEvent.setup();
    const initialTasks: TaskItem[] = [
      {
        id: "tsk_01",
        organizationId: "org_acme",
        projectId: "prj_acme_01",
        title: "Verify session cookie",
        description: "Test failure handling",
        status: "todo",
        priority: "high",
        assigneeName: "Priya Nair",
        assigneeId: "usr_member_01",
        dueDate: "2026-12-20",
        version: 1,
      },
    ];

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new Error("Network down"),
    );

    renderWithQuery(<MemberDashboardView initialTasks={initialTasks} />);

    const select = screen.getByLabelText("Status");
    await user.selectOptions(select, "in_progress");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/unable to reach the worksphere server/i);
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });
});
