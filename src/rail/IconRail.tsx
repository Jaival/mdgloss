import {
  BookOpen,
  Download,
  Folder,
  ListTree,
  Monitor,
  Moon,
  PanelRight,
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
import { isThemeSetting, type ThemeSetting } from "../theme";

export type RailPane = "sections" | "files";

interface IconRailProps {
  activePane: RailPane;
  sidebarOpen: boolean;
  onSelectPane: (pane: RailPane) => void;
  hasDocument: boolean;
  notesOpen: boolean;
  onToggleNotes: () => void;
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
 * 42px left icon rail for the Gloss Rail layout (docs/DESIGN.md section 5).
 * Toggles Sections/Files sidebar panes, Focus mode, Notes sheet, Theme, and Settings.
 */
export function IconRail({
  activePane,
  sidebarOpen,
  onSelectPane,
  hasDocument,
  notesOpen,
  onToggleNotes,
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
              aria-label="Toggle notes"
              aria-pressed={notesOpen}
              className={cn(
                RAIL_BTN,
                notesOpen && "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
              onClick={onToggleNotes}
            >
              <PanelRight aria-hidden />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            Notes <Kbd>N</Kbd>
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
