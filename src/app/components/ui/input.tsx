import * as React from "react"

import { cn } from "@/src/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm aria-[invalid=true]:border-invalid aria-[invalid=true]:focus-visible:ring-invalid",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

/**
 * 入力欄の下に出すエラー文。Input に aria-invalid を付け、aria-describedby でこの id と結ぶ
 * (UI/Input「ガイドライン」)
 */
function InputErrorMessage({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-invalid", className)} {...props} />
}

export { Input, InputErrorMessage }
