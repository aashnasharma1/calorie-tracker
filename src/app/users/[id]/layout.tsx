import { UserShell } from "@/components/UserShell";

export default function UserLayout({ children }: LayoutProps<"/users/[id]">) {
  return <UserShell>{children}</UserShell>;
}
