import { useEffect } from "react";
import { Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { FONTS, fontStack, type FontRole, type FontSettings } from "../fonts/catalog";
import {
  isAccentSetting,
  isLayoutMode,
  isTextSize,
  isThemeSetting,
  type AccentSetting,
  type LayoutMode,
  type TextSize,
  type ThemeSetting,
} from "../theme";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: ThemeSetting;
  onThemeChange: (setting: ThemeSetting) => void;
  textSize: TextSize;
  onTextSizeChange: (size: TextSize) => void;
  accent: AccentSetting;
  onAccentChange: (accent: AccentSetting) => void;
  layout: LayoutMode;
  onLayoutChange: (layout: LayoutMode) => void;
  fonts: FontSettings;
  onFontChange: (role: FontRole, id: string) => void;
}

const THEME_OPTIONS: { id: ThemeSetting; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "sepia", label: "Sepia" },
  { id: "dark", label: "Dark" },
];

const TEXT_SIZE_OPTIONS: { id: TextSize; label: string }[] = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
];

const ACCENT_OPTIONS: { id: AccentSetting; label: string; swatch: string }[] = [
  { id: "cobalt", label: "Cobalt", swatch: "bg-accent-cobalt" },
  { id: "signal", label: "Signal Orange", swatch: "bg-accent-signal" },
  { id: "mono", label: "Mono Ink", swatch: "bg-accent-mono" },
];

const LAYOUT_OPTIONS: { id: LayoutMode; label: string; hint: string }[] = [
  { id: "rail", label: "Gloss Rail", hint: "Icon rail, spine & leader-line margin" },
  { id: "classic", label: "Classic", hint: "Top header & traditional sidebar" },
];

const FONT_SECTIONS: { role: FontRole; title: string; hint: string }[] = [
  { role: "mono", title: "Editor font", hint: "Code in the reader." },
  { role: "sans", title: "Interface font", hint: "The reader's text and the app." },
];

const ACTIVE_ITEM =
  "border-border bg-background text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-foreground";

/** App settings (docs/DESIGN.md section 4 & 10): theme, text size, accent, layout, and fonts. */
export function SettingsDialog({
  open,
  onOpenChange,
  theme,
  onThemeChange,
  textSize,
  onTextSizeChange,
  accent,
  onAccentChange,
  layout,
  onLayoutChange,
  fonts,
  onFontChange,
}: SettingsDialogProps) {
  // Load every font while the dialog is open, so each name shows in its own font.
  useEffect(() => {
    if (!open) return;
    for (const font of [...FONTS.mono, ...FONTS.sans]) font.load().catch(() => {});
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-6 pb-4">
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Changes apply right away.</DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 gap-5 overflow-y-auto p-6 pt-5">
          <section aria-labelledby="settings-theme-title" className="grid gap-2">
            <div>
              <h3 id="settings-theme-title" className="text-sm font-medium">
                Theme
              </h3>
              <p className="text-xs text-muted-foreground">Reading surface and chrome.</p>
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={1}
              aria-labelledby="settings-theme-title"
              value={theme}
              onValueChange={(value) => value && isThemeSetting(value) && onThemeChange(value)}
              className="grid w-full grid-cols-4 gap-1.5"
            >
              {THEME_OPTIONS.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  className={cn(
                    "h-9 min-w-0 justify-start gap-2 px-2.5 text-xs font-medium",
                    ACTIVE_ITEM,
                  )}
                >
                  {option.label}
                  {theme === option.id && (
                    <Check className="ml-auto size-3.5 shrink-0 text-primary" />
                  )}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>

          <section aria-labelledby="settings-text-size-title" className="grid gap-2">
            <div>
              <h3 id="settings-text-size-title" className="text-sm font-medium">
                Text size
              </h3>
              <p className="text-xs text-muted-foreground">
                The document&apos;s text. The rest of the app keeps its size.
              </p>
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={1}
              aria-labelledby="settings-text-size-title"
              value={textSize}
              onValueChange={(value) => value && isTextSize(value) && onTextSizeChange(value)}
              className="grid w-full grid-cols-3 gap-1.5"
            >
              {TEXT_SIZE_OPTIONS.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  className={cn(
                    "h-9 min-w-0 justify-start gap-2 px-2.5 text-xs font-medium",
                    ACTIVE_ITEM,
                  )}
                >
                  {option.label}
                  {textSize === option.id && (
                    <Check className="ml-auto size-3.5 shrink-0 text-primary" />
                  )}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>

          <section aria-labelledby="settings-accent-title" className="grid gap-2">
            <div>
              <h3 id="settings-accent-title" className="text-sm font-medium">
                Accent
              </h3>
              <p className="text-xs text-muted-foreground">
                Active controls, links, and section markers.
              </p>
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={1}
              aria-labelledby="settings-accent-title"
              value={accent}
              onValueChange={(value) => value && isAccentSetting(value) && onAccentChange(value)}
              className="grid w-full grid-cols-3 gap-1.5"
            >
              {ACCENT_OPTIONS.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  className={cn(
                    "h-9 min-w-0 justify-start gap-2 px-2.5 text-xs font-medium",
                    ACTIVE_ITEM,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 shrink-0 rounded-full border border-foreground/20",
                      option.swatch,
                    )}
                  />
                  <span className="min-w-0 truncate">{option.label}</span>
                  {accent === option.id && (
                    <Check className="ml-auto size-3.5 shrink-0 text-primary" />
                  )}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>

          <section aria-labelledby="settings-layout-title" className="grid gap-2">
            <div>
              <h3 id="settings-layout-title" className="text-sm font-medium">
                Layout
              </h3>
              <p className="text-xs text-muted-foreground">
                Switch between the Gloss Rail layout and the Classic layout.
              </p>
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={1}
              aria-labelledby="settings-layout-title"
              value={layout}
              onValueChange={(value) => value && isLayoutMode(value) && onLayoutChange(value)}
              className="grid w-full grid-cols-2 gap-1.5"
            >
              {LAYOUT_OPTIONS.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  className={cn(
                    "h-auto min-h-12 flex-col items-start gap-0.5 px-3 py-2 text-left whitespace-normal",
                    ACTIVE_ITEM,
                  )}
                >
                  <span className="flex w-full items-center gap-1.5 text-xs font-medium">
                    <span className="truncate">{option.label}</span>
                    {layout === option.id && (
                      <Check className="ml-auto size-3.5 shrink-0 text-primary" />
                    )}
                  </span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {option.hint}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>

          {FONT_SECTIONS.map(({ role, title, hint }) => (
            <section key={role} aria-labelledby={`font-${role}-title`} className="grid gap-2">
              <div>
                <h3 id={`font-${role}-title`} className="text-sm font-medium">
                  {title}
                </h3>
                <p className="text-xs text-muted-foreground">{hint}</p>
              </div>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={1}
                aria-labelledby={`font-${role}-title`}
                value={fonts[role]}
                onValueChange={(id) => id && onFontChange(role, id)}
                className="grid w-full grid-cols-2 gap-1.5"
              >
                {FONTS[role].map((font) => {
                  const selected = fonts[role] === font.id;
                  return (
                    <ToggleGroupItem
                      key={font.id}
                      value={font.id}
                      title={font.name}
                      className={cn(
                        "h-auto min-h-10 min-w-0 justify-between gap-2 px-3 py-2 text-left",
                        ACTIVE_ITEM,
                      )}
                    >
                      <span className="flex min-w-0 flex-col items-start">
                        <span
                          className="w-full truncate text-sm font-normal"
                          style={{ fontFamily: fontStack(role, font) }}
                        >
                          {font.name}
                        </span>
                        <span
                          aria-hidden
                          className="text-xs font-normal text-muted-foreground"
                          style={{ fontFamily: fontStack(role, font) }}
                        >
                          ag 0123
                        </span>
                      </span>
                      {selected && <Check className="size-3.5 shrink-0 text-primary" />}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
