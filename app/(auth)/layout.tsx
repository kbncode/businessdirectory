// Every auth page renders its own <AuthLayout> (components/auth/AuthLayout.tsx)
// with page-specific panel text.
export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
