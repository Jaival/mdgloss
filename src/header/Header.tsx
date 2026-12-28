import {
  BookOpen,
  Download,
  HardDrive,
  Highlighter,
  Monitor,
  Moon,
  PanelRight,
  Settings,
  Sun,
  Sunset,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MOD_KEY } from "@/lib/keys";
import { cn } from "@/lib/utils";
import type { WindowFrame } from "../platform/types";
import { WindowControls } from "../titlebar/WindowControls";
import { OrphanList } from "../annotations/OrphanList";
import type { Highlight } from "../annotations/types";
import { isThemeSetting, type ThemeSetting } from "../theme";
import { breadcrumb, countLabel } from "./breadcrumb";

interface HeaderProps {
  /** The open file's path, or null when no file is open. */
  path: string | null;
  /** The open folder; null when a single file is open. */
  root: string | null;
  /** The open file's annotations are kept in app storage, not a .mdgloss folder. */
  appStorage: boolean;
  error: string | null;
  /** The version of a downloaded update, or null when none is ready. */
  updateVersion: string | null;
  onInstallUpdate: () => void;
  notesOpen: boolean;
  onToggleNotes: () => void;
  theme: ThemeSetting;
  onThemeChange: (setting: ThemeSetting) => void;
  onOpenSettings: () => void;
  onEnterFocus: () => void;
  /** Highlights shown in the reader. */
  highlightCount: number;
  /** Highlights whose text couldn't be found in the file. */
  orphaned: Highlight[];
  onDeleteOrphan: (id: string) => void;
  /** Set when the app draws its own title bar: the header then is the title bar. */
  windowFrame: WindowFrame | null;
}

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon, sepia: Sunset };

/**
 * The classic layout's header (docs/DESIGN.md sections 5 and 8): sidebar toggle,
 * breadcrumb, static highlight count, interactive orphan trigger, then the
 * update, notes, focus-mode, theme and settings buttons.
 */
export function Header({
  path,
  root,
  appStorage,
  error,
  updateVersion,
  onInstallUpdate,
  notesOpen,
  onToggleNotes,
  theme,
  onThemeChange,
  onOpenSettings,
  onEnterFocus,
  highlightCount,
  orphaned,
  onDeleteOrphan,
  windowFrame,
}: HeaderProps) {
  const ThemeIcon = THEME_ICONS[theme];
  const crumb = path ? breadcrumb(path, root) : null;

  return (
    <header
      data-tauri-drag-region
      className={cn(
        "flex h-12 min-w-0 shrink-0 items-center gap-1.5 overflow-hidden border-b px-2.5 sm:gap-2 sm:px-3",
        windowFrame && "pr-0 sm:pr-0",
      )}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <SidebarTrigger aria-label="Toggle sidebar" />
        </TooltipTrigger>
        <TooltipContent>
          Toggle sidebar{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>B</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>
      <Separator orientation="vertical" className="h-4 self-center" />
      {windowFrame && (
        <>
          <span className="pointer-events-none shrink-0 text-sm font-medium select-none">
            mdgloss
          </span>
          {crumb && (
            <span
              className="pointer-events-none shrink-0 text-sm text-muted-foreground"
              aria-hidden
            >
              —
            </span>
          )}
        </>
      )}
      {crumb ? (
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center text-sm"
          title={path ?? undefined}
        >
          {crumb.folders.length > 0 && (
            <span className="hidden min-w-0 shrink-[4] truncate pr-1 text-muted-foreground sm:inline">
              {crumb.folders.join(" / ")} /
            </span>
          )}
          <span className="min-w-0 truncate font-medium" aria-current="page">
            {crumb.file}
          </span>
        </nav>
      ) : (
        !windowFrame && <span className="truncate text-sm text-muted-foreground">mdgloss</span>
      )}
      {path && appStorage && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              className="flex shrink-0 items-center text-muted-foreground"
              tabIndex={0}
              aria-label="Highlights kept in app storage"
            >
              <HardDrive className="size-4" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            This file&apos;s folder can&apos;t be written, so its highlights are kept in the
            app&apos;s own storage instead of a .mdgloss folder next to it.
          </TooltipContent>
        </Tooltip>
      )}
      {error && (
        <span className="min-w-0 truncate text-sm text-destructive" role="alert" title={error}>
          {error}
        </span>
      )}
      <span data-tauri-drag-region className="ml-auto self-stretch" />
      {path && highlightCount > 0 && (
        <span className="hidden shrink-0 items-center gap-1 px-1.5 text-xs text-muted-foreground sm:flex [&_svg]:size-3.5">
          <Highlighter aria-hidden />
          {countLabel(highlightCount, "highlight", "highlights")}
        </span>
      )}
      {path && orphaned.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-6 shrink-0 items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5"
            >
              <Unlink aria-hidden />
              <span>{orphaned.length}</span>
              <span className="hidden sm:inline">not found</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-labelledby="orphans-title"
            className="w-80 gap-0 rounded-md p-0"
          >
            <h2
              id="orphans-title"
              className="flex items-center gap-1.5 px-4 pt-3 pb-1 text-sm font-medium"
            >
              <Unlink className="size-4 text-muted-foreground" />
              Text not found
              <span className="text-muted-foreground">{orphaned.length}</span>
            </h2>
            <ScrollArea className="[&>[data-slot=scroll-area-viewport]]:max-h-96">
              <div className="px-3 pb-3">
                <OrphanList orphaned={orphaned} onDelete={onDeleteOrphan} />
              </div>
            </ScrollArea>
          </PopoverContent>
        </Popover>
      )}
      {updateVersion && (
        <Button variant="outline" size="sm" className="shrink-0" onClick={onInstallUpdate}>
          <Download data-icon="inline-start" />
          <span className="hidden md:inline">Restart to update to {updateVersion}</span>
          <span className="md:hidden">Update</span>
        </Button>
      )}
      {path && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Highlights list"
              aria-pressed={notesOpen}
              onClick={onToggleNotes}
            >
              <PanelRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Highlights list</TooltipContent>
        </Tooltip>
      )}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Enter focus mode"
            disabled={!path}
            onClick={onEnterFocus}
          >
            <BookOpen />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Focus mode{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>.</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Theme">
            <ThemeIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value) => isThemeSetting(value) && onThemeChange(value)}
          >
            <DropdownMenuRadioItem value="system">
              <Monitor />
              System
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">
              <Sun />
              Light
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <Moon />
              Dark
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="sepia">
              <Sunset />
              Sepia
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Settings" onClick={onOpenSettings}>
            <Settings />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          Settings{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>,</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>
      {windowFrame && <WindowControls frame={windowFrame} className="ml-1" />}
    </header>
  );
}
