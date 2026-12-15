import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

const buttonStyles = cva(
  "button inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-[length:var(--type-control)] font-semibold outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-[0_10px_32px_rgba(101,74,224,.24)] hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(101,74,224,.34)]",
        secondary: "border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-violet-400/50 hover:bg-[var(--surface-hover)]",
        ghost: "text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]",
      },
      size: { default: "", sm: "min-h-11 rounded-xl px-4 text-[length:var(--type-control)]", lg: "min-h-12 rounded-xl px-5 text-[length:var(--type-control)]" },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ asChild, className, size, variant, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonStyles({ className, size, variant }))} {...props} />;
}
