import { dynamic, type ComponentProps, type JSX, type ValidComponent } from "@solidjs/web"
import { cva, type VariantProps } from "class-variance-authority"
import { createSignal, isStatic, omit, Show } from "solid-js"

import { cn } from "~/lib/utils"
const buttonVariants = cva(
  "group/button rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-busy:disabled:opacity-100 relative [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline: "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs": "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
)
type ButtonProps<T extends ValidComponent = "button"> = Omit<
  ComponentProps<NoInfer<T>>,
  "as" | "class" | "variant" | "size"
> &
  VariantProps<typeof buttonVariants> & {
    as?: T
    class?: string
    loading?: boolean
  }

function Button<T extends ValidComponent = "button">(props: ButtonProps<T>) {
  const Comp = dynamic<ValidComponent>(() => props.as ?? "button", {
    static: isStatic(props, "as")
  })
  const rest = omit(props as ButtonProps & { children?: unknown; disabled?: boolean; onClick?: unknown }, "as", "class", "variant", "size", "loading", "children", "disabled", "onClick")
  const [running, setRunning] = createSignal(false)
  const loading = () => props.loading || running()
  const onClick = (e: MouseEvent) => {
    const handler = (props as { onClick?: unknown }).onClick
    if (typeof handler !== "function") return
    const result = handler(e)
    if (result instanceof Promise) {
      setRunning(true)
      const done = () => setRunning(false)
      result.then(done, done)
    }
  }
  return (
    <Comp
      type={(props.as ?? "button") === "button" ? "button" : undefined}
      data-slot="button"
      data-variant={props.variant === undefined ? "default" : props.variant}
      data-size={props.size === undefined ? "default" : props.size}
      class={cn(
        buttonVariants({ variant: props.variant, size: props.size }),
        props.class
      )}
      {...rest}
      onClick={onClick}
      disabled={(props as { disabled?: boolean }).disabled || loading()}
      aria-busy={loading() ? "true" : undefined}
    >
      <span class={cn("contents", loading() && "invisible")}>{(props as { children?: JSX.Element }).children}</span>
      <Show when={loading()}>
        <span class="absolute inset-0 flex items-center justify-center">
          <span class="size-[1.15em] animate-spin rounded-full border-2 border-current border-r-transparent" />
          <span class="sr-only">Loading</span>
        </span>
      </Show>
    </Comp>
  )
}
export { Button, buttonVariants, type ButtonProps }
