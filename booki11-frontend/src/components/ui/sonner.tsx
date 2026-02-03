"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-left"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-gray-800 group-[.toaster]:to-gray-900 group-[.toaster]:text-gray-100 group-[.toaster]:border-2 group-[.toaster]:border-[#00d084] group-[.toaster]:shadow-2xl group-[.toaster]:shadow-[#00d084]/20",
          description: "group-[.toast]:text-gray-300 group-[.toast]:font-medium",
          actionButton:
            "group-[.toast]:bg-[#00d084] group-[.toast]:text-white group-[.toast]:font-bold",
          cancelButton:
            "group-[.toast]:bg-gray-700 group-[.toast]:text-gray-300",
          success: "group-[.toast]:border-green-500 group-[.toast]:shadow-green-500/30",
          error: "group-[.toast]:border-red-500 group-[.toast]:shadow-red-500/30",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

