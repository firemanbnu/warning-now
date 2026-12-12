import { Toaster as Sonner } from "sonner"

// Avisos na tela (as telas usam toast do "sonner")
export function Toaster(props) {
  return <Sonner theme="dark" position="top-center" {...props} />
}
