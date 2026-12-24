import {
  BookOpen,
  Download,
  Folder,
  FunnelX,
  ListTree,
  Monitor,
  Moon,
  PanelRight,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MOD_KEY } from "@/lib/keys";
import { cn } from "@/lib/utils";
import { COLOR_NAMES, HIGHLIGHT_SOLID } from "../annotations/colors";
import type { HighlightColor } from "../annotations/types";
import { countLabel } from "../header/breadcrumb";
import { isThemeSetting, type ThemeSetting } from "../theme";

export type RailPane = "sections" | "files";

interface IconRailProps {
  activePane: RailPane;
  sidebarOpen: boolean;
  onSelectPane: (pane: RailPane) => void;
  onOpenPalette: () => void;
  hasDocument: boolean;
  /** Highlights shown in the document, and those whose text is gone from it. */
  highlightCount: number;
  orphanedCount: number;
  notesOpen: boolean;
  onToggleNotes: () => void;
  colorFilter: HighlightColor | "all";
  onClearFilter: () => void;
  onEnterFocus: () => void;
  theme: ThemeSetting;
  onThemeChange: (setting: ThemeSetting) => void;
  onOpenSettings: () => void;
  updateVersion: string | null;
  onInstallUpdate: () => void;
}

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon, sepia: BookOpen };

const RAIL_BTN =
  "flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4";

/**
 * 42px left icon rail for the Gloss Rail layout (docs/DESIGN.md section 5):
 * the Sections and Files panes, the palette, focus mode, the notes with their
 * count, theme and settings. While a colour filter is on, it can be cleared from
 * here at any scroll position.
 */
export function IconRail({
  activePane,
  sidebarOpen,
  onSelectPane,
  onOpenPalette,
  hasDocument,
  highlightCount,
  orphanedCount,
  notesOpen,
  onToggleNotes,
  colorFilter,
  onClearFilter,
  onEnterFocus,
  theme,
  onThemeChange,
  onOpenSettings,
  updateVersion,
  onInstallUpdate,
}: IconRailProps) {
  const ThemeIcon = THEME_ICONS[theme];
  const sectionsActive = sidebarOpen && activePane === "sections";
  const filesActive = sidebarOpen && activePane === "files";
  const notesLabel = [
    countLabel(highlightCount, "highlight", "highlights"),
    ...(orphanedCount > 0 ? [`${orphanedCount} not found`] : []),
  ].join(" · ");

  return (
    <nav
      aria-label="Primary rail"
      className="flex w-[42px] shrink-0 flex-col items-center gap-1.5 border-r border-sidebar-border bg-sidebar py-2.5 text-sidebar-foreground"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Sections"
            aria-pressed={sectionsActive}
            className={cn(
              RAIL_BTN,
              sectionsActive &&
                "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
            )}
            onClick={() => onSelectPane("sections")}
          >
            <ListTree aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Sections</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Files"
            aria-pressed={filesActive}
            className={cn(
              RAIL_BTN,
              filesActive &&
                "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
            )}
            onClick={() => onSelectPane("files")}
          >
            <Folder aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Files</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Jump to a heading, file or highlight"
            className={RAIL_BTN}
            onClick={onOpenPalette}
          >
            <Search aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">
          Jump to…{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Enter focus mode"
            disabled={!hasDocument}
            className={RAIL_BTN}
            onClick={onEnterFocus}
          >
            <BookOpen aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">
          Focus mode{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>.</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>

      {hasDocument && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Highlights list (${notesLabel})`}
              aria-pressed={notesOpen}
              className={cn(
                RAIL_BTN,
                "h-auto min-h-8 flex-col gap-1 py-2",
                notesOpen && "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
              onClick={onToggleNotes}
            >
              <PanelRight aria-hidden />
              {highlightCount > 0 && (
                <span aria-hidden className="text-[11px] leading-none font-medium tabular-nums">
                  {highlightCount}
                </span>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {notesLabel} <Kbd>N</Kbd>
          </TooltipContent>
        </Tooltip>
      )}

      {colorFilter !== "all" && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Clear filter: ${COLOR_NAMES[colorFilter]}`}
              className={cn(RAIL_BTN, "relative text-foreground")}
              onClick={onClearFilter}
            >
              <FunnelX aria-hidden />
              <span
                aria-hidden
                className={cn(
                  "absolute right-1 bottom-1 size-2 rounded-full ring-2 ring-sidebar",
                  HIGHLIGHT_SOLID[colorFilter],
                )}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            Showing {COLOR_NAMES[colorFilter].toLowerCase()} only. Click to show all.
          </TooltipContent>
        </Tooltip>
      )}

      <span className="mt-auto" />

      {updateVersion && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Restart to update to ${updateVersion}`}
              className={cn(RAIL_BTN, "text-primary")}
              onClick={onInstallUpdate}
            >
              <Download aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Restart to update to {updateVersion}</TooltipContent>
        </Tooltip>
      )}

      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label="Theme" className={RAIL_BTN}>
                <ThemeIcon aria-hidden />
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">Theme</TooltipContent>
        </Tooltip>
        <DropdownMenuContent side="right" align="end">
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
              <BookOpen />
              Sepia
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-label="Settings" className={RAIL_BTN} onClick={onOpenSettings}>
            <Settings aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">
          Settings{" "}
          <KbdGroup>
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>,</Kbd>
          </KbdGroup>
        </TooltipContent>
      </Tooltip>
    </nav>
  );
}
