import {
  Activity01Icon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChatFeedback01Icon,
  CircleDotDashedIcon,
  GitPullRequestIcon,
  Settings02Icon,
} from "~/lib/icons";
import { createContext, use, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useGT } from "gt-react";
import { useLocation, useNavigate } from "@tanstack/react-router";

import { useAtomValue } from "@effect/atom-react";
import { useHiddenNavigationEntries } from "../../hooks/useHiddenNavigationEntries";
import { shortcutLabelForCommand } from "../../keybindings";
import {
  navigateHistory,
  useCanNavigateHistory,
  type HistoryDirection,
} from "../../navigationHistory";
import { primaryServerKeybindingsAtom } from "../../state/server";
import { cn } from "../../lib/utils";
import { useIssuesSupported, usePullRequestsSupported } from "../../state/environments";
import { Button } from "../ui/button";
import { SidebarMenu } from "../ui/sidebar";
import { readPullRequestListPreferences } from "../pullRequest/pullRequestListPreferences";
import { readIssueListPreferences } from "../issue/issueListPreferences";
import {
  isAppModalPage,
  isSidebarUtilityPage,
  useCloseAppModal,
  useNavigateToMainApp,
} from "./mainAppLocation";
import { SidebarThreadUndoNotice } from "./SidebarThreadUndoNotice";
import { SidebarHostPressureWarning } from "./SidebarHostPressureWarning";
import { SidebarProviderUpdatePill } from "./SidebarProviderUpdatePill";
import { SidebarUpdateArchitectureWarning, SidebarUpdatePill } from "./SidebarUpdatePill";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { UsageLimitsHoverCard } from "../usage/UsageLimitsHoverCard";

/** The floating top-left group's slot for the thread sidebar's own actions. */
export const SidebarActionsSlotContext = createContext<HTMLElement | null>(null);

/** Renders the thread sidebar's search and new-thread actions beside the sidebar toggle. */
export function SidebarActionsPortal({ children }: { children: ReactNode }) {
  const slot = use(SidebarActionsSlotContext);
  return slot ? createPortal(children, slot) : null;
}

export function HistoryNavigationButton({ direction }: { direction: HistoryDirection }) {
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const enabled = useCanNavigateHistory(direction);
  const gt = useGT();
  const label = direction === "back" ? gt`Go back` : gt`Go forward`;
  const shortcutLabel = shortcutLabelForCommand(
    keybindings,
    direction === "back" ? "navigation.back" : "navigation.forward",
  );
  const Icon = direction === "back" ? ArrowLeftIcon : ArrowRightIcon;
  return (
    <SharedTooltipTrigger
      render={
        <Button
          aria-label={label}
          className="pointer-events-auto [-webkit-app-region:no-drag]"
          disabled={!enabled}
          onClick={() => navigateHistory(direction)}
          size="icon-sm"
          variant="ghost"
        />
      }
      label={
        <>
          {label}
          {shortcutLabel ? ` (${shortcutLabel})` : ""}
        </>
      }
      side="bottom"
    >
      <Icon className="size-3.5" />
    </SharedTooltipTrigger>
  );
}

/** The update control, undo notice and update warnings, floating at the bottom left. */
export function SidebarFloatingFooter({ ref }: { ref?: (node: HTMLDivElement | null) => void }) {
  return (
    <div
      ref={ref}
      className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem+var(--thread-terminal-drawer-height,0px))] left-[calc(env(safe-area-inset-left)+0.5rem)] z-40 flex w-[calc(var(--sidebar-width)-1rem)] max-w-[calc(100vw-1rem)] flex-col gap-2 *:pointer-events-auto"
      data-sidebar-floating-footer=""
      data-zen-chrome="bottom"
    >
      <SidebarHostPressureWarning />
      <SidebarProviderUpdatePill />
      <SidebarUpdateArchitectureWarning />
      <SidebarMenu className="flex-row items-center empty:hidden">
        <SidebarUpdatePill />
        <SidebarThreadUndoNotice />
      </SidebarMenu>
    </div>
  );
}

type AppNavigationDestination = "threads" | "pull-requests" | "issues" | "usage" | "settings";

function resolveAppNavigationDestination(pathname: string): AppNavigationDestination | null {
  if (pathname === "/usage") return "usage";
  if (pathname === "/settings" || pathname.startsWith("/settings/")) return "settings";
  if (pathname === "/pull-requests") return "pull-requests";
  if (pathname === "/issues") return "issues";
  if (isAppModalPage(pathname) || isSidebarUtilityPage(pathname)) return null;
  return "threads";
}

function AppNavigationButton({
  active,
  className,
  ...props
}: ComponentProps<"button"> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex size-8 cursor-pointer items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&>svg]:size-4 [&>svg]:shrink-0",
        active
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function AppNavigationItem({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <SharedTooltipTrigger
      render={<AppNavigationButton active={active} aria-label={label} onClick={onClick} />}
      label={label}
      side="top"
    >
      {icon}
    </SharedTooltipTrigger>
  );
}

/** Threads, Pull requests, Issues, Usage and Settings, floating centered at the bottom. */
export function AppNavigationToolbar() {
  const gt = useGT();
  const navigate = useNavigate();
  const navigateToMainApp = useNavigateToMainApp();
  const closeAppModal = useCloseAppModal();
  const pathname = useLocation({ select: (location) => location.pathname });
  const pullRequestsSupported = usePullRequestsSupported();
  const issuesSupported = useIssuesSupported();
  const [hiddenEntries] = useHiddenNavigationEntries();
  const destination = resolveAppNavigationDestination(pathname);

  return (
    <nav
      aria-label={gt`App navigation`}
      className="dropdown-glass fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem+var(--thread-terminal-drawer-height,0px))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-full p-1"
      data-app-navigation-toolbar=""
      data-zen-chrome="bottom"
    >
      <AppNavigationItem
        active={destination === "threads"}
        icon={<ChatFeedback01Icon />}
        label={gt`Threads`}
        onClick={() => {
          if (isAppModalPage(pathname)) void closeAppModal();
          else if (isSidebarUtilityPage(pathname)) void navigateToMainApp();
        }}
      />
      {pullRequestsSupported && !hiddenEntries.includes("pullRequests") ? (
        <AppNavigationItem
          active={destination === "pull-requests"}
          icon={<GitPullRequestIcon />}
          label={gt`Pull requests`}
          onClick={() =>
            void navigate({ to: "/pull-requests", search: readPullRequestListPreferences() })
          }
        />
      ) : null}
      {issuesSupported && !hiddenEntries.includes("issues") ? (
        <AppNavigationItem
          active={destination === "issues"}
          icon={<CircleDotDashedIcon />}
          label={gt({ context: "sidebar link to the list of issues" })`Issues`}
          onClick={() => void navigate({ to: "/issues", search: readIssueListPreferences() })}
        />
      ) : null}
      {!hiddenEntries.includes("usage") ? (
        <UsageLimitsHoverCard
          trigger={
            <AppNavigationButton
              active={destination === "usage"}
              aria-label={gt`Usage`}
              onClick={() => void navigate({ to: "/usage" })}
            >
              <Activity01Icon />
            </AppNavigationButton>
          }
        />
      ) : null}
      <AppNavigationItem
        active={destination === "settings"}
        icon={<Settings02Icon />}
        label={gt`Settings`}
        onClick={() => void navigate({ to: "/settings" })}
      />
    </nav>
  );
}
