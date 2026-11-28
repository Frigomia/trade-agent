import { ViewTransition } from "react";

// A template is remounted on each navigation (a layout is not), so the old page exits and the new one
// enters. The sidebar and tab bar sit in the layout, outside it. The fade is in globals.css.
export default function ShellTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
