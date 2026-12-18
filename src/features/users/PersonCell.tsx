export function PersonCell({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{name.slice(0, 1)}</span>
      <div className="min-w-0"><div className="truncate font-medium">{name}</div><div className="truncate text-xs text-muted-foreground">{email}</div></div>
    </div>
  )
}
